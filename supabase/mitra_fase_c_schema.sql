-- =============================================================
-- FASE C — Mini POS mitra: stok, penjualan harian, dan laba.
-- Jalankan sekali di Supabase → SQL Editor → New query → Run.
-- Membutuhkan skema Fase A dan Fase B-2 sudah dijalankan.
-- Aman diulang: semua memakai IF NOT EXISTS / OR REPLACE.
-- =============================================================

-- 1) PENJUALAN MITRA KE PELANGGANNYA ---------------------------
-- Satu baris per transaksi jualan, dan nota pelanggan terbit dari
-- baris ini — supaya mitra tidak mengetik barang yang sama dua kali.
create sequence if not exists public.mitra_nota_seq start 1;

create table if not exists public.mitra_penjualan (
  id          uuid primary key default gen_random_uuid(),
  mitra_id    uuid not null references public.mitra_dropship(id) on delete cascade,
  kode        text unique not null,
  tanggal     date not null default ((now() at time zone 'utc' + interval '7 hours')::date),
  pelanggan   text,
  catatan     text,
  total_botol int    not null default 0,
  omzet       bigint not null default 0,
  hpp         bigint not null default 0,
  created_at  timestamptz not null default now()
);
create index if not exists idx_mitra_penjualan_mitra on public.mitra_penjualan(mitra_id, tanggal desc);

create table if not exists public.mitra_penjualan_item (
  id           uuid primary key default gen_random_uuid(),
  penjualan_id uuid not null references public.mitra_penjualan(id) on delete cascade,
  produk_id    uuid references public.mitra_produk(id) on delete set null,
  nama         text   not null,
  ukuran       text   not null,
  qty          int    not null check (qty > 0),
  harga_jual   bigint not null,
  hpp          bigint not null
);
create index if not exists idx_mitra_penjualan_item on public.mitra_penjualan_item(penjualan_id);

-- 2) KOREKSI STOK ----------------------------------------------
-- Stok masuk tidak pernah diinput manual; ia datang dari pesanan yang
-- sudah dikonfirmasi diterima. Tabel ini hanya untuk yang keluar bukan
-- karena terjual: pecah, kedaluwarsa, hilang, atau hasil hitung ulang.
create table if not exists public.mitra_stok_koreksi (
  id         uuid primary key default gen_random_uuid(),
  mitra_id   uuid not null references public.mitra_dropship(id) on delete cascade,
  nama       text not null,
  ukuran     text not null,
  qty        int  not null,                 -- negatif mengurangi, positif menambah
  tipe       text not null default 'rusak', -- rusak|kedaluwarsa|hilang|opname|lainnya
  catatan    text,
  tanggal    date not null default ((now() at time zone 'utc' + interval '7 hours')::date),
  created_at timestamptz not null default now()
);
create index if not exists idx_mitra_stok_koreksi on public.mitra_stok_koreksi(mitra_id, tanggal desc);

-- 3) STOK TERSEDIA ---------------------------------------------
-- Dihitung, bukan disimpan. Stok yang disimpan sebagai satu angka akan
-- meleset begitu ada satu pesanan dibatalkan atau satu penjualan dihapus,
-- dan melesetnya baru ketahuan saat hitung fisik.
create or replace function public.mitra_stok_tersedia(
  p_mitra_id uuid, p_nama text, p_ukuran text
) returns int
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce((
      select sum(i.qty) from public.mitra_pesanan_item i
      join public.mitra_pesanan p on p.id = i.pesanan_id
      where p.mitra_id = p_mitra_id and p.tgl_diterima is not null
        and p.status <> 'dibatalkan' and i.nama = p_nama and i.ukuran = p_ukuran
    ), 0)
    - coalesce((
      select sum(j.qty) from public.mitra_penjualan_item j
      join public.mitra_penjualan v on v.id = j.penjualan_id
      where v.mitra_id = p_mitra_id and j.nama = p_nama and j.ukuran = p_ukuran
    ), 0)
    + coalesce((
      select sum(k.qty) from public.mitra_stok_koreksi k
      where k.mitra_id = p_mitra_id and k.nama = p_nama and k.ukuran = p_ukuran
    ), 0);
$$;

-- 4) MENCATAT PENJUALAN ----------------------------------------
-- Satu transaksi: kunci baris mitra, periksa stok tiap produk di dalam
-- kunci, baru simpan. Tanpa kunci, dua pencatatan yang dikirim bersamaan
-- bisa sama-sama lolos pemeriksaan stok dan membuat stok jadi minus.
-- Harga pokok diambil dari tabel produk, bukan dari aplikasi.
create or replace function public.mitra_catat_penjualan(
  p_mitra_id  uuid,
  p_tanggal   date,
  p_pelanggan text,
  p_catatan   text,
  p_items     jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item     jsonb;
  v_qty      int;
  v_harga    bigint;
  v_produk   public.mitra_produk%rowtype;
  v_sisa     int;
  v_omzet    bigint := 0;
  v_hpp      bigint := 0;
  v_botol    int := 0;
  v_kode     text;
  v_id       uuid;
begin
  perform 1 from public.mitra_dropship where id = p_mitra_id for update;
  if not found then raise exception 'MITRA_TIDAK_DITEMUKAN'; end if;

  if p_tanggal > ((now() at time zone 'utc' + interval '7 hours')::date) then
    raise exception 'TANGGAL_DI_MASA_DEPAN';
  end if;

  for v_item in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) loop
    v_qty := greatest(coalesce((v_item->>'qty')::int, 0), 0);
    continue when v_qty = 0;

    select * into v_produk from public.mitra_produk
      where id = (v_item->>'produk_id')::uuid;
    if not found then raise exception 'PRODUK_TIDAK_VALID'; end if;

    v_sisa := public.mitra_stok_tersedia(p_mitra_id, v_produk.rasa, v_produk.ukuran);
    if v_qty > v_sisa then
      raise exception 'STOK_KURANG:%:%:%', v_produk.rasa, v_produk.ukuran, v_sisa;
    end if;

    v_harga := greatest(coalesce((v_item->>'harga_jual')::bigint, 0), 0);
    if v_harga = 0 then raise exception 'HARGA_KOSONG:%', v_produk.rasa; end if;

    v_botol := v_botol + v_qty;
    v_omzet := v_omzet + v_qty * v_harga;
    v_hpp   := v_hpp + v_qty * v_produk.harga_mitra;
  end loop;

  if v_botol = 0 then raise exception 'KOSONG'; end if;

  v_kode := 'NR-' || to_char(p_tanggal, 'YYMM') || '-' ||
            lpad(nextval('public.mitra_nota_seq')::text, 4, '0');

  insert into public.mitra_penjualan
    (mitra_id, kode, tanggal, pelanggan, catatan, total_botol, omzet, hpp)
  values
    (p_mitra_id, v_kode, p_tanggal, nullif(trim(coalesce(p_pelanggan, '')), ''),
     nullif(trim(coalesce(p_catatan, '')), ''), v_botol, v_omzet, v_hpp)
  returning id into v_id;

  for v_item in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) loop
    v_qty := greatest(coalesce((v_item->>'qty')::int, 0), 0);
    continue when v_qty = 0;
    select * into v_produk from public.mitra_produk where id = (v_item->>'produk_id')::uuid;
    insert into public.mitra_penjualan_item
      (penjualan_id, produk_id, nama, ukuran, qty, harga_jual, hpp)
    values
      (v_id, v_produk.id, v_produk.rasa, v_produk.ukuran, v_qty,
       greatest(coalesce((v_item->>'harga_jual')::bigint, 0), 0), v_produk.harga_mitra);
  end loop;

  return jsonb_build_object(
    'ok', true, 'penjualan_id', v_id, 'kode', v_kode,
    'omzet', v_omzet, 'hpp', v_hpp, 'botol', v_botol, 'laba', v_omzet - v_hpp
  );
end;
$$;

-- 5) MENGHAPUS PENJUALAN ---------------------------------------
-- Salah catat harus bisa dibatalkan, kalau tidak mitra akan berhenti
-- mencatat begitu ada satu baris yang salah. Hanya miliknya sendiri,
-- dan stoknya kembali dengan sendirinya karena stok selalu dihitung.
create or replace function public.mitra_hapus_penjualan(
  p_mitra_id uuid, p_penjualan_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v_kode text;
begin
  select kode into v_kode from public.mitra_penjualan
    where id = p_penjualan_id and mitra_id = p_mitra_id for update;
  if not found then raise exception 'PENJUALAN_TIDAK_DITEMUKAN'; end if;

  delete from public.mitra_penjualan where id = p_penjualan_id and mitra_id = p_mitra_id;
  return jsonb_build_object('ok', true, 'kode', v_kode);
end;
$$;

-- 6) KEAMANAN ---------------------------------------------------
alter table public.mitra_penjualan      enable row level security;
alter table public.mitra_penjualan_item enable row level security;
alter table public.mitra_stok_koreksi   enable row level security;

revoke all on function public.mitra_stok_tersedia(uuid, text, text)                  from public, anon, authenticated;
revoke all on function public.mitra_catat_penjualan(uuid, date, text, text, jsonb)   from public, anon, authenticated;
revoke all on function public.mitra_hapus_penjualan(uuid, uuid)                      from public, anon, authenticated;

-- 7) PERIKSA HASIL ----------------------------------------------
select
  (select count(*) from information_schema.tables where table_schema = 'public'
     and table_name in ('mitra_penjualan','mitra_penjualan_item','mitra_stok_koreksi')) as tabel_baru,
  (select count(*) from information_schema.routines where routine_schema = 'public'
     and routine_name in ('mitra_stok_tersedia','mitra_catat_penjualan','mitra_hapus_penjualan')) as fungsi,
  (select count(*) from pg_class where relkind = 'S' and relname = 'mitra_nota_seq') as urutan_nota;
