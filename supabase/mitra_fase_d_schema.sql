-- =============================================================
-- FASE D — Materi & alat jualan mitra: konten harian, perpustakaan,
--          katalog & flyer, serta pengajuan acara besar.
-- Jalankan sekali di Supabase → SQL Editor → New query → Run.
-- Membutuhkan skema Fase A dan Fase B-2 sudah dijalankan.
-- Aman diulang.
-- =============================================================

-- 1) MATERI --------------------------------------------------
-- Satu tabel untuk semua materi, dibedakan oleh `kategori`:
--   sosmed  -> Perpustakaan Konten, untuk diposting
--   katalog -> dikirim ke pelanggan
--   flyer   -> dicetak sendiri oleh mitra
-- Dipisah lewat kolom, bukan lewat tabel terpisah, karena ketiganya
-- punya bentuk yang sama persis dan hanya berbeda cara dipakai.
create table if not exists public.mitra_konten (
  id             uuid primary key default gen_random_uuid(),
  kategori       text not null default 'sosmed',   -- sosmed|katalog|flyer
  jenis          text not null default 'promo',    -- promo|edukasi|testimoni|resep|dapur|penawaran
  format         text not null default 'foto',     -- foto|video|carousel|story|teks|pdf
  judul          text not null,
  deskripsi      text,
  caption        text,
  hashtag        text,
  berkas_url     text,
  thumb_url      text,
  tanggal_tayang date,                             -- kosong = bisa dipakai kapan saja
  aktif          boolean not null default true,
  urutan         int not null default 0,
  created_at     timestamptz not null default now()
);
create index if not exists idx_mitra_konten_kategori on public.mitra_konten(kategori, aktif, urutan);
create index if not exists idx_mitra_konten_tayang on public.mitra_konten(tanggal_tayang);

-- 2) JEJAK POSTING -------------------------------------------
-- Dipakai untuk hitungan konsistensi dan untuk menandai materi mana
-- yang belum terpakai. Satu materi dihitung sekali per mitra.
create table if not exists public.mitra_konten_posting (
  id         uuid primary key default gen_random_uuid(),
  mitra_id   uuid not null references public.mitra_dropship(id) on delete cascade,
  konten_id  uuid not null references public.mitra_konten(id) on delete cascade,
  tanggal    date not null default ((now() at time zone 'utc' + interval '7 hours')::date),
  created_at timestamptz not null default now(),
  unique (mitra_id, konten_id)
);
create index if not exists idx_mitra_posting on public.mitra_konten_posting(mitra_id, tanggal desc);

-- 3) PENGAJUAN ACARA BESAR -----------------------------------
-- Mitra mengajukan, pusat menyiapkan proposalnya, mitra yang
-- meneruskan ke calon pelanggan — jadi hubungannya tetap dengan mitra.
create table if not exists public.mitra_event (
  id              uuid primary key default gen_random_uuid(),
  mitra_id        uuid not null references public.mitra_dropship(id) on delete cascade,
  kode            text unique not null,
  jenis           text not null default 'lainnya',  -- corporate|wedding|ulang_tahun|hampers|lainnya
  nama_acara      text not null,
  tanggal_acara   date,
  perkiraan_porsi int,
  lokasi          text,
  kontak          text,
  catatan         text,
  status          text not null default 'baru',
                  -- baru|diproses|proposal_terkirim|deal|batal
  proposal_url    text,
  catatan_admin   text,
  cashback        bigint not null default 0,
  cashback_dibayar boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create sequence if not exists public.mitra_event_seq start 1;
create index if not exists idx_mitra_event_mitra on public.mitra_event(mitra_id, created_at desc);
create index if not exists idx_mitra_event_status on public.mitra_event(status, created_at desc);

-- 4) MENGAJUKAN ACARA ----------------------------------------
create or replace function public.mitra_ajukan_event(
  p_mitra_id   uuid,
  p_jenis      text,
  p_nama_acara text,
  p_tanggal    date,
  p_porsi      int,
  p_lokasi     text,
  p_kontak     text,
  p_catatan    text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v_kode text; v_id uuid; v_terbuka int;
begin
  perform 1 from public.mitra_dropship where id = p_mitra_id for update;
  if not found then raise exception 'MITRA_TIDAK_DITEMUKAN'; end if;

  if p_nama_acara is null or length(trim(p_nama_acara)) < 3 then
    raise exception 'NAMA_ACARA_KOSONG';
  end if;
  if p_tanggal is not null and p_tanggal < ((now() at time zone 'utc' + interval '7 hours')::date) then
    raise exception 'TANGGAL_SUDAH_LEWAT';
  end if;

  -- Antrean satu mitra dibatasi supaya daftar pusat tidak terkubur
  -- pengajuan coba-coba yang tidak pernah ditindaklanjuti.
  select count(*) into v_terbuka from public.mitra_event
    where mitra_id = p_mitra_id and status in ('baru', 'diproses');
  if v_terbuka >= 5 then raise exception 'TERLALU_BANYAK_TERBUKA'; end if;

  v_kode := 'EV-' || lpad(nextval('public.mitra_event_seq')::text, 4, '0');

  insert into public.mitra_event
    (mitra_id, kode, jenis, nama_acara, tanggal_acara, perkiraan_porsi, lokasi, kontak, catatan)
  values
    (p_mitra_id, v_kode, coalesce(nullif(p_jenis, ''), 'lainnya'), trim(p_nama_acara),
     p_tanggal, nullif(p_porsi, 0), nullif(trim(coalesce(p_lokasi, '')), ''),
     nullif(trim(coalesce(p_kontak, '')), ''), nullif(trim(coalesce(p_catatan, '')), ''))
  returning id into v_id;

  return jsonb_build_object('ok', true, 'event_id', v_id, 'kode', v_kode);
end;
$$;

-- 5) CASHBACK ACARA (OWNER) ----------------------------------
-- Besarannya diinput admin per acara. Dibayar sekali: baris dikunci
-- dan ditandai di transaksi yang sama dengan saldonya, supaya tombol
-- yang terklik dua kali tidak membayar dua kali.
create or replace function public.mitra_bayar_cashback_event(
  p_event_id uuid,
  p_nominal  bigint,
  p_oleh     text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v_ev public.mitra_event%rowtype;
begin
  select * into v_ev from public.mitra_event where id = p_event_id for update;
  if not found then raise exception 'EVENT_TIDAK_DITEMUKAN'; end if;
  if v_ev.cashback_dibayar then raise exception 'CASHBACK_SUDAH_DIBAYAR'; end if;
  if v_ev.status <> 'deal' then raise exception 'BELUM_DEAL'; end if;
  if coalesce(p_nominal, 0) <= 0 then raise exception 'NOMINAL_TIDAK_VALID'; end if;

  insert into public.mitra_saldo (mitra_id, keterangan, tipe, nominal, status, ref)
  values (v_ev.mitra_id,
          'Cashback acara ' || v_ev.kode || ' — ' || v_ev.nama_acara,
          'cashback', p_nominal, 'verified', v_ev.id::text);

  update public.mitra_event
    set cashback = p_nominal, cashback_dibayar = true,
        catatan_admin = coalesce(catatan_admin, '') ||
          case when catatan_admin is null then '' else ' ' end ||
          'Cashback dibayar oleh ' || coalesce(p_oleh, '-') || '.',
        updated_at = now()
    where id = p_event_id;

  return jsonb_build_object('ok', true, 'nominal', p_nominal);
end;
$$;

-- 6) KEAMANAN -------------------------------------------------
alter table public.mitra_konten         enable row level security;
alter table public.mitra_konten_posting enable row level security;
alter table public.mitra_event          enable row level security;

revoke all on function public.mitra_ajukan_event(uuid, text, text, date, int, text, text, text) from public, anon, authenticated;
revoke all on function public.mitra_bayar_cashback_event(uuid, bigint, text)                     from public, anon, authenticated;

-- 7) PERIKSA HASIL --------------------------------------------
select
  (select count(*) from information_schema.tables where table_schema = 'public'
     and table_name in ('mitra_konten','mitra_konten_posting','mitra_event')) as tabel_baru,
  (select count(*) from information_schema.routines where routine_schema = 'public'
     and routine_name in ('mitra_ajukan_event','mitra_bayar_cashback_event')) as fungsi;
