-- =============================================================
-- PERBAIKAN — Klaim barang rusak mencatat rasa dan ukurannya,
-- dan klaim yang disetujui mengurangi stok dengan sendirinya.
-- Jalankan sekali di Supabase → SQL Editor → New query → Run.
-- Membutuhkan skema Fase B-2 dan Fase C sudah dijalankan.
-- Aman diulang.
-- =============================================================

-- 1) KLAIM MENYIMPAN PRODUKNYA -------------------------------
-- Tanpa ini, klaim yang disetujui tidak tahu rasa apa yang pecah,
-- jadi stok per produk tidak bisa menyesuaikan dan mitra harus
-- mencatat hal yang sama dua kali.
alter table public.mitra_klaim add column if not exists nama   text;
alter table public.mitra_klaim add column if not exists ukuran text;

-- 2) PENGAJUAN KLAIM, DENGAN PRODUK --------------------------
-- Versi lama (8 argumen) dibuang lebih dulu. Menambah argumen tidak
-- mengganti fungsi lama melainkan membuat kembaran dengan tanda tangan
-- berbeda, dan PostgREST akan menolak memanggil keduanya karena tidak
-- bisa memilih — jadi sisa versi lama harus benar-benar hilang.
drop function if exists public.mitra_ajukan_klaim(uuid, uuid, int, text, text, text, timestamptz, int);

-- Jumlah botol diperiksa terhadap baris produk itu di pesanannya,
-- bukan terhadap total pesanan: 3 botol Pandan tidak bisa diklaim
-- dari pesanan yang hanya memuat 2 botol Pandan.
create or replace function public.mitra_ajukan_klaim(
  p_mitra_id     uuid,
  p_pesanan_id   uuid,
  p_jumlah_botol int,
  p_deskripsi    text,
  p_bukti_url    text,
  p_bukti_tipe   text,
  p_bukti_waktu  timestamptz,
  p_batas_hari   int default 3,
  p_nama         text default null,
  p_ukuran       text default null
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pesanan public.mitra_pesanan%rowtype;
  v_maks    int;
  v_id      uuid;
begin
  select * into v_pesanan from public.mitra_pesanan
    where id = p_pesanan_id and mitra_id = p_mitra_id for update;
  if not found then raise exception 'PESANAN_TIDAK_DITEMUKAN'; end if;

  if v_pesanan.tgl_diterima is null then raise exception 'BELUM_DITERIMA'; end if;

  if (current_date - v_pesanan.tgl_diterima) > p_batas_hari then
    raise exception 'LEWAT_BATAS:%', p_batas_hari;
  end if;

  if p_bukti_url is null or length(trim(p_bukti_url)) = 0 then
    raise exception 'BUKTI_KOSONG';
  end if;
  if p_bukti_waktu is null then raise exception 'BUKTI_TANPA_WAKTU'; end if;
  if p_bukti_waktu > now() + interval '1 day'
     or p_bukti_waktu < (v_pesanan.tgl_diterima::timestamptz - interval '1 day') then
    raise exception 'BUKTI_WAKTU_TIDAK_MASUK_AKAL';
  end if;

  if p_nama is not null and p_ukuran is not null then
    select coalesce(sum(qty), 0) into v_maks from public.mitra_pesanan_item
      where pesanan_id = p_pesanan_id and nama = p_nama and ukuran = p_ukuran;
    if v_maks = 0 then raise exception 'PRODUK_BUKAN_DARI_PESANAN_INI'; end if;
  else
    v_maks := v_pesanan.total_botol;
  end if;

  if p_jumlah_botol is null or p_jumlah_botol <= 0 or p_jumlah_botol > v_maks then
    raise exception 'JUMLAH_TIDAK_VALID:%', v_maks;
  end if;

  if exists (select 1 from public.mitra_klaim
             where pesanan_id = p_pesanan_id and status = 'menunggu') then
    raise exception 'KLAIM_SUDAH_ADA';
  end if;

  insert into public.mitra_klaim
    (mitra_id, pesanan_id, jumlah_botol, deskripsi, bukti_url, bukti_tipe, bukti_waktu, nama, ukuran)
  values
    (p_mitra_id, p_pesanan_id, p_jumlah_botol, p_deskripsi, p_bukti_url,
     coalesce(nullif(p_bukti_tipe, ''), 'video'), p_bukti_waktu, p_nama, p_ukuran)
  returning id into v_id;

  return jsonb_build_object('ok', true, 'klaim_id', v_id);
end;
$$;

-- 3) KEPUTUSAN KLAIM MENYESUAIKAN STOK -----------------------
-- Klaim yang disetujui berarti botol itu memang tidak pernah bisa
-- dijual. Stoknya berkurang di transaksi yang sama dengan ganti
-- ruginya, supaya uang dan barang tidak pernah berbeda cerita.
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
  v_stok    boolean := false;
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

    -- Hanya bisa dilakukan bila klaimnya menyebut produk. Klaim lama
    -- yang dibuat sebelum kolom ini ada tetap diputus seperti biasa,
    -- hanya stoknya yang perlu dikoreksi tangan.
    if v_klaim.nama is not null and v_klaim.ukuran is not null then
      insert into public.mitra_stok_koreksi (mitra_id, nama, ukuran, qty, tipe, catatan)
      values (v_klaim.mitra_id, v_klaim.nama, v_klaim.ukuran,
              -v_klaim.jumlah_botol, 'rusak',
              'Klaim ' || coalesce(v_pesanan.kode, '') || ' disetujui');
      v_stok := true;
    end if;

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

  return jsonb_build_object(
    'ok', true,
    'status', case when p_setuju then 'disetujui' else 'ditolak' end,
    'stok_disesuaikan', v_stok
  );
end;
$$;

revoke all on function public.mitra_ajukan_klaim(uuid, uuid, int, text, text, text, timestamptz, int, text, text) from public, anon, authenticated;
revoke all on function public.mitra_putuskan_klaim(uuid, boolean, bigint, text, text)                             from public, anon, authenticated;

-- 4) PERIKSA HASIL --------------------------------------------
select
  (select count(*) from information_schema.columns
     where table_schema = 'public' and table_name = 'mitra_klaim'
       and column_name in ('nama','ukuran')) as kolom_produk,
  (select count(*) from information_schema.routines
     where routine_schema = 'public'
       and routine_name in ('mitra_ajukan_klaim','mitra_putuskan_klaim')) as fungsi;
