-- =============================================================
-- FASE B-1 — Top-up saldo (dengan bukti) & pengelolaan pesanan
-- Jalankan sekali di Supabase → SQL Editor → New query → Run.
-- Aman diulang. Membutuhkan mitra_fase_a_schema.sql sudah dijalankan.
-- =============================================================

-- 1) PENGAJUAN TOP-UP -----------------------------------------
create table if not exists public.mitra_topup (
  id               uuid primary key default gen_random_uuid(),
  mitra_id         uuid   not null references public.mitra_dropship(id) on delete cascade,
  nominal          bigint not null check (nominal > 0),
  metode           text   not null default 'Transfer bank',
  tanggal_transfer date,
  bukti_url        text   not null,
  catatan          text,
  status           text   not null default 'menunggu',  -- menunggu|terverifikasi|ditolak
  alasan_tolak     text,
  saldo_id         uuid references public.mitra_saldo(id) on delete set null,
  diproses_oleh    uuid,
  diproses_at      timestamptz,
  created_at       timestamptz not null default now()
);
create index if not exists idx_mitra_topup_mitra  on public.mitra_topup(mitra_id, created_at desc);
create index if not exists idx_mitra_topup_status on public.mitra_topup(status, created_at);

-- 2) VERIFIKASI TOP-UP DALAM SATU TRANSAKSI -------------------
-- Baris top-up dikunci lebih dulu dan statusnya diperiksa di dalam kunci.
-- Tanpa itu, tombol yang terklik dua kali bisa menambah saldo dua kali.
create or replace function public.mitra_verifikasi_topup(
  p_topup_id uuid,
  p_oleh     uuid
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_topup   public.mitra_topup%rowtype;
  v_saldo_id uuid;
  v_saldo    bigint;
begin
  select * into v_topup from public.mitra_topup where id = p_topup_id for update;
  if not found then raise exception 'TOPUP_TIDAK_DITEMUKAN'; end if;
  if v_topup.status <> 'menunggu' then raise exception 'SUDAH_DIPROSES:%', v_topup.status; end if;

  insert into public.mitra_saldo (mitra_id, keterangan, tipe, nominal, status, ref)
  values (v_topup.mitra_id,
          'Top-up saldo' || coalesce(' — ' || nullif(v_topup.metode, ''), ''),
          'topup', v_topup.nominal, 'verified', v_topup.id::text)
  returning id into v_saldo_id;

  update public.mitra_topup
     set status = 'terverifikasi', saldo_id = v_saldo_id,
         diproses_oleh = p_oleh, diproses_at = now(), alasan_tolak = null
   where id = p_topup_id;

  select coalesce(sum(nominal), 0) into v_saldo
    from public.mitra_saldo where mitra_id = v_topup.mitra_id and status = 'verified';

  return jsonb_build_object('mitra_id', v_topup.mitra_id, 'nominal', v_topup.nominal, 'saldo_baru', v_saldo);
end $$;

-- 3) PEMBATALAN PESANAN DALAM SATU TRANSAKSI ------------------
-- Saldo dikembalikan tepat satu kali: status diperiksa di dalam kunci baris.
create or replace function public.mitra_batalkan_pesanan(
  p_pesanan_id uuid,
  p_alasan     text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pesanan public.mitra_pesanan%rowtype;
  v_saldo   bigint;
begin
  select * into v_pesanan from public.mitra_pesanan where id = p_pesanan_id for update;
  if not found then raise exception 'PESANAN_TIDAK_DITEMUKAN'; end if;
  if v_pesanan.status not in ('menunggu_konfirmasi', 'diproses') then
    raise exception 'TIDAK_BISA_DIBATALKAN:%', v_pesanan.status;
  end if;

  update public.mitra_pesanan set status = 'dibatalkan' where id = p_pesanan_id;

  insert into public.mitra_saldo (mitra_id, keterangan, tipe, nominal, status, ref)
  values (v_pesanan.mitra_id,
          'Pengembalian pesanan ' || v_pesanan.kode || coalesce(' — ' || nullif(p_alasan, ''), ''),
          'koreksi', v_pesanan.subtotal, 'verified', v_pesanan.kode);

  select coalesce(sum(nominal), 0) into v_saldo
    from public.mitra_saldo where mitra_id = v_pesanan.mitra_id and status = 'verified';

  return jsonb_build_object('mitra_id', v_pesanan.mitra_id, 'dikembalikan', v_pesanan.subtotal, 'saldo_baru', v_saldo);
end $$;

-- 4) KEAMANAN -------------------------------------------------
alter table public.mitra_topup enable row level security;
revoke all on function public.mitra_verifikasi_topup(uuid, uuid) from public, anon, authenticated;
revoke all on function public.mitra_batalkan_pesanan(uuid, text) from public, anon, authenticated;
