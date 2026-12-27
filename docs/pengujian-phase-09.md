# Hasil pengujian FinTrack sampai Phase 09

Regresi pada 23 Desember 2026 dijalankan di Windows dengan Node.js 24.18.0, Express 5, Sequelize 6, Supabase pengembangan dan Newman 6.2.1. Revisi kode yang diuji adalah `416f24e`. Database utama diakses melalui koneksi TLS. Pengujian Phase 06–09 tidak menjalankan PostgreSQL lokal.

## Hasil eksekusi akhir

| Pemeriksaan | Hasil |
| --- | --- |
| Jest dan Supertest | 156 dari 156 tes lulus, 15 suite |
| Integrasi Express dan Supabase | Seluruh skenario selesai dengan exit code 0 |
| Validasi OpenAPI 3.0.3 | 37 operasi unik dan cocok dengan koleksi |
| Newman melalui HTTP loopback dan Supabase | 37 permintaan, 74 pemeriksaan, 0 kegagalan |
| Pembersihan | Kedua akun integrasi dan akun Newman dibersihkan |
| Git | Pemeriksaan whitespace lulus. File .env dan CA lokal diabaikan Git |

### Cakupan Jest

| Metrik | Cakupan | Dieksekusi |
| --- | ---: | ---: |
| Pernyataan | 68,84% | 643/934 |
| Cabang | 65,25% | 216/331 |
| Fungsi | 51,06% | 96/188 |
| Baris | 71,34% | 595/834 |

Cakupan hanya menghitung file yang diinstrumentasi Jest. Integrasi Supabase dan Newman berjalan di proses terpisah. Angka pemeriksaan dari ketiga alat tidak dijumlahkan karena skenarionya saling tumpang tindih.

## Bukti perilaku

| Modul | Skenario yang lulus |
| --- | --- |
| Transaksi | Perubahan penghasilan 100.25 menjadi pengeluaran 15.75 di dompet lain mengembalikan saldo dompet asal. Tiga penambahan 100.25 serentak menghasilkan 300.75 dan penghapusan mengembalikan saldo ke 0.00. |
| Rollback | Perubahan yang akan melampaui kapasitas NUMERIC(19,2) menghasilkan 409. Saldo tetap 12446.00 dan nilai transaksi tetap 100.25. |
| Anggaran | Pengeluaran 25.25 dengan batas 20 menghasilkan 126.25%, sisa -5.25 dan peringatan. Transaksi 1 Maret tidak masuk ke anggaran Februari. |
| Target tabungan | Dana 50.50 dari target 100 menghasilkan sisa 49.50 tanpa mengubah saldo dompet. |
| Dashboard | Saldo seluruh dompet 12496.25 dan tabungan 50.50. Arus kas Februari 75.25 dari pemasukan 100.50 dikurangi pengeluaran 25.25. |
| Laporan | Perbandingan Januari dan Februari, dua kategori, rekap 12 bulan termasuk bulan kosong, rentang satu hari dan isolasi pengguna. |
| Admin | Akses biasa ditolak dengan 403. Admin dapat memfilter, membaca atribut akun, menonaktifkan dan mengaktifkan akun pengujian. Token lama tetap ditolak setelah aktivasi. |
| Otorisasi | Referensi silang ditolak. Akses data milik pengguna lain menghasilkan 404 termasuk saat peminta adalah admin. |
| Sesi | Dua refresh serentak menghasilkan 200 dan 401. Logout membatalkan sesi. Token kedaluwarsa, klaim salah, kunci berbeda dan sesi yang dicabut ditolak. |
| HTTP | Pengujian mencakup CORS, CSRF, pembatasan login, Helmet, body di atas 100 KiB, respons kesalahan dan pembatasan cache. |

## Cara menjalankan ulang

Gunakan proyek Supabase khusus pengembangan dengan migration aktif, NODE_ENV=development, DATABASE_URL, JWT_SECRET dan CA yang sesuai. Skrip integrasi membuat data sementara dan menghapus data milik akun uji di blok finally. Jangan mengarahkannya ke produksi.

```powershell
cd server
npm ci
npm run test:coverage -- --coverageReporters=text-summary --coverageReporters=json-summary
npm run test:supabase
```

Untuk menjalankan koleksi lewat HTTP dengan pembersihan akun otomatis, pasang Newman di folder sementara di luar repository. Variabel NODE_PATH hanya diperlukan untuk proses pengujian ini.

```powershell
$tools = Join-Path ([IO.Path]::GetTempPath()) ('fintrack-newman-' + [Guid]::NewGuid().ToString('N'))
npm install --prefix $tools --ignore-scripts --no-save newman@6.2.1
$env:NODE_PATH = Join-Path $tools 'node_modules'
node tests/newman.js
```

Koleksi dapat diimpor langsung dari [Postman Collection](../postman/FinTrack.postman_collection.json). Saat dijalankan manual, isi email baru dan password di environment lokal Postman. Jalankan semua folder berurutan. Akun hasil registrasi manual tetap ada karena API tidak menyediakan penghapusan akun. Folder admin sengaja menguji 403 sebagai pengguna biasa. Jalur admin yang berhasil diuji oleh skrip Supabase.

## Batas pengujian

Newman mengeluarkan peringatan DEP0176 tentang fs.F_OK di Node 24. Proses tetap selesai tanpa kegagalan. Newman dipasang sementara di luar dependency aplikasi. Swagger diverifikasi melalui parser, HTML dan aset HTTP. Belum dilakukan pemeriksaan visual browser, pengujian frontend, uji beban produksi, audit keamanan independen atau verifikasi deployment. Rate limiter masih berlaku per proses Express. Pengaturan proxy dan penyimpanan lintas instance perlu diperiksa pada Phase 10.
