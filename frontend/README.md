# FinTrack Web

[Buka aplikasi](https://fintrack-web-0069.vercel.app/) · [Swagger](https://fintrack-pws.vercel.app/api-docs/)

## Menjalankan di komputer sendiri

Gunakan Node.js 24. Siapkan database pengembangan dan .env backend mengikuti README di root. Jalankan npm ci dan npm run dev dari root untuk API pada port 3000. Pada terminal lain jalankan perintah berikut dari root.

```powershell
cd frontend
npm ci
npm run dev
```

Buka http://localhost:5173 dan pastikan origin ini diizinkan oleh backend pengembangan. Jalankan npm run build dari frontend untuk memeriksa build produksi.

## Alur demo

1. Buat akun dan tambahkan dompet Tunai dengan saldo awal 500000.
2. Tambahkan kategori pengeluaran Makan, lalu catat transaksi 25000 untuk hari ini.
3. Ubah nominal menjadi 30000. Pada Ringkasan, saldo menjadi Rp470.000.
4. Buat anggaran Makan sebesar 100000 untuk bulan ini. Periksa pemakaian 30%.
5. Tambahkan target tabungan dan isi jumlah terkumpul. Nilai ini dicatat terpisah dari saldo dompet.
6. Periksa Laporan, muat ulang halaman untuk memeriksa sesi, lalu keluar.

## Deployment

Proyek Vercel fintrack-web-0069 menggunakan root frontend, preset Vite, Node.js 24 dan branch main. Backend fintrack-pws memakai root repositori. Jangan mengecualikan frontend di .vercelignore root karena kedua proyek berbagi repositori. Push ke main memicu build keduanya.

Browser memanggil /api/v1 pada origin aplikasi. Vercel meneruskan permintaan ke backend melalui aturan di vercel.json. CORS_ORIGINS backend produksi mencakup https://fintrack-web-0069.vercel.app. Jika domain berubah, ubah allowlist dan deploy ulang backend. Jangan menambahkan wildcard untuk preview. JWT ada di memori. localStorage hanya menyimpan penanda sesi. Refresh memakai cookie HttpOnly dan Secure di produksi.

## Verifikasi 24 Desember 2026

- Newman menjalankan 37 permintaan dan 74 pemeriksaan di API produksi tanpa kegagalan. Tiga operasi admin diharapkan menghasilkan 403 dengan akun biasa. Hak admin aktif belum dicoba di produksi.
- Chrome headless pada domain produksi berhasil mendaftar, masuk, memulihkan sesi, membuat dompet, kategori, transaksi, anggaran dan tabungan, mengubah transaksi, membuka laporan dan memeriksa saldo. Penghapusan transaksi dan logout berhasil pada viewport 390 piksel. Akun sementara Newman dan Chrome sudah dibersihkan.
- Regresi backend lulus 170 tes dalam 18 suite. Build Vite lokal dan Vercel berhasil.
- Untuk menjalankan koleksi secara manual, impor kedua JSON di postman, pilih FinTrack Production dan isi email baru serta kata sandi khusus uji secara lokal. Gunakan hanya dengan izin pemilik database. Koleksi membuat akun, menghapus data contoh dan logout. Akunnya tetap ada setelah eksekusi manual.
