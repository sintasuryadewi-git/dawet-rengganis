-- =============================================================
-- FASE B-2 — Klaim barang rusak, cashback, wilayah, dan daftar
--            follow-up mitra yang berhenti memesan.
-- Jalankan sekali di Supabase → SQL Editor → New query → Run.
-- Membutuhkan skema Fase A dan Fase B-1 sudah dijalankan.
-- Aman diulang: semua memakai IF NOT EXISTS / OR REPLACE.
-- =============================================================

-- 1) WILAYAH MITRA -------------------------------------------
-- Dikelompokkan per area per kota (Surabaya Timur, Kota Gresik, dst).
-- Aplikasi menebak dari kolom kota; kolom ini menyimpan koreksi admin
-- supaya tebakan yang salah bisa diperbaiki sekali dan tetap benar.
alter table public.mitra_dropship add column if not exists wilayah text;

-- 2) KLAIM BARANG RUSAK --------------------------------------
-- Satu-satunya jalan membatalkan nilai pesanan yang saldonya sudah
-- terpotong. Harus berbukti video/foto, dan bukti tanpa waktu rekam
-- tidak diterima.
create table if not exists public.mitra_klaim (
  id            uuid primary key default gen_random_uuid(),
  mitra_id      uuid not null references public.mitra_dropship(id) on delete cascade,
  pesanan_id    uuid not null references public.mitra_pesanan(id) on delete cascade,
  jumlah_botol  int    not null check (jumlah_botol > 0),
  deskripsi     text   not null,
  bukti_url     text   not null,
  bukti_tipe    text   not null default 'video',   -- video | foto
  bukti_waktu   timestamptz,                       -- waktu rekam dari berkas
  status        text   not null default 'menunggu', -- menunggu|disetujui|ditolak
  nominal_ganti bigint not null default 0,
  alasan        text,
  diputus_oleh  text,
  diputus_at    timestamptz,
  created_at    timestamptz not null default now()
);
create index if not exists idx_mitra_klaim_mitra on public.mitra_klaim(mitra_id, created_at desc);
create index if not exists idx_mitra_klaim_status on public.mitra_klaim(status, created_at desc);

-- 3) DAFTAR FOLLOW-UP MITRA ----------------------------------
-- Mitra yang berhenti memesan tidak diapa-apakan otomatis. Admin
-- memasukkannya ke daftar ini, lalu menawarkan promo pengaktifan.
create table if not exists public.mitra_followup (
  id          uuid primary key default gen_random_uuid(),
  mitra_id    uuid not null references public.mitra_dropship(id) on delete cascade,
  alasan      text not null default 'Tidak memesan 3 bulan terakhir',
  promo       text,
  catatan     text,
  status      text not null default 'terbuka',     -- terbuka|dihubungi|selesai
  dibuat_oleh text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create unique index if not exists idx_mitra_followup_aktif
  on public.mitra_followup(mitra_id) where status <> 'selesai';
create index if not exists idx_mitra_followup_status on public.mitra_followup(status, created_at desc);

-- 4) PENGAJUAN KLAIM -----------------------------------------
-- Batas 3 hari dihitung dari tanggal barang diterima, dan bukti harus
-- punya waktu rekam yang masuk akal: tidak sebelum barang sampai dan
-- tidak di masa depan. Tanpa itu klaim tidak bisa dibuat sama sekali.
create or replace function public.mitra_ajukan_klaim(
  p_mitra_id     uuid,
  p_pesanan_id   uuid,
  p_jumlah_botol int,
  p_deskripsi    text,
  p_bukti_url    text,
  p_bukti_tipe   text,
  p_bukti_waktu  timestamptz,
  p_batas_hari   int default 3
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pesanan public.mitra_pesanan%rowtype;
  v_id      uuid;
begin
  select * into v_pesanan from public.mitra_pesanan
    where id = p_pesanan_id and mitra_id = p_mitra_id for update;
  if not found then raise exception 'PESANAN_TIDAK_DITEMUKAN'; end if;

  if v_pesanan.tgl_diterima is null then
    raise exception 'BELUM_DITERIMA';
  end if;

  if (current_date - v_pesanan.tgl_diterima) > p_batas_hari then
    raise exception 'LEWAT_BATAS:%', p_batas_hari;
  end if;

  if p_bukti_url is null or length(trim(p_bukti_url)) = 0 then
    raise exception 'BUKTI_KOSONG';
  end if;

  if p_bukti_waktu is null then
    raise exception 'BUKTI_TANPA_WAKTU';
  end if;

  if p_bukti_waktu > now() + interval '1 day'
     or p_bukti_waktu < (v_pesanan.tgl_diterima::timestamptz - interval '1 day') then
    raise exception 'BUKTI_WAKTU_TIDAK_MASUK_AKAL';
  end if;

  if p_jumlah_botol is null or p_jumlah_botol <= 0
     or p_jumlah_botol > v_pesanan.total_botol then
    raise exception 'JUMLAH_TIDAK_VALID:%', v_pesanan.total_botol;
  end if;

  if exists (select 1 from public.mitra_klaim
             where pesanan_id = p_pesanan_id and status = 'menunggu') then
    raise exception 'KLAIM_SUDAH_ADA';
  end if;

  insert into public.mitra_klaim
    (mitra_id, pesanan_id, jumlah_botol, deskripsi, bukti_url, bukti_tipe, bukti_waktu)
  values
    (p_mitra_id, p_pesanan_id, p_jumlah_botol, p_deskripsi, p_bukti_url,
     coalesce(nullif(p_bukti_tipe, ''), 'video'), p_bukti_waktu)
  returning id into v_id;

  return jsonb_build_object('ok', true, 'klaim_id', v_id);
end;
$$;

-- 5) KEPUTUSAN KLAIM (OWNER) ---------------------------------
-- Satu transaksi: kunci klaimnya, periksa statusnya di dalam kunci,
-- lalu tulis keputusan dan — bila disetujui — ganti rugi ke saldo.
-- Tanpa kunci, tombol yang terklik dua kali bisa mengganti dua kali.
create or replace function public.mitra_putuskan_klaim(
  p_klaim_id uuid,
  p_setuju   boolean,
  p_nominal  bigint,
  p_alasan   text,
  p_oleh     text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_klaim   public.mitra_klaim%rowtype;
  v_pesanan public.mitra_pesanan%rowtype;
  v_nominal bigint := greatest(coalesce(p_nominal, 0), 0);
begin
  select * into v_klaim from public.mitra_klaim where id = p_klaim_id for update;
  if not found then raise exception 'KLAIM_TIDAK_DITEMUKAN'; end if;
  if v_klaim.status <> 'menunggu' then raise exception 'KLAIM_SUDAH_DIPUTUS'; end if;

  select * into v_pesanan from public.mitra_pesanan where id = v_klaim.pesanan_id;

  if p_setuju then
    if v_nominal = 0 then raise exception 'NOMINAL_KOSONG'; end if;
    if v_nominal > coalesce(v_pesanan.subtotal, 0) then
      raise exception 'NOMINAL_LEBIH_BESAR_DARI_PESANAN:%', coalesce(v_pesanan.subtotal, 0);
    end if;

    insert into public.mitra_saldo (mitra_id, keterangan, tipe, nominal, status, ref)
    values (v_klaim.mitra_id,
            'Ganti rugi klaim rusak ' || coalesce(v_pesanan.kode, '') ||
              ' (' || v_klaim.jumlah_botol || ' botol)',
            'klaim', v_nominal, 'verified', v_klaim.id::text);

    update public.mitra_klaim
      set status = 'disetujui', nominal_ganti = v_nominal, alasan = p_alasan,
          diputus_oleh = p_oleh, diputus_at = now()
      where id = p_klaim_id;
  else
    update public.mitra_klaim
      set status = 'ditolak', nominal_ganti = 0, alasan = p_alasan,
          diputus_oleh = p_oleh, diputus_at = now()
      where id = p_klaim_id;
  end if;

  return jsonb_build_object('ok', true, 'status', case when p_setuju then 'disetujui' else 'ditolak' end);
end;
$$;

-- 6) CASHBACK MANUAL (OWNER) ---------------------------------
-- Cashback pesanan event untuk sementara diinput manual dan langsung
-- menjadi saldo yang bisa dipakai belanja.
create or replace function public.mitra_beri_cashback(
  p_mitra_id   uuid,
  p_nominal    bigint,
  p_keterangan text,
  p_oleh       text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v_id uuid;
begin
  if coalesce(p_nominal, 0) <= 0 then raise exception 'NOMINAL_TIDAK_VALID'; end if;
  perform 1 from public.mitra_dropship where id = p_mitra_id for update;
  if not found then raise exception 'MITRA_TIDAK_DITEMUKAN'; end if;

  insert into public.mitra_saldo (mitra_id, keterangan, tipe, nominal, status, ref)
  values (p_mitra_id,
          coalesce(nullif(trim(p_keterangan), ''), 'Cashback') ||
            case when p_oleh is null then '' else ' — oleh ' || p_oleh end,
          'cashback', p_nominal, 'verified', null)
  returning id into v_id;

  return jsonb_build_object('ok', true, 'saldo_id', v_id);
end;
$$;

-- 7) KEAMANAN -------------------------------------------------
alter table public.mitra_klaim    enable row level security;
alter table public.mitra_followup enable row level security;

revoke all on function public.mitra_ajukan_klaim(uuid, uuid, int, text, text, text, timestamptz, int)  from public, anon, authenticated;
revoke all on function public.mitra_putuskan_klaim(uuid, boolean, bigint, text, text)                  from public, anon, authenticated;
revoke all on function public.mitra_beri_cashback(uuid, bigint, text, text)                            from public, anon, authenticated;

-- 8) PERIKSA HASIL --------------------------------------------
select
  (select count(*) from information_schema.tables
     where table_schema = 'public' and table_name in ('mitra_klaim','mitra_followup')) as tabel_baru,
  (select count(*) from information_schema.routines
     where routine_schema = 'public'
       and routine_name in ('mitra_ajukan_klaim','mitra_putuskan_klaim','mitra_beri_cashback')) as fungsi,
  (select count(*) from information_schema.columns
     where table_schema = 'public' and table_name = 'mitra_dropship' and column_name = 'wilayah') as kolom_wilayah;
