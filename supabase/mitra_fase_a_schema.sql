-- =============================================================
-- FASE A — Katalog mitra, pesanan, status, dan buku saldo
-- Jalankan sekali di Supabase → SQL Editor → New query → Run.
-- Aman diulang: semua memakai IF NOT EXISTS / OR REPLACE.
-- =============================================================

-- 1) KATALOG BOTOL KHUSUS MITRA ------------------------------
create table if not exists public.mitra_produk (
  id            uuid primary key default gen_random_uuid(),
  rasa          text   not null,
  ukuran        text   not null,                 -- '150' | '250'
  harga_mitra   bigint not null,
  harga_anjuran bigint not null default 0,
  image_url     text,
  aktif         boolean not null default true,
  urutan        int    not null default 0,
  created_at    timestamptz not null default now(),
  unique (rasa, ukuran)
);

-- Isi awal: 5 rasa x 2 ukuran. Harga mitra 8.500 / 15.500,
-- harga jual anjuran mengikuti harga pusat 10.000 / 17.000.
insert into public.mitra_produk (rasa, ukuran, harga_mitra, harga_anjuran, urutan)
select r.rasa, u.ukuran, u.harga_mitra, u.harga_anjuran, r.urutan * 10 + u.urutan
from (values ('Original',1),('Pandan',2),('Creme Brulee',3),('Salted Caramel',4),('Taro',5)) as r(rasa, urutan)
cross join (values ('150',8500,10000,1),('250',15500,17000,2)) as u(ukuran, harga_mitra, harga_anjuran, urutan)
on conflict (rasa, ukuran) do nothing;

-- 2) BUKU SALDO ----------------------------------------------
-- Saldo TIDAK disimpan sebagai satu angka. Saldo = jumlah mutasi
-- berstatus 'verified', sehingga tiap rupiah selalu bisa ditelusuri.
create table if not exists public.mitra_saldo (
  id          uuid primary key default gen_random_uuid(),
  mitra_id    uuid not null references public.mitra_dropship(id) on delete cascade,
  tanggal     date not null default ((now() at time zone 'utc' + interval '7 hours')::date),
  keterangan  text not null,
  tipe        text not null default 'koreksi',   -- aktivasi|topup|pesanan|cashback|koreksi
  nominal     bigint not null,                   -- positif menambah, negatif mengurangi
  status      text not null default 'verified',  -- pending|verified|ditolak
  ref         text,
  created_at  timestamptz not null default now()
);
create index if not exists idx_mitra_saldo_mitra on public.mitra_saldo(mitra_id, created_at desc);
create index if not exists idx_mitra_saldo_status on public.mitra_saldo(mitra_id, status);

-- 3) PESANAN --------------------------------------------------
create sequence if not exists public.mitra_pesanan_seq start 1;

create table if not exists public.mitra_pesanan (
  id             uuid primary key default gen_random_uuid(),
  kode           text unique not null,
  mitra_id       uuid not null references public.mitra_dropship(id) on delete cascade,
  metode         text not null default 'kirim',   -- kirim | ambil
  tanggal_terima date,
  alamat         text,
  catatan        text,
  total_botol    int    not null default 0,
  subtotal       bigint not null default 0,
  status         text   not null default 'menunggu_konfirmasi',
                 -- menunggu_konfirmasi | diproses | dikirim | selesai | dibatalkan
  kurir          text,
  tgl_kirim      date,
  tgl_diterima   date,
  created_at     timestamptz not null default now()
);
create index if not exists idx_mitra_pesanan_mitra on public.mitra_pesanan(mitra_id, created_at desc);
create index if not exists idx_mitra_pesanan_status on public.mitra_pesanan(status);

create table if not exists public.mitra_pesanan_item (
  id         uuid primary key default gen_random_uuid(),
  pesanan_id uuid not null references public.mitra_pesanan(id) on delete cascade,
  produk_id  uuid references public.mitra_produk(id) on delete set null,
  nama       text   not null,
  ukuran     text   not null,
  qty        int    not null,
  harga      bigint not null
);
create index if not exists idx_mitra_pesanan_item on public.mitra_pesanan_item(pesanan_id);

-- 4) PEMBUATAN PESANAN DALAM SATU TRANSAKSI -------------------
-- Harga diambil dari tabel, bukan dari aplikasi. Baris mitra dikunci
-- supaya dua pesanan yang dikirim bersamaan tidak sama-sama lolos
-- pemeriksaan saldo dan membuat saldo jadi minus.
create or replace function public.mitra_buat_pesanan(
  p_mitra_id       uuid,
  p_metode         text,
  p_tanggal_terima date,
  p_alamat         text,
  p_catatan        text,
  p_items          jsonb,
  p_min_botol      int default 25
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item       jsonb;
  v_qty        int;
  v_produk     public.mitra_produk%rowtype;
  v_total      bigint := 0;
  v_botol      int := 0;
  v_saldo      bigint;
  v_kode       text;
  v_pesanan_id uuid;
begin
  perform 1 from public.mitra_dropship where id = p_mitra_id for update;
  if not found then raise exception 'MITRA_TIDAK_DITEMUKAN'; end if;

  for v_item in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) loop
    v_qty := greatest(coalesce((v_item->>'qty')::int, 0), 0);
    continue when v_qty = 0;
    select * into v_produk from public.mitra_produk
      where id = (v_item->>'produk_id')::uuid and aktif = true;
    if not found then raise exception 'PRODUK_TIDAK_VALID'; end if;
    v_botol := v_botol + v_qty;
    v_total := v_total + v_qty * v_produk.harga_mitra;
  end loop;

  if v_botol < p_min_botol then
    raise exception 'MIN_BOTOL:%', p_min_botol - v_botol;
  end if;

  select coalesce(sum(nominal), 0) into v_saldo
    from public.mitra_saldo where mitra_id = p_mitra_id and status = 'verified';
  if v_saldo < v_total then
    raise exception 'SALDO_KURANG:%', v_total - v_saldo;
  end if;

  v_kode := 'RG-' || lpad(nextval('public.mitra_pesanan_seq')::text, 4, '0');

  insert into public.mitra_pesanan
    (kode, mitra_id, metode, tanggal_terima, alamat, catatan, total_botol, subtotal)
  values
    (v_kode, p_mitra_id, coalesce(nullif(p_metode,''),'kirim'), p_tanggal_terima,
     nullif(p_alamat,''), nullif(p_catatan,''), v_botol, v_total)
  returning id into v_pesanan_id;

  for v_item in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) loop
    v_qty := greatest(coalesce((v_item->>'qty')::int, 0), 0);
    continue when v_qty = 0;
    select * into v_produk from public.mitra_produk where id = (v_item->>'produk_id')::uuid;
    insert into public.mitra_pesanan_item (pesanan_id, produk_id, nama, ukuran, qty, harga)
    values (v_pesanan_id, v_produk.id, v_produk.rasa, v_produk.ukuran, v_qty, v_produk.harga_mitra);
  end loop;

  insert into public.mitra_saldo (mitra_id, keterangan, tipe, nominal, status, ref)
  values (p_mitra_id, 'Pesanan ' || v_kode, 'pesanan', -v_total, 'verified', v_kode);

  return jsonb_build_object(
    'id', v_pesanan_id, 'kode', v_kode,
    'subtotal', v_total, 'total_botol', v_botol,
    'saldo_sisa', v_saldo - v_total
  );
end $$;

-- 5) KEAMANAN -------------------------------------------------
-- RLS menyala tanpa policy anon: tabel ini hanya boleh disentuh
-- dari server lewat service-role, persis seperti tabel HR.
alter table public.mitra_produk        enable row level security;
alter table public.mitra_saldo         enable row level security;
alter table public.mitra_pesanan       enable row level security;
alter table public.mitra_pesanan_item  enable row level security;

revoke all on function public.mitra_buat_pesanan(uuid,text,date,text,text,jsonb,int) from public, anon, authenticated;
