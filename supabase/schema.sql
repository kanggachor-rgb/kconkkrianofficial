-- Jalankan seluruh isi file ini di Supabase: SQL Editor -> New query -> Run.
-- Aman dijalankan ulang.

-- 1. Daftar email admin (yang boleh mengubah katalog)
create table if not exists public.admin_emails (
  email text primary key
);
alter table public.admin_emails enable row level security;
-- Tidak ada policy: tabel ini tidak bisa dibaca dari browser, hanya lewat fungsi is_admin().

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_emails
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
grant execute on function public.is_admin() to anon, authenticated;

-- 2. Pengaturan toko (satu baris saja)
create table if not exists public.shop_settings (
  id int primary key default 1 check (id = 1),
  eyebrow text not null default 'Katalog koleksi',
  title text not null default 'Koleksi Baju',
  subtitle text not null default 'Lihat foto, warna, bahan, dan ukuran setiap baju.',
  name text not null default '',
  wa text not null default ''
);
insert into public.shop_settings (id) values (1) on conflict (id) do nothing;

-- 3. Baju
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'Lainnya',
  price integer not null default 0 check (price >= 0),
  description text not null default '',
  material text not null default '',
  care text not null default '',
  colors jsonb not null default '[]',      -- [["Nama warna", "#aabbcc"], ...]
  sizes text[] not null default '{S,M,L,XL}',
  size_chart jsonb not null default '[]',  -- [["M", 104, 70], ...] ukuran, lingkar dada, panjang
  photos text[] not null default '{}',     -- alamat foto, foto pertama = foto utama
  shape text not null default 'shirt',     -- gambar pengganti kalau belum ada foto
  is_published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists products_order_idx on public.products (sort_order, created_at desc);

-- 4. Aturan akses (Row Level Security)
alter table public.shop_settings enable row level security;
alter table public.products enable row level security;

drop policy if exists "settings dibaca semua orang" on public.shop_settings;
create policy "settings dibaca semua orang" on public.shop_settings for select using (true);
drop policy if exists "settings diubah admin" on public.shop_settings;
create policy "settings diubah admin" on public.shop_settings for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "baju tampil dibaca semua orang" on public.products;
create policy "baju tampil dibaca semua orang" on public.products for select
  using (is_published or public.is_admin());
drop policy if exists "baju diubah admin" on public.products;
create policy "baju diubah admin" on public.products for all
  using (public.is_admin()) with check (public.is_admin());

-- 5. Tempat penyimpanan foto
insert into storage.buckets (id, name, public)
values ('product-photos', 'product-photos', true)
on conflict (id) do update set public = true;

drop policy if exists "foto diunggah admin" on storage.objects;
create policy "foto diunggah admin" on storage.objects for insert
  with check (bucket_id = 'product-photos' and public.is_admin());
drop policy if exists "foto diubah admin" on storage.objects;
create policy "foto diubah admin" on storage.objects for update
  using (bucket_id = 'product-photos' and public.is_admin());
drop policy if exists "foto dihapus admin" on storage.objects;
create policy "foto dihapus admin" on storage.objects for delete
  using (bucket_id = 'product-photos' and public.is_admin());
-- Foto bisa dilihat semua orang lewat alamat publiknya karena bucket bersifat public.
