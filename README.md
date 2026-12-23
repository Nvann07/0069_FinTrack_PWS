
# FinTrack API

## Deskripsi Project

FinTrack API merupakan RESTful API untuk monitoring dan pengelolaan keuangan pribadi. Sistem ini membantu pengguna mencatat pemasukan, pengeluaran, saldo dompet, anggaran bulanan, dan target tabungan.

## Fitur Utama

- Autentikasi dan otorisasi pengguna.
- Pengelolaan dompet.
- Pengelolaan kategori.
- Pengelolaan transaksi keuangan.
- Pengelolaan anggaran.
- Pengelolaan target tabungan.
- Monitoring dan laporan keuangan.

## Teknologi yang Digunakan

- Node.js
- Express.js
- PostgreSQL
- Sequelize ORM
- JWT dan bcrypt
- Swagger/OpenAPI
- Jest dan Supertest
- Supabase dan Vercel

## Progress Pengembangan

### Minggu 1 — Inisialisasi Project

- [X] Inisialisasi project Node.js.
- [X] Inisialisasi repository Git.
- [X] Membuat dokumentasi awal project.
- [X] Instalasi dependency.
- [X] Membuat struktur folder layered architecture.
- [X] Konfigurasi Express.js.
- [X] Konfigurasi environment variable.
- [ ] Konfigurasi PostgreSQL dan Sequelize.
- [X] Implementasi endpoint health check.

## Hasil Pengembangan

API dasar telah dapat dijalankan pada lingkungan lokal.
Endpoint health check dan penanganan endpoint yang tidak
ditemukan telah diuji menggunakan Jest dan Supertest.

### Rencana Pengembangan Berikutnya

- Konfigurasi database PostgreSQL.
- Konfigurasi Sequelize ORM.
- Pembuatan model dan migration database.
- Pembuatan relasi antarentitas.

### Minggu 1 — Penyempurnaan Phase 01

- [x] Validasi konfigurasi aplikasi, pembatasan CORS dan pemuatan dotenv tanpa log rutin.
- [x] Pengujian lokal dengan npm test berhasil, 8 tes dalam 2 suite.
- [x] Menetapkan pedoman kontribusi individu di AGENTS.md.

Gunakan Node.js 24 dan npm ci. Salin .env.example ke .env hanya jika belum ada. Jalankan npm run dev dan periksa GET /api/v1/health untuk status proses API. CORS_ORIGINS menerima daftar origin yang dipisahkan koma tanpa garis miring akhir. Produksi mewajibkan origin HTTPS eksplisit.

## Rencana pengembangan full-stack

Backend Express tetap di root. Setelah database, prioritas berikutnya adalah autentikasi dan RBAC, modul keuangan, laporan, pengujian, Swagger/OpenAPI, Postman dan persiapan deployment. Target backend mencakup Vercel, Supabase serta VPS dengan PM2, Nginx dan Tailscale untuk UCP 2.

| Tahap | Rencana frontend di frontend/ | Status |
| --- | --- | --- |
| 11 | React, Vite, Tailwind, navigasi responsif dan tema hitam, abu-abu, putih | Direncanakan |
| 12 | Autentikasi, sesi dan pembatasan akses | Direncanakan |
| 13 | Pengelolaan dompet, kategori, transaksi, anggaran dan tabungan | Direncanakan |
| 14 | Dashboard, laporan, pengaturan dan administrasi | Direncanakan |
| 15 | Tes menyeluruh, persiapan demo dan deployment dengan persetujuan | Direncanakan |

Dokumentasi perancangan dibatasi pada ERD dan Use Case Diagram. Pemilik proyek memutuskan untuk tidak membuat SRS formal. Belum ada konfirmasi bahwa dosen menghapus persyaratan tersebut.

### Minggu 2 — Phase 02, koneksi PostgreSQL

- [x] Konfigurasi Sequelize dan Sequelize CLI, validasi kredensial, TLS wajib di produksi dan nama database berakhiran _test untuk lingkungan test.
- [x] Sebelas tes Jest lulus. Sequelize CLI berhasil memeriksa status migration pada klaster PostgreSQL 18 sementara.

Untuk pengembangan, siapkan database PostgreSQL kosong dan role pemilik skema. Isi DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD dan DB_SSL pada .env lokal. Hindari menyimpan rahasia di Git. Gunakan npm run db:status untuk memeriksa koneksi. Gunakan NODE_EXTRA_CA_CERTS jika sertifikat server memakai CA privat.

Untuk tes terisolasi, sediakan initdb, pg_ctl dan createdb di PATH atau atur $env:PG_BIN di PowerShell ke direktori bin PostgreSQL. Jalankan npm run test:db dengan akun nonadministrator. Skrip membuat klaster sementara di loopback, menggunakan kata sandi acak, lalu menghentikan dan membersihkannya.
