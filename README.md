# FinTrack

## 🗓️ Progres Mingguan

### 🗓️ Minggu 1 – Hari Pertama [22/12/2026]

- **Inisialisasi proyek** — Menyiapkan REST API FinTrack dengan Node.js dan Express, memasang dependensi, serta menyusun struktur folder berdasarkan arsitektur berlapis.
- **Pengujian awal** — Membuat endpoint `/api/v1/health` untuk memeriksa status server dan menguji respons 404 untuk alamat yang tidak tersedia.

### 🗓️ Minggu 1 – Hari Kedua [23/12/2026]

- **Basis data dan perancangan** — Menghubungkan Sequelize ke PostgreSQL di Supabase, menyusun relasi tabel, serta memperbarui ERD dan diagram use case.
- **Autentikasi dan hak akses** — Menerapkan registrasi, login, pembaruan sesi, pengelolaan profil, dan pembatasan akses untuk pengguna serta admin.
- **Fitur keuangan** — Mengembangkan pengelolaan dompet, kategori, transaksi, anggaran bulanan, dan target tabungan. Menambahkan ringkasan arus kas dan laporan per periode.
- **Dokumentasi dan pengujian API** — Mendokumentasikan 37 operasi melalui Swagger dan OpenAPI, menguji alur API dengan Jest dan Newman, serta menyiapkan konfigurasi Vercel.

### 🗓️ Minggu 1 – Hari Ketiga [24/12/2026]

- **Integrasi dan deployment** — Menghubungkan frontend React dengan REST API, memperbaiki pemuatan Swagger, dan menerbitkan aplikasi di Vercel.
- **Navigasi dan tampilan** — Menambahkan navigasi antarhalaman, filter melalui URL, dan cache terpisah per akun. Menguji tampilan responsif pada 10 ukuran layar.

### 🗓️ Minggu 2 – Hari Pertama [28/12/2026]

- **FinTrack AI** — Mengintegrasikan Google Gemini untuk menjawab pertanyaan keuangan, menyiapkan draf transaksi, dan menampilkan tabel simulasi waktu menabung berdasarkan target dan penghasilan.
- **Dashboard dan beranda API** — Memperbarui tampilan dashboard serta membuat beranda backend yang menampilkan status server, versi API, dan akses ke Swagger serta Health Check.
- **Dokumentasi** — Menambahkan pratinjau diagram use case dalam format SVG agar dapat dibuka langsung di GitHub.
- **Struktur proyek** — Memisahkan API Express di [server/](server/) dan aplikasi React di [client/](client/). Dokumentasi dan koleksi pengujian tetap ada di [docs/](docs/) dan [postman/](postman/).

## 🔗 Tautan Proyek

| Sumber | Tautan |
| --- | --- |
| Frontend Vercel | [Buka aplikasi FinTrack](https://fintrack-v7.vercel.app/) |
| Backend Vercel | [Buka beranda FinTrack API](https://fintrack-pws.vercel.app/) |
| Use Case Diagram | [Lihat diagram use case](docs/diagrams/use-case.svg) |
| Entity Relationship Diagram (ERD) | [Lihat ERD](docs/diagrams/erd.mmd) |
