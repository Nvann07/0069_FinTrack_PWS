# FinTrack Web

## FinTrack AI

Tekan ikon bintang di kanan bawah setelah masuk. Coba “Ringkasan bulan ini”, “Pengeluaran bulan lalu”, “Cek anggaran”, “Target tabungan” atau “Catat makan siang 15 ribu dari Tunai”. Pilih **Tinjau transaksi**, periksa kategori, dompet, tanggal dan nominal, lalu pilih **Simpan**. Menutup draf tidak mengubah saldo.

Setiap pesan dikirim ke Google Gemini. Hindari menulis data sensitif. Riwayat percakapan dan laporan akun tidak dikirim. Riwayat terakhir tersimpan di memori tab hingga halaman dimuat ulang atau akun keluar.

Simpan `GEMINI_API_KEY` di backend dan deploy ulang. Model bawaan `gemini-3.1-flash-lite` bisa diganti melalui `GEMINI_MODEL`. `GET /api/v1/chat` memeriksa keberadaan konfigurasi. `POST /api/v1/chat` menerima `message` sepanjang 1–500 karakter dengan token Bearer dan header `X-FinTrack-CSRF: 1`. Batasnya 60 permintaan per alamat IP per 15 menit. Respons berisi `reply` dan bila sesuai `draft`. Jika Gemini tidak dapat digunakan, API mengembalikan 503. Backend menghitung nominal dan hanya menyimpan transaksi melalui endpoint transaksi setelah konfirmasi.

[Buka aplikasi](https://fintrack-v7.vercel.app/) · [Swagger](https://fintrack-pws.vercel.app/api-docs/)

## Peta kode

Semua jalur berikut relatif terhadap **frontend/src/**. Mulai dari **main.jsx** dan **App.jsx**. Rute ada di **app/router.jsx**. Sesi dikelola di **app/Session.jsx**. Lihat [audit dan pengukuran](../docs/audit-frontend.md).

| Bagian yang ingin diubah | Lokasi |
| --- | --- |
| Menu, ikon, dan judul halaman | config/navigation.js |
| Sidebar dan menu ponsel | layout/Navigation.jsx |
| Logo | components/Logo.jsx |
| Login dan pendaftaran | pages/auth/ dan features/auth/AuthForm.jsx |
| Ringkasan, grafik, dan laporan | features/dashboard/Overview.jsx dan CashFlowChart.jsx |
| Satu baris transaksi | features/transactions/TransactionRow.jsx |
| Daftar data, aksi, dan pagination | features/records/RecordList.jsx |
| Form tambah dan edit | features/records/RecordEditor.jsx |
| Kolom formulir, label, dan jenis data | config/records.js |
| Permintaan HTTP dan pembaruan sesi | services/api.js |
| Format rupiah dan tanggal | utils/format.js |
| Gaya per bagian dan tampilan ponsel | styles/index.css dan berkas yang diimpor di dalamnya |

Dompet, kategori, transaksi, anggaran, dan tabungan memakai formulir bersama. Untuk mengubah label nominal, cari nama kolom di **config/records.js**. Untuk mengubah tampilan input, buka **features/records/RecordEditor.jsx**. Folder **dist/** dibuat otomatis setiap kali build.

## Menjalankan di komputer sendiri

Gunakan Node.js 24. Siapkan database pengembangan dan .env backend mengikuti README di root. Jalankan npm ci dan npm run dev dari root untuk API pada port 3000. Pada terminal lain jalankan perintah berikut dari root.

```powershell
cd frontend
npm ci
npm run dev
```

Buka http://localhost:5173 dan pastikan origin ini diizinkan oleh backend pengembangan. Jalankan npm run build dari frontend untuk memeriksa build produksi.

## Navigasi dan data

Gunakan pages/ untuk komposisi halaman, layout/ untuk kerangka, dan features/ untuk komponen. Filter berasal dari hooks/useFilters.js dan utils/filters.js. Cache serta invalidasi ada di services/queries.js.

## Alur demo

1. Buat akun, masuk secara terpisah, lalu tambahkan dompet Tunai dengan saldo awal 500000.
2. Tambahkan kategori pengeluaran Makan, lalu catat transaksi 25000 untuk hari ini.
3. Ubah nominal menjadi 30000. Pada Ringkasan, saldo menjadi Rp470.000.
4. Buat anggaran Makan sebesar 100000 untuk bulan ini. Periksa pemakaian 30%.
5. Tambahkan target tabungan dan isi jumlah terkumpul. Nilai ini dicatat terpisah dari saldo dompet.
6. Periksa Laporan, muat ulang halaman untuk memeriksa sesi, lalu keluar.

## Deployment

Proyek Vercel fintrack-web-0069 menggunakan root frontend, preset Vite, Node.js 24 dan branch main. Backend fintrack-pws memakai root repositori. Jangan mengecualikan frontend di .vercelignore root karena kedua proyek berbagi repositori. Push ke main memicu build keduanya.

Browser memanggil /api/v1 pada origin aplikasi. Vercel meneruskan permintaan ke backend melalui aturan di vercel.json. CORS_ORIGINS backend produksi mencakup https://fintrack-v7.vercel.app dan https://fintrack-web-0069.vercel.app. Jika domain berubah, ubah allowlist dan deploy ulang backend. Jangan menambahkan wildcard untuk preview. JWT ada di memori. localStorage hanya menyimpan penanda sesi. Refresh memakai cookie HttpOnly dan Secure di produksi.

## Verifikasi 24 Desember 2026

- Newman menjalankan 37 permintaan dan 74 pemeriksaan di API produksi tanpa kegagalan. Tiga operasi admin diharapkan menghasilkan 403 dengan akun biasa. Hak admin aktif belum dicoba di produksi.
- Chrome headless pada domain produksi berhasil mendaftar, masuk, memulihkan sesi, membuat dompet, kategori, transaksi, anggaran dan tabungan, mengubah transaksi, membuka laporan dan memeriksa saldo. Penghapusan transaksi dan logout berhasil pada viewport 390 piksel. Akun sementara Newman dan Chrome sudah dibersihkan.
- Regresi backend lulus 170 tes dalam 18 suite. Build Vite lokal dan Vercel berhasil.
- Untuk menjalankan koleksi secara manual, impor kedua JSON di postman, pilih FinTrack Production dan isi email baru serta kata sandi khusus uji secara lokal. Gunakan hanya dengan izin pemilik database. Koleksi membuat akun, menghapus data contoh dan logout. Akunnya tetap ada setelah eksekusi manual.

## Pengujian responsif

Jalankan `npm run build` lalu `npm run test:responsive` dari folder frontend dengan Google Chrome terpasang. Tes Playwright memakai data simulasi dalam browser untuk memeriksa login, menu, grafik, daftar transaksi, formulir dan laporan pada sepuluh ukuran layar. Uji ini tidak membuat akun atau transaksi nyata.
