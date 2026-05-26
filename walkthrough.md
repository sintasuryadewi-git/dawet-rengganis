# Panduan Lengkap: Go-Live Dawet Rengganis Hari Ini

Panduan ini berisi langkah demi langkah terstruktur untuk menghubungkan aplikasi Anda ke database **Supabase asli (Real DB)**, menginisialisasi **Git**, dan mempublikasikannya ke **Vercel** agar web app Dawet Rengganis live hari ini juga!

---

## 🛠️ LANGKAH 1: Setup Database Supabase Asli

1. Buka [Supabase Dashboard](https://supabase.com) dan buat proyek baru (misal: `dawet-rengganis`).
2. Setelah proyek siap, salin berkas konfigurasi kredensial Anda di bagian **Project Settings -> API**:
   * **Project URL**
   * **API Key (anon public)**
3. Di root proyek Anda (`/Users/bmitax/Documents/dawet-rengganis`), buat berkas baru bernama **`.env.local`** (Anda bisa menyalin dari `.env.local.example`) dan isi seperti berikut:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://id-proyek-anda.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=api-key-anon-public-anda
   ```
4. Di bilah menu kiri dashboard Supabase Anda, pilih **SQL Editor** -> klik **New Query**.
5. Salin dan tempel skrip SQL lengkap dari berkas [supabase/schema.sql](file:///Users/bmitax/Documents/dawet-rengganis/supabase/schema.sql) ke dalam editor, lalu klik **Run**.
   > [!TIP]
   > Skrip ini secara otomatis membuat tabel-tabel terstruktur (`products`, `orders`, `order_items`, `members`, `shipping_zones`) sekaligus mengisi data awal (*seed data*) 10 menu asli Dawet Rengganis dengan harga baru beserta zona pengiriman!

---

## 📦 LANGKAH 2: Inisialisasi Git Lokal

Kita perlu membuat repositori lokal dan menyiapkannya sebelum di-push ke GitHub Anda:

1. Buka terminal Anda pada folder proyek:
   ```bash
   cd /Users/bmitax/Documents/dawet-rengganis
   ```
2. Inisialisasi git lokal:
   ```bash
   git init
   ```
3. Tambahkan semua berkas ke git:
   ```bash
   git add .
   ```
4. Lakukan commit pertama Anda:
   ```bash
   git commit -m "feat: init dawet rengganis premium web app with supabase"
   ```
5. Buat repositori baru di akun GitHub Anda (misal beri nama `dawet-rengganis`).
6. Sambungkan git lokal ke repositori GitHub baru Anda dan lakukan push:
   ```bash
   git remote add origin https://github.com/username-github-anda/dawet-rengganis.git
   git branch -M main
   git push -u origin main
   ```
   > [!WARNING]
   > Jangan khawatir, berkas `.env.local` yang berisi kunci rahasia Supabase Anda aman dan tidak akan ter-push ke GitHub karena sudah diabaikan secara otomatis oleh berkas `.gitignore`.

---

## 🚀 LANGKAH 3: Live Deployment ke Vercel

1. Buka [Vercel Dashboard](https://vercel.com) dan login menggunakan akun GitHub Anda.
2. Klik tombol **"Add New"** -> **"Project"**.
3. Cari repositori `dawet-rengganis` yang baru saja Anda push ke GitHub, lalu klik **"Import"**.
4. Di bagian **Environment Variables** sebelum klik deploy, masukkan kedua kunci Supabase Anda yang sama dengan berkas `.env.local`:
   * Nama: `NEXT_PUBLIC_SUPABASE_URL` | Nilai: *URL Supabase Anda*
   * Nama: `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Nilai: *Key anon Supabase Anda*
5. Klik tombol **"Deploy"**!
6. Vercel akan memproses kompilasi otomatis dalam waktu kurang dari 2 menit dan memberikan Anda **URL Live Resmi** (misal: `https://dawet-rengganis.vercel.app`).

---

## 💳 LANGKAH 4: Mendaftarkan Web App Live ke Xendit

Setelah aplikasi Anda live di Vercel:
1. Anda sekarang memiliki tautan URL live resmi untuk didaftarkan ke portal Xendit demi mendapatkan kunci produksi (production API key).
2. Ketika API key dari Xendit dan Fonnte Anda sudah aktif, Anda cukup memasukkannya ke konfigurasi Environment Variables di Vercel Anda, dan sistem akan langsung aktif 100% menggunakan data asli secara otomatis!

---

## 🌐 LANGKAH 5: Hubungkan Custom Domain Anda (Hostinger ke Vercel)

Jika Anda sudah memiliki domain sendiri yang dikelola di **Hostinger**, ikuti panduan berikut untuk menghubungkannya ke Vercel:

### 1. Tambahkan Domain di Dashboard Vercel
1. Masuk ke **Dashboard Vercel** -> pilih proyek `dawet-rengganis`.
2. Klik tab **"Settings"** di bagian atas -> klik **"Domains"** di menu sidebar kiri.
3. Masukkan domain Anda (misal: `dawetrengganis.com` atau subdomain `order.dawetrengganis.com`), lalu klik **"Add"**.
4. Vercel akan menganalisis domain Anda dan menyajikan konfigurasi **DNS Record** (berupa *A Record* atau *CNAME*) yang harus Anda pasang di Hostinger.

### 2. Atur DNS Record di Hostinger hPanel
1. Login ke **Hostinger hPanel** Anda -> masuk ke menu **"Domains"** -> pilih domain Anda.
2. Di menu sidebar kiri, klik **"DNS / Nameservers"**.
3. Di bagian **"DNS Records"**, tambahkan data sesuai petunjuk dari Vercel:
   * **Untuk Domain Utama (Apex Domain, misal: `dawetrengganis.com`):**
     * **Type**: `A`
     * **Name**: `@`
     * **Points to / Value**: `76.76.21.21`
     * **TTL**: Biarkan default (misal: `14400` atau `3600`)
   * **Untuk Subdomain (misal: `www.dawetrengganis.com` atau `order.dawetrengganis.com`):**
     * **Type**: `CNAME`
     * **Name**: `www` (atau nama subdomain Anda seperti `order`)
     * **Target**: `cname.vercel-dns.com`
     * **TTL**: Biarkan default
4. Klik **"Add Record"** untuk menyimpan perubahan.

### 3. Tunggu Proses Propagasi & SSL Otomatis
1. Setelah DNS ditambahkan di Hostinger, Vercel akan otomatis memantau perubahannya.
2. Proses pencocokan (propagasi) DNS biasanya memakan waktu antara **5 hingga 30 menit** (namun dalam kasus tertentu bisa sampai 24 jam).
3. Begitu tersambung, Vercel akan **secara otomatis menerbitkan sertifikat SSL gratis** (HTTPS) dari Let's Encrypt untuk domain Anda agar situs web aman diakses secara enkripsi!

