# FinTrack

## Deskripsi Project

FinTrack API merupakan RESTful API untuk monitoring dan pengelolaan keuangan pribadi. Sistem ini membantu pengguna mencatat pemasukan, pengeluaran, saldo dompet, anggaran bulanan, dan target tabungan.

## Fitur yang direncanakan


- Pengelolaan dompet.
- Pengelolaan kategori.
- Pengelolaan transaksi keuangan.
- Pengelolaan anggaran.
- Pengelolaan target tabungan.
- Monitoring dan laporan keuangan.

## Teknologi dan target integrasi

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
- [x] Konfigurasi PostgreSQL dan Sequelize diselesaikan pada minggu kedua.
- [X] Implementasi endpoint health check.

### Minggu 1 — Penyempurnaan Phase 01

- [x] Validasi konfigurasi aplikasi, pembatasan CORS dan pemuatan dotenv tanpa log rutin.
- [x] Pengujian lokal dengan npm test berhasil, 8 tes dalam 2 suite.

Gunakan Node.js 24 dan npm ci. Salin .env.example ke .env hanya jika belum ada. Jalankan npm run dev dan periksa GET /api/v1/health untuk status proses API. CORS_ORIGINS menerima daftar origin yang dipisahkan koma tanpa garis miring akhir. Produksi mewajibkan origin HTTPS eksplisit.

## Rencana pengembangan full-stack

Backend Express tetap di root. Setelah autentikasi, prioritas berikutnya adalah modul keuangan, laporan, pengujian, Swagger/OpenAPI, Postman dan persiapan deployment. Target backend mencakup Vercel, Supabase serta VPS dengan PM2, Nginx dan Tailscale untuk UCP 2.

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

Gunakan DATABASE_URL Supabase sesuai panduan Phase 03. Hindari menyimpan rahasia di Git.

Pengembangan saat ini menggunakan Supabase. Skrip test:db lama khusus untuk klaster lokal terisolasi dan tidak digunakan pada alur Supabase.

### Minggu 2 — Phase 02, skema dan integritas data

- [x] Satu migration transaksional, tujuh model, sembilan relasi satu ke banyak, indeks, constraint, trigger saldo dan seeder untuk pengembangan serta tes.
- [x] Pada 23 Desember 2026, npm test lulus 11/11 dan npm run test:db lulus 11/11 di PostgreSQL 18 lokal. Kolom tujuh model sesuai dengan hasil migration. Pengujian mencakup kepemilikan referensi, sesi, anggaran terlampaui, simpanan independen, nominal, konkurensi, rollback dan perpindahan transaksi.
- [x] Pembatalan seeder mempertahankan kedua akun lain. Migration berhasil dibatalkan dan diterapkan ulang.

Setelah menyiapkan database pengembangan, jalankan npm run db:migrate lalu npm run db:status. Opsional, npm run db:seed membuat akun nonaktif dengan kata sandi acak beserta data contoh. Jangan gunakan data contoh untuk frontend. npm run db:unseed menghapus akun contoh beserta datanya. npm run db:undo membatalkan migration terakhir dan menghapus tabel terkait. Gunakan pembatalan hanya pada database yang aman untuk dihapus, mulai dari seeder.

Gunakan connect() dari src/config/database.js dan initModels(db) dari src/models/index.js. Gunakan migration untuk perubahan skema. Jangan gunakan sync untuk membangun database. Di API mendatang, batasi semua akses menurut userId dari sesi dan pilih atribut respons secara eksplisit. Constraint mencegah relasi silang, sedangkan otorisasi pembacaan masih memerlukan pemeriksaan di API.

Nominal disimpan sebagai NUMERIC(19,2). Pertahankan bentuk string atau gunakan Decimal.js dalam perhitungan. Saldo awal berasal dari wallets.balance. Trigger PostgreSQL menentukan tipe dari kategori dan menyesuaikan saldo ketika transaksi dibuat, diubah atau dihapus. Jangan memperbarui saldo kedua kalinya di service. Saldo negatif diperbolehkan. Anggaran memakai tanggal pertama bulan dan kategori pengeluaran. Tabungan tidak mengubah saldo.

### Minggu 2 — Dokumentasi perancangan

- [x] [ERD Mermaid](docs/diagrams/erd.mmd) memuat tujuh tabel aplikasi. Pemeriksaan lokal mencocokkan 54 kolom dan sembilan relasi dengan model Sequelize. Tabel metadata internal Sequelize tidak ditampilkan.
- [x] [Use Case Diagram PlantUML](docs/diagrams/use-case.puml) membedakan status API dan autentikasi yang sudah aktif dari fitur yang direncanakan. Diagram dapat diekspor ke SVG atau PNG dari editor masing-masing.

Referensi transaksi ke dompet memakai pasangan user_id dan wallet_id. Referensi transaksi dan anggaran ke kategori memakai user_id, category_id dan category_type. Email unik tanpa membedakan kapital. Nama dompet unik per pemilik dan nama kategori unik per pemilik serta tipe. Satu kategori pengeluaran hanya memiliki satu anggaran per pemilik per bulan.

## Phase 03 — Autentikasi dan otorisasi

API menyediakan pemeriksaan status dan enam endpoint autentikasi. Belum ada deployment atau frontend aktif.

### Minggu 2 — Awal Phase 03, kontrol akses berdasarkan peran

- [x] Menambahkan middleware requireRole untuk memeriksa status aktif dan peran akun. Middleware mengembalikan 401 tanpa identitas dan 403 jika akun tidak aktif atau peran tidak diizinkan.
- [x] npm test lulus 20/20 dalam empat suite, termasuk sembilan tes baru pada aplikasi Express khusus pengujian.
- [x] Endpoint profil memakai middleware peran setelah autentikasi memuat akun terkini ke req.user. Pemeriksaan kepemilikan data keuangan tetap diperlukan untuk setiap pengguna, termasuk admin.

### Minggu 2 — Supabase dan konfigurasi sesi

- [x] Menyiapkan template Supabase, validasi konfigurasi sesi dan migration Row Level Security (RLS) untuk tujuh tabel. Lulus 22 tes aplikasi dan 12 tes database di PostgreSQL 18 sementara. Selanjutnya 23 tes aplikasi lulus, koneksi TLS ke Supabase berhasil di port 6543 dan migration berhasil di port 5432. Ketiga migration berstatus up. RLS telah diverifikasi pada tujuh tabel aplikasi dan tabel internal SequelizeMeta.

Gunakan proyek Supabase khusus FinTrack. Salin URI dari Connect ke DATABASE_URL di .env. Gunakan Session pooler port 5432 untuk migration dan development. Transaction pooler port 6543 dapat digunakan saat runtime. Encode karakter khusus password dalam URI. DATABASE_URL mengutamakan TLS terverifikasi dan menggantikan DB_HOST, DB_USER serta parameter terpisah di luar pengujian. Buat JWT_SECRET dengan perintah di .env.example. Simpan semua rahasia hanya di backend. Jangan memasukkan file .env ke Git.

Gunakan koneksi pemilik tabel untuk migration dan backend. Nonaktifkan Data API bila tidak digunakan sebelum menjalankan migration. Jalankan npm run db:migrate kemudian npm run db:status. RLS aktif tanpa policy klien pada tabel aplikasi. Hindari db:undo di Supabase karena membatalkan migration keamanan akan menonaktifkan RLS. Untuk verifikasi konfigurasi gunakan npm test. Tidak perlu menjalankan seeder di Supabase.

Jika Node.js belum mempercayai CA Supabase, simpan [sertifikat publik resmi](https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt) sebagai .env.supabase.crt di root. File ini diabaikan Git dan dimuat saat mengakses host Supabase. Verifikasi TLS tetap aktif.

### Minggu 2 — Phase 03, integrasi autentikasi

- [x] Registrasi pengguna biasa, bcrypt, login, JWT 15 menit, rotasi refresh token 7 hari, logout dan profil.
- [x] npm test lulus 28/28 dalam enam suite. npm run test:supabase berhasil menguji seluruh endpoint melalui Express dan Supabase pengembangan. Akun acak dibersihkan setelah tes. Dua refresh serentak menghasilkan satu respons 200 dan satu 401. Sesi lama ditolak setelah refresh dan logout.
- [x] Uji penolakan role pada registrasi, konflik email, akun nonaktif, batas percobaan, preflight CORS dan CSRF.

| Metode | Jalur | Masukan |
| --- | --- | --- |
| POST | /api/v1/auth/register | name, email, password |
| POST | /api/v1/auth/login | email, password |
| POST | /api/v1/auth/refresh | cookie ft_refresh |
| POST | /api/v1/auth/logout | cookie ft_refresh |
| GET | /api/v1/auth/me | Bearer JWT |
| PATCH | /api/v1/auth/me | Bearer JWT dan name |

Gunakan JSON. Nama 2–100 karakter dan kata sandi minimal 8 karakter, maksimal 72 byte UTF-8. Semua POST autentikasi memerlukan header X-FinTrack-CSRF bernilai 1. Browser harus memakai origin yang terdaftar dan mengaktifkan withCredentials. Simpan data.accessToken di memori dan kirim Authorization dengan skema Bearer. Cookie HttpOnly otomatis dikirim ke jalur autentikasi dan memakai Secure di produksi. Database hanya menyimpan hash refresh token. Rotasi mencabut akses lama. Frontend perlu menyatukan permintaan refresh bersamaan.

Pembatasan berlaku per IP selama 15 menit pada setiap proses Express. Batasnya 10 registrasi, 10 login gagal, 60 refresh dan 60 logout. Sebelum deployment multi-instance, siapkan penyimpanan bersama dan verifikasi konfigurasi proxy. Berikutnya Phase 04 untuk dompet pribadi.
