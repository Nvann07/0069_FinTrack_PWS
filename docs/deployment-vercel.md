# FinTrack — panduan backend Vercel dan Supabase

Backend produksi tersedia di [FinTrack](https://fintrack-pws.vercel.app/api-docs/). Hasil Phase 10A di bawah mencatat keadaan sebelum deployment.

## Konfigurasi proyek

| Pengaturan | Nilai |
| --- | --- |
| Repository | 0069_FinTrack_PWS |
| Root Directory | Root repository (.) |
| Framework Preset | Express |
| Node.js | 24.x |
| Instalasi | npm ci |
| Build Command | npm run build, ditetapkan di vercel.json |
| Output Directory | Biarkan bawaan Express |
| Entry point | src/app.js, ekspor CommonJS |
| Server pengembangan | npm run dev melalui src/server.js |

[Vercel mengenali aplikasi Express](https://vercel.com/docs/frameworks/backend/express) dari src/app.js. Build menyiapkan lima aset Swagger di public/swagger-assets untuk CDN. Jangan menjadikan public sebagai Output Directory karena fungsi Express juga diperlukan. Jangan mengarahkan semua permintaan ke index.html. Saat frontend tersedia, buat proyek terpisah dengan root frontend/.

## Environment produksi

Isi nilai berikut melalui pengaturan environment proyek backend ketika Phase 10B disetujui. Gunakan cakupan Production. Pisahkan database, secret dan origin Preview jika digunakan. Aktifkan [system environment variables Vercel](https://vercel.com/docs/environment-variables/system-environment-variables) agar URL tepercaya aplikasi terdeteksi.

| Nama | Pengisian |
| --- | --- |
| NODE_ENV | production |
| DATABASE_URL | Salin URI Transaction Pooler Supabase port 6543. Encode karakter khusus password dalam URI. Gunakan nilai sensitif. |
| DB_CA_CERT | Salin seluruh isi PEM CA publik resmi Supabase, termasuk baris BEGIN CERTIFICATE dan END CERTIFICATE. Baris asli atau literal \n diterima. |
| JWT_SECRET | Secret acak khusus produksi, minimal 32 byte. Simpan sebagai nilai sensitif. |
| COOKIE_SAME_SITE | lax untuk Swagger dan akses satu situs. Evaluasi none saat frontend lintas situs digunakan melalui HTTPS dan uji kebijakan cookie browser. |
| CORS_ORIGINS | Opsional jika URL Vercel otomatis tersedia. Untuk origin tambahan, isi URL HTTPS lengkap dipisahkan koma, tanpa path, slash akhir atau wildcard. Kosongkan dengan menghapus variabel. |
| DB_POOL_MAX | Opsional, bawaan dua koneksi per instance. Sesuaikan dengan kuota koneksi proyek. |
| APP_NAME dan APP_VERSION | Opsional, bawaan FinTrack API dan 1.0.0 |

Buat secret baru dengan perintah pada .env.example. Jangan unggah .env, kredensial database, JWT_SECRET atau key privat ke Git dan jangan gunakan prefiks VITE_ untuk rahasia. Jangan mengatur PORT, VERCEL, VERCEL_URL, atau VERCEL_PROJECT_PRODUCTION_URL secara manual pada platform.

Gunakan [CA dan verifikasi TLS Supabase](https://supabase.com/docs/guides/platform/ssl-enforcement). Berkas .env.supabase.crt hanya untuk komputer pengembangan. Di produksi, kode memakai DB_CA_CERT atau trust store Node. Koneksi ke proyek yang diuji membutuhkan CA Supabase. Verifikasi sertifikat tetap aktif.

## Pemeriksaan Phase 10A

Jalankan dari root setelah npm ci dan konfigurasi .env pengembangan.

```powershell
npm run build
npm test
npm run check:vercel
```

Pemeriksaan terakhir membuat simulasi environment produksi di memori, memverifikasi konfigurasi dan membaca metadata database. Jika VERCEL_URL belum ada, pemeriksaan memakai origin contoh. Kode 0 berarti tabel pembatasan dan migration ditemukan. Kode 1 menandakan konfigurasi atau koneksi bermasalah. Kode 2 menandakan prasyarat database belum lengkap. Pemeriksaan ini tidak menautkan proyek dan tidak memverifikasi URL publik.

## Prosedur deployment Phase 10B

1. Pastikan proyek Supabase tujuan benar. Periksa backup dan migration yang sudah diterapkan. Gunakan [Session Pooler port 5432 untuk migration dan Transaction Pooler port 6543 untuk runtime](https://supabase.com/docs/guides/database/connecting-to-postgres). Siapkan URI Session Pooler dalam DATABASE_URL untuk proses CLI melalui konfigurasi rahasia lokal. Jangan memasukkan password di riwayat terminal.
2. Jalankan npm run db:status. Untuk proyek FinTrack yang sudah diuji, tiga migration pertama sudah aktif dan hanya 20261223000500-auth-limits.js yang tertunda. Periksa perbedaan sebelum menerapkan perubahan.
3. Jalankan npm run db:migrate lalu npm run db:status. Jangan jalankan seeder, sync atau rollback massal di produksi. Migration baru membuat fintrack_internal.auth_limits dengan RLS aktif. Gunakan role backend dengan hak akses yang sesuai dan jangan mengekspos skema internal melalui Data API. Tidak ada migration otomatis saat instalasi atau build.
4. Kembalikan DATABASE_URL runtime ke port 6543. Pastikan npm run check:vercel mengembalikan 0. Periksa asal akses dan environment Vercel secara terpisah.
5. Push hanya setelah izin GitHub. Periksa integrasi yang sudah terhubung karena push dapat memicu deployment otomatis. Setelah izin deployment, impor repository dan gunakan konfigurasi proyek di atas. Periksa environment sebelum memilih Deploy.
6. Verifikasi HTTPS, status API, Swagger dan seluruh operasi melalui URL publik. Simpan URL hasil deployment dan catat hasil aktual di README. Jangan menggunakan akun pribadi untuk pengujian perubahan status atau penghapusan data.

## Verifikasi dan pemulihan

| Pemeriksaan | Harapan |
| --- | --- |
| GET /api/v1/health | 200 dan environment production. Ini hanya pemeriksaan proses. |
| GET /api-docs/ dan /api-docs.json | UI memuat 37 operasi, spesifikasi JSON dapat diakses. |
| GET /api/v1/transactions tanpa token | 401 dan Cache-Control no-store. |
| Registrasi, login dan refresh | Header X-FinTrack-CSRF bernilai 1 untuk POST autentikasi. Cookie HttpOnly dan Secure terkirim. Setelah rotasi, gunakan JWT baru. |
| Akun biasa mengakses /api/v1/admin/users | 403. Uji hak admin terpisah dengan akun uji yang sah. |
| Origin tidak terdaftar | Tidak memperoleh izin CORS. POST autentikasi dengan origin asing ditolak. |

Jika Swagger kosong, periksa hasil build dan HTTP 200 untuk berkas di /swagger-assets/. Jika login gagal karena tabel belum ada, periksa migration sebelum mengulang permintaan. Bila terjadi galat TLS, periksa port, hostname, CA dan encoding password. Hindari mematikan verifikasi TLS. Jika rilis bermasalah, kembalikan versi aplikasi terdahulu yang kompatibel dan evaluasi pemulihan data secara terpisah.

Vercel menjadi satu-satunya hop proxy tepercaya dalam konfigurasi ini. [Dokumentasi header Vercel](https://vercel.com/docs/headers/request-headers) menjelaskan perilaku X-Forwarded-For. Jika topologi berubah atau ditambah proxy lain, uji lagi pemisahan IP. Penghitung menggunakan HMAC per endpoint dan periode 15 menit. Pergantian JWT_SECRET turut mengganti kunci penghitung dan membatalkan validitas JWT lama.

## Hasil aktual Phase 10A

- npm run build menyalin lima aset. npm test lulus 170/170 pada 18 suite. Regresi npm run test:supabase lulus dan kedua akun sementara telah dibersihkan.
- Builder @vercel/express 39.0.0 berjalan lokal di salinan tanpa .env. Paket Node.js 24 memuat src/app.js, pg dan bcrypt. Health dan dokumentasi mengembalikan 200, transaksi anonim 401. Chrome headless merender 37 operasi melalui HTTP lokal dengan simulasi penyajian aset CDN.
- Uji dua store PostgreSQL dilakukan dalam satu transaksi yang dibatalkan. Skema internal tidak tersisa. npm run check:vercel berhasil melakukan koneksi TLS dan mengembalikan kode 2 karena satu migration belum diterapkan.
- Belum ada verifikasi domain publik, CDN Vercel aktual, konkurensi lintas instance produksi, atau cookie lintas situs frontend. Tahap 10B belum dijalankan.

## Hasil Phase 10B pada 24 Desember 2026

Proyek fintrack-pws memakai Node.js 24.x. Pemeriksaan Supabase lulus dengan kode 0. Tidak ada migration yang perlu dijalankan.

Pola /docs/ dalam .vercelignore hanya mengecualikan dokumentasi di root agar src/docs tetap tersedia. Jika permintaan aset diteruskan ke Express, rute di src/docs/swagger.js melayani lima berkas yang sama dengan build dari src/docs/assets.js.

Health produksi, halaman Swagger, lima aset, skrip inisialisasi, dan JSON dengan 37 operasi mengembalikan HTTP 200. Transaksi anonim menghasilkan 401 dengan no-store. Login dari origin asing menghasilkan 403 dan formulir kosong dari origin produksi menghasilkan 400. Login akun nyata, rotasi cookie dan hak admin belum diuji pada domain publik.
