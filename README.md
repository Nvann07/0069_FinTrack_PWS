# FinTrack

[Audit frontend, pengujian dan performa](docs/audit-frontend.md)

[Aplikasi FinTrack](https://fintrack-v7.vercel.app/) | [Panduan kode frontend](frontend/README.md) | [Swagger produksi](https://fintrack-pws.vercel.app/api-docs/)

[Hasil pengujian](docs/pengujian-phase-09.md) · [Swagger UI](http://localhost:3000/api-docs/) · [OpenAPI JSON](http://localhost:3000/api-docs.json) · [Postman](postman/FinTrack.postman_collection.json) · [ERD](docs/diagrams/erd.mmd) · [Use Case](docs/diagrams/use-case.svg)

## Deskripsi Project

FinTrack API merupakan RESTful API untuk monitoring dan pengelolaan keuangan pribadi. Sistem ini membantu pengguna mencatat pemasukan, pengeluaran, saldo dompet, anggaran bulanan, dan target tabungan.

## Fitur API yang tersedia

- Pemeriksaan status, autentikasi, sesi dan profil.
- Pengelolaan dompet pribadi.
- Pengelolaan kategori pemasukan dan pengeluaran.
- Pengelolaan transaksi keuangan.
- Pengelolaan anggaran dan target tabungan.
- Dashboard dan laporan keuangan.
- Administrasi akun untuk admin.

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

Backend Express tetap di root. Phase 01–09 mencakup 37 operasi REST, dokumentasi dan pengujian. Phase 10A menyiapkan backend Vercel. Frontend dan backend sudah aktif di Vercel. Target backend mencakup Vercel, Supabase serta VPS dengan PM2, Nginx dan Tailscale untuk UCP 2.

| Tahap | Rencana frontend di frontend/ | Status |
| --- | --- | --- |
| 11 | React, Vite, Tailwind, navigasi responsif dan tema hitam, abu-abu, putih | Tersedia |
| 12 | Autentikasi, sesi dan pembatasan akses | Tersedia |
| 13 | Pengelolaan dompet, kategori, transaksi, anggaran dan tabungan | Tersedia |
| 14 | Dashboard, laporan, pengaturan dan administrasi | Tersedia |
| 15 | Tes alur pengguna, panduan demo dan deployment Vercel | Tersedia |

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

Gunakan connect() dari src/config/database.js dan initModels(db) dari src/models/index.js. Gunakan migration untuk perubahan skema. Jangan gunakan sync untuk membangun database. Akses data keuangan dibatasi menurut userId dari sesi. Constraint mencegah relasi silang, sedangkan otorisasi pembacaan masih memerlukan pemeriksaan di API.

Nominal disimpan sebagai NUMERIC(19,2). Pertahankan bentuk string atau gunakan Decimal.js dalam perhitungan. Saldo awal berasal dari wallets.balance. Trigger PostgreSQL menentukan tipe dari kategori dan menyesuaikan saldo ketika transaksi dibuat, diubah atau dihapus. Jangan memperbarui saldo kedua kalinya di service. Saldo negatif diperbolehkan. Anggaran memakai tanggal pertama bulan dan kategori pengeluaran. Tabungan tidak mengubah saldo.

### Minggu 2 — Dokumentasi perancangan

- [x] [ERD Mermaid](docs/diagrams/erd.mmd) memuat tujuh tabel aplikasi. Pemeriksaan lokal mencocokkan 54 kolom dan sembilan relasi dengan model Sequelize. Tabel metadata internal Sequelize tidak ditampilkan.
- [x] [Diagram Use Case](docs/diagrams/use-case.svg) menampilkan cakupan Phase 08 dan rencana aplikasi. [Sumber PlantUML](docs/diagrams/use-case.puml) tersedia untuk penyuntingan.

[![Diagram Use Case FinTrack untuk pengunjung, pengguna, dan admin](docs/diagrams/use-case.svg)](docs/diagrams/use-case.svg)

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

Pembatasan berlaku per IP selama 15 menit. Batasnya 10 registrasi, 10 login gagal, 60 refresh dan 60 logout. Konfigurasi produksi lintas instance dijelaskan pada Phase 10A.

## Phase 04 — Dompet pribadi

### Minggu 2 — Implementasi dan pengujian dompet

- [x] Lima endpoint dompet menggunakan sesi aktif dan pool Sequelize yang sama dengan autentikasi. Setiap operasi dibatasi oleh ID pengguna dari sesi, termasuk untuk admin.
- [x] npm test lulus 54/54 dalam tujuh suite, termasuk 26 tes dompet.
- [x] npm run test:supabase lulus untuk autentikasi dan dompet. Uji pengembangan memakai dua akun acak. Akun kedua sementara diberi peran admin untuk memastikan isolasi akun. Kedua akun dan data uji telah dibersihkan.

Gunakan header Authorization dengan nilai Bearer diikuti spasi dan access token. Kirim body sebagai JSON.

| Metode | Endpoint | Fungsi |
| --- | --- | --- |
| POST | /api/v1/wallets | Membuat dompet dengan nama, tipe dan saldo awal opsional |
| GET | /api/v1/wallets | Daftar dompet terbaru beserta saldo dan pagination |
| GET | /api/v1/wallets/:id | Detail berdasarkan UUID |
| PATCH | /api/v1/wallets/:id | Mengubah name atau type |
| DELETE | /api/v1/wallets/:id | Menghapus dompet tanpa transaksi |

Contoh body pembuatan dompet

```json
{ "name": "Dompet harian", "type": "cash", "balance": "150000.00" }
```

Nama 1–100 karakter harus unik per pemilik tanpa membedakan kapital. Tipe yang tersedia adalah cash, bank dan e_wallet. Saldo awal default 0.00 dan boleh negatif. Gunakan string desimal dengan maksimal 17 digit sebelum titik dan dua digit sesudahnya. Bilangan bulat aman JavaScript juga diterima. Perubahan saldo berikutnya mengikuti transaksi. Nominal dalam respons menggunakan string.

Contoh pencarian dengan GET /api/v1/wallets?search=harian&type=cash&page=1&limit=10. Pencarian nama tidak membedakan kapital dan memperlakukan % serta _ sebagai teks. Halaman awal 1 dengan 10 item, maksimal 100 per halaman. Hasil tersedia di data.items dan data.pagination memuat page, limit, total serta totalPages.

Respons 400 menunjukkan input tidak valid, 401 sesi tidak valid, 403 akun tidak aktif, 404 dompet tidak ada atau milik akun lain, dan 409 konflik nama atau penghapusan dompet yang masih memiliki transaksi. Pengujian Supabase memverifikasi bahwa saldo 12345.75 berubah menjadi 12300.25 setelah pengeluaran 45.50 dan kembali ke nilai awal setelah transaksi dihapus.

## Phase 05 — Kategori pribadi

### Minggu 2 — Implementasi dan pengujian kategori

- [x] Lima endpoint kategori dengan autentikasi Bearer, pencarian nama, filter tipe dan pagination. Pengguna dan admin hanya dapat mengakses kategori milik sendiri.
- [x] npm test lulus 80/80 dalam delapan suite, termasuk 26 tes baru untuk kategori.
- [x] npm run test:supabase lulus untuk autentikasi, dompet dan kategori. Pengujian memverifikasi pembatasan akses pengguna dan admin, nama unik per tipe, serta proteksi kategori terkait transaksi atau anggaran. Kedua akun sementara dan data uji telah dibersihkan.

| Metode | Endpoint | Fungsi |
| --- | --- | --- |
| POST | /api/v1/categories | Membuat kategori dengan name dan type |
| GET | /api/v1/categories | Menampilkan kategori terbaru terlebih dahulu |
| GET | /api/v1/categories/:id | Membaca detail berdasarkan UUID |
| PATCH | /api/v1/categories/:id | Mengubah name, type atau keduanya |
| DELETE | /api/v1/categories/:id | Menghapus kategori yang belum digunakan |

Contoh body JSON untuk membuat kategori

```json
{ "name": "Transportasi", "type": "expense" }
```

Gunakan income untuk pemasukan dan expense untuk pengeluaran. Nama sepanjang 1–100 karakter harus unik per pemilik dan tipe. Perbedaan kapital dan spasi di awal atau akhir nama diabaikan. Nama yang sama dapat digunakan pada dua tipe berbeda.

Contoh pencarian dengan GET /api/v1/categories?search=trans&type=expense&page=1&limit=10. Pencarian memperlakukan % dan _ sebagai teks biasa. Halaman awal 1 dengan 10 item, maksimal 100 per halaman. Respons berisi data.items dan data.pagination dengan page, limit, total dan totalPages.

Input tidak valid menghasilkan 400, sesi tidak valid 401, akun nonaktif 403, serta kategori yang tidak ditemukan atau milik akun lain 404. Nama ganda untuk tipe yang sama menghasilkan 409. Kategori yang digunakan transaksi atau anggaran tetap bisa diganti namanya. Perubahan tipe dan penghapusan kategori tersebut menghasilkan 409 untuk menjaga konsistensi riwayat.

## Minggu 2 — Phase 06, transaksi

- [x] CRUDS di /api/v1/transactions. Kirim walletId, categoryId, transactionDate (YYYY-MM-DD), amount positif dan description opsional. Gunakan string desimal untuk pecahan. Tipe mengikuti kategori. PATCH dapat memindahkan transaksi. Saldo diperbarui oleh trigger dalam operasi yang sama.
- [x] Filter inklusif from dan to, walletId, categoryId, type, pencarian deskripsi dengan search, page dan limit. Detail dan daftar menyertakan Wallet dan Category.
- [x] npm test lulus 103/103. Pengujian Supabase membuktikan isolasi pengguna dan admin, rollback saat saldo melampaui kapasitas dan pemindahan ke dompet lain. Tiga pemasukan bersamaan masing-masing 100.25 menghasilkan 300.75. Saldo kembali ke 0.00 setelah penghapusan.

## Minggu 2 — Phase 07, anggaran dan target tabungan

- [x] CRUDS /api/v1/budgets mendukung categoryId pengeluaran, period YYYY-MM atau YYYY-MM-01, amount, pencarian nama kategori, filter periode dan pagination. spent menghitung pengeluaran bulan itu. remaining dapat negatif. overBudget hanya memberi peringatan.
- [x] CRUDS /api/v1/saving-goals menggunakan name, targetAmount, deadline dan savedAmount opsional. PATCH savedAmount mengganti jumlah terkumpul tanpa memotong saldo. Kedua modul mengembalikan progressPercent sebagai string desimal.
- [x] npm test lulus 118/118. Di Supabase, pengeluaran 25.25 atas batas 20 menghasilkan 126.25% dan sisa -5.25. Pengeluaran bulan berikutnya tidak ikut dihitung. Pengujian juga memeriksa duplikasi, isolasi, pembaruan dan penghapusan.

## Minggu 2 — Phase 08, dashboard dan laporan

- [x] GET /api/v1/reports dan /api/v1/dashboard menerima month dan year, year saja atau pasangan from dan to inklusif (maksimal 366 hari). Periode bawaan adalah bulan berjalan di Jakarta. Pembanding menggunakan bulan atau tahun kalender sebelumnya, atau rentang sebelumnya dengan durasi sama.
- [x] summary dan previous memuat income, expense dan cashflow. categories memisahkan tipe dan kategori. monthly mencakup bulan kosong, daily memuat hari dengan transaksi. Dashboard menambahkan saldo terkini semua dompet, total tabungan terkini, lima transaksi terbaru dalam periode dan progres anggaran untuk seluruh bulan yang bersinggungan dengan periode.
- [x] npm test lulus 129/129. Di Supabase, pemasukan 100.50 dan pengeluaran 25.25 menghasilkan arus kas 75.25. Pengujian memeriksa tanggal inklusif, perbandingan bulanan, tahun penuh dan isolasi laporan.

### Minggu 2 — Phase 08, administrasi pengguna

- [x] GET /api/v1/admin/users mendukung search berdasarkan nama atau email, status active/inactive, page dan limit. GET /api/v1/admin/users/:id hanya menampilkan atribut akun. PATCH /api/v1/admin/users/:id/status menerima isActive berupa boolean. Admin tidak bisa menonaktifkan akun sendiri.
- [x] Akun dikunci sebelum rotasi sesi dan penonaktifan. Semua sesi dicabut saat akun dinonaktifkan. Aktivasi kembali memerlukan login baru.
- [x] npm test lulus 137/137. Integrasi Supabase memverifikasi RBAC, pencarian, filter status, batas data respons, penonaktifan, aktivasi dan penolakan sesi lama setelah aktivasi.

## Minggu 2 — Phase 09, dokumentasi API dan regresi

- [x] Jalankan npm run dev lalu buka [Swagger UI](http://localhost:3000/api-docs/) atau [OpenAPI JSON](http://localhost:3000/api-docs.json). Ganti port jika PORT berbeda. Untuk produksi tambahkan origin API sendiri ke CORS_ORIGINS jika Swagger dipakai untuk mencoba autentikasi.
- [x] npm test lulus 141/141. Parser OpenAPI memvalidasi 37 operasi. Supertest memeriksa dokumen JSON, halaman Swagger, aset, penolakan akses anonim dan header anti-cache.

### Minggu 2 — Postman dan Newman

- [x] [Impor koleksi Postman v2.1](postman/FinTrack.postman_collection.json). Buat environment lokal berisi email baru dan password uji 8–72 byte. Atur baseUrl jika berbeda dari http://localhost:3000/api/v1. Aktifkan cookie jar lalu jalankan semua folder secara berurutan dengan Collection Runner. Variabel token dan ID hanya dipakai selama run. Folder administrasi mengharapkan 403 untuk akun biasa. Koleksi menghapus data keuangan contoh dan logout. Akun yang didaftarkan secara manual tetap ada.
- [x] Generator node postman/generate.js membaca OpenAPI. Tes Jest 142/142 lulus. Newman 6.2.1 menjalankan 37 permintaan dan 74 pemeriksaan tanpa kegagalan menggunakan Express dan Supabase pengembangan. Skrip tests/newman.js juga menghapus akun sementara. Tidak ada kredensial dalam koleksi.

### Minggu 2 — Pengujian keamanan Phase 09

- [x] Tambahan 14 tes keamanan mencakup klaim dan masa berlaku JWT, sesi yang dicabut, CSRF, CORS, header Helmet, batas request serta penyembunyian detail kesalahan.
- [x] Jest dengan coverage lulus 156/156 dalam 15 suite. Cakupan baris 71,34% untuk eksekusi Jest, di luar skrip integrasi Supabase dan Newman.

### Minggu 2 — Penutupan Phase 09

- [x] [Laporan pengujian aktual](docs/pengujian-phase-09.md) mencakup cara reproduksi, data uji, hasil dan batas pengujian. Regresi akhir lulus untuk Jest, Supabase dan Newman. Tautan berkas dokumentasi sudah diperiksa.
- [ ] UCP 2. Hasil deployment Phase 10B tercatat di bawah.

## Minggu 2 — Phase 10A, persiapan Vercel

- [x] Validasi konfigurasi produksi saat aplikasi dimuat, HTTPS untuk origin yang diizinkan, cookie Secure, satu hop proxy khusus Vercel dan pemuatan CA publik dari DB_CA_CERT.
- [x] npm test lulus 164/164. Uji baca-saja dari komputer pengembangan ke Transaction Pooler Supabase berhasil dengan konfigurasi produksi simulasi, verifikasi TLS aktif dan batas dua koneksi per instance. Belum ada deployment.

### Minggu 2 — Build backend dan Swagger

- [x] Konfigurasi Express di root dan Node.js 24.x. npm run build menyalin lima aset publik Swagger dari dependency terkunci. HTML dan spesifikasi JSON tetap dilayani oleh Express.
- [x] npm test lulus 167/167. Builder @vercel/express 39.0.0 dijalankan di salinan sementara tanpa .env. Handler src/app.js dapat dimuat, pg dan bcrypt tersedia. Health, Swagger dan OpenAPI mengembalikan 200. Transaksi tanpa sesi mengembalikan 401.
- [x] Chrome headless menampilkan 37 operasi dari paket lokal dengan simulasi penyajian aset publik. Verifikasi URL Vercel menunggu Phase 10B.

### Minggu 2 — Pembatasan autentikasi lintas instance

- [x] Mode produksi menggunakan penghitung bersama melalui PostgreSQL. Alamat IP diubah menjadi kunci HMAC per operasi. Development tetap memakai penghitung proses.
- [x] npm test lulus 169/169. Skrip tests/supabase-limits.js menguji dua store pada transaksi yang sama, perbedaan endpoint, pengurangan, reset dan kedaluwarsa. Migration naik dan turun serta rollback berhasil. Skema internal dipastikan tidak ada sesudah tes.
- [x] Migration 20261223000500-auth-limits.js terdeteksi pada pemeriksaan Phase 10B.

### Minggu 2 — Verifikasi akhir Phase 10A

- [x] [Panduan Vercel dan Supabase](docs/deployment-vercel.md) memuat konfigurasi, pengecekan, langkah migrasi, demo dan pemulihan.
- [x] Build lokal dan regresi Supabase lulus. npm test lulus 170/170 dalam 18 suite. Chrome headless memuat 37 operasi dari paket akhir.
- Saat Phase 10A berakhir, satu migration masih tertunda.

### Phase 10B - Backend produksi (24 Desember 2026)

- [x] [Health](https://fintrack-pws.vercel.app/api/v1/health) dan [Swagger UI](https://fintrack-pws.vercel.app/api-docs/) aktif. [OpenAPI](https://fintrack-pws.vercel.app/api-docs.json) memuat 37 operasi.
- [x] Pemeriksaan Supabase melalui TLS lulus tanpa migration tertunda. Build dan 170 tes lokal lulus.
