# Lookbook Koleksi Baju

Katalog baju bergaya undangan digital. Foto, warna, bahan, ukuran, dan harga tiap baju bisa dilihat banyak orang lewat satu link. Pemilik mengisi dan mengubah isinya dari halaman admin.

- **Tampilan:** situs statis (HTML, CSS, JavaScript biasa), tanpa proses build
- **Data dan foto:** Supabase (database Postgres + penyimpanan foto + login)
- **Hosting:** Vercel, kode di GitHub

```
index.html          katalog yang dilihat pengunjung
admin.html          halaman pemilik (login, tambah/ubah/hapus baju, unggah foto)
js/config.js        tempat mengisi URL dan anon key Supabase
supabase/schema.sql tabel, aturan akses, dan tempat foto
supabase/seed.sql   baju contoh (opsional)
```

## 1. Siapkan Supabase

1. Buat akun di supabase.com, lalu **New project**. Catat kata sandi database-nya.
2. Buka **SQL Editor → New query**, tempel seluruh isi `supabase/schema.sql`, tekan **Run**.
3. (Opsional) Jalankan juga `supabase/seed.sql` supaya ada baju contoh.
4. Buka **Authentication → Users → Add user → Create new user**. Isi emailmu dan kata sandi, centang **Auto Confirm User**. Ini akun untuk masuk ke halaman admin.
5. Buka **Authentication → Sign In / Providers** (atau Settings), matikan **Allow new users to sign up**, supaya orang lain tidak bisa mendaftar.
6. Kembali ke **SQL Editor**, jalankan ini dengan emailmu:
   ```sql
   insert into public.admin_emails (email) values ('emailmu@contoh.com');
   ```
7. Buka **Project Settings → API**. Salin **Project URL** dan **anon public key**.

## 2. Isi konfigurasi

Buka `js/config.js`, ganti dua nilai itu:

```js
export const SUPABASE_URL = "https://abcdefgh.supabase.co";
export const SUPABASE_ANON_KEY = "eyJ...";
```

Anon key memang dibuat untuk dipakai di browser dan aman ikut di GitHub. Data tetap terlindungi oleh aturan akses di `schema.sql`: pengunjung hanya bisa melihat, hanya email di `admin_emails` yang bisa mengubah. Jangan pernah memasukkan `service_role` key.

## 3. Upload ke GitHub

1. Buat repository baru di github.com (nama bebas, misalnya `katalog-baju`).
2. Klik **Add file → Upload files**, seret seluruh isi folder ini (termasuk folder `js`, `css`, `supabase`), lalu **Commit changes**.

## 4. Deploy di Vercel

1. Masuk ke vercel.com dengan akun GitHub, klik **Add New → Project**, pilih repository tadi.
2. **Framework Preset:** Other. Kosongkan Build Command dan Output Directory. Klik **Deploy**.
3. Setelah selesai, kamu dapat alamat seperti `katalog-baju.vercel.app`. Itu link yang dibagikan ke pengunjung.

Setiap kali kamu mengubah file di GitHub, Vercel otomatis memasang versi barunya. Mengisi baju dan foto lewat halaman admin tidak perlu deploy ulang.

## 5. Pemakaian sehari-hari

- Buka `alamat-kamu.vercel.app/admin`, masuk dengan email dan kata sandi dari langkah 1.
- **Pengaturan toko:** judul cover, nama toko, nomor WhatsApp.
- **Tambah baju:** unggah banyak foto sekaligus (foto pertama jadi foto utama), isi nama, harga, warna, ukuran, bahan, dan tabel ukuran. Hilangkan centang "Tampilkan di katalog" untuk menyimpan sebagai draf.
- Hapus baju contoh dari daftar kalau sudah tidak dipakai.

Di iPhone, buka link di Safari, ketuk Bagikan, lalu **Tambah ke Layar Utama** supaya muncul seperti aplikasi.

## Kalau ada masalah

- **Halaman bilang "Supabase belum disambungkan":** `js/config.js` belum diisi atau belum ter-upload ulang.
- **"Koleksi belum bisa dimuat":** `schema.sql` belum dijalankan, atau URL/key salah.
- **Login berhasil tapi muncul "Akun ini belum jadi admin":** email belum dimasukkan ke `admin_emails` (langkah 1 nomor 6), pastikan ejaannya sama.
- **Gagal mengunggah foto:** pastikan bucket `product-photos` ada di Storage dan `schema.sql` sudah dijalankan penuh.
