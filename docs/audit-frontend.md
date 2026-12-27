# Audit FinTrack · 24 Desember 2026

## Temuan dan perubahan

Baseline 939e429 menggunakan React, Vite, Tailwind, Lucide, Express, Joi dan Sequelize di PostgreSQL. Middleware memvalidasi JWT, sesi server dan role. Proyek memakai bcrypt, cookie refresh HttpOnly, serta header CSRF. Skema dan migration tetap di Sequelize. Tidak ada migration produksi dalam perubahan ini.

Workspace sebelumnya menghapus data di setiap pergantian filter. Navigasi hanya mengubah state lokal. Pilihan dompet dan kategori diminta ulang saat modal dibuka. Form registrasi memanggil login setelah register.

React Router sekarang mempertahankan DashboardLayout. Halaman ada di client/src/pages, URL dan guard di app/router.jsx, pemulihan sesi di app/Session.jsx, normalisasi filter di utils/filters.js, serta kebijakan cache di services/queries.js. Vercel meneruskan /api/v1 ke Express sebelum fallback SPA. /savings-goals memanggil /api/v1/saving-goals dan /profile memanggil /api/v1/auth/me.

TanStack Query memakai kunci resource, ID pengguna dan filter tervalidasi. Data umumnya segar selama satu menit, kategori dan pilihan formulir tiga menit. Entri tanpa pemakai disimpan sepuluh menit di memori dan dibersihkan saat logout. Fokus dan hover mempersiapkan modul serta data menu atau periode. Ketika periode belum tersedia, skeleton lokal menggantikan angka lama. Aplikasi membatalkan permintaan baca yang sudah ditinggalkan lewat AbortSignal.

Di backend, dashboard dengan view=overview melewati dua pembacaan tabel target dan anggaran serta agregasi pemakaian anggaran. Respons tanpa parameter tetap lengkap. Agregasi per hari dan kategori tetap di PostgreSQL. Urutan transaksi berdasarkan tanggal, waktu pembuatan dan ID menerima asc atau desc. Filter pemilik diterapkan di repository. Indeks periode, dompet dan kategori yang sudah ada memakai user_id sebagai awalan. Tidak ditambahkan indeks baru tanpa profil beban dan rencana eksekusi produksi.

## Pengukuran lokal

Jalankan npm run build dan npm run bench di `client/`. Chrome headless membuka dashboard kemudian berpindah ke Kategori, Ringkasan, Kategori dan Ringkasan. Respons API simulasi ditunda 120 ms. Durasi mencakup klik Playwright hingga elemen tujuan terlihat. Pencatatan DOM mengamati pemasangan kartu dan tidak menghitung semua render React.

| Metrik | Sebelum | Sesudah, pengukuran pertama |
| --- | --- | --- |
| Permintaan data termasuk dashboard awal, tanpa login | 5 | 2 |
| Klik pertama Kategori | 231 ms | 238 ms |
| Tiga kunjungan berikutnya | 220, 216, 221 ms | 46, 38, 44 ms |
| Pemasangan ulang bagian kartu saat kembali ke dashboard | 2 | 2 |
| JavaScript awal terkompresi gzip dari build | 77,89 kB | 101,34 kB pada build akhir |

Pengukuran ulang dengan build akhir menghasilkan 236, 137, 75 dan 79 ms dengan jumlah permintaan yang sama. Router dan cache menambah ukuran awal. Halaman internal dimuat bertahap. Waktu simulasi dipengaruhi beban komputer dan tidak mengukur latensi Supabase produksi. Hasil tidak menunjukkan percepatan kunjungan pertama.

## Reproduksi pengujian

- Dari `server/` jalankan npm test. Untuk tes integrasi lokal, pastikan PostgreSQL 18 di PATH atau atur PG_BIN ke direktori bin, pasang Chrome dan build frontend dahulu. Jalankan npm run test:db -- --browser-only untuk membuat klaster sementara, menjalankan migration, menguji registrasi, CRUD, sesi, filter, histori browser dan dua akun, lalu menghentikan klaster. Gunakan --browser untuk menyertakan pemeriksaan skema lengkap.
- Dari `client/` jalankan npm ci, npm run lint, npm run build, npm run test:responsive dan npm run test:period. Data simulasi hanya ada di tes. Proyek ini JavaScript tanpa konfigurasi pemeriksaan tipe terpisah.
- Pengujian viewport memakai Chrome. Perangkat fisik dan performa database produksi memerlukan pengukuran tersendiri.
