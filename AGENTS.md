# Pedoman FinTrack

- Gunakan bahasa Indonesia untuk komunikasi, dokumentasi, progres mingguan dan deskripsi Conventional Commits.
- Pertahankan Express di root, PostgreSQL, Sequelize, arsitektur berlapis dan pengujian Jest/Supertest. Prioritaskan backend Final Project dan UCP 2. Jangan mengulang fitur yang sudah selesai.
- Isolasi data per pengguna, termasuk dari admin. Admin mengelola akun saja milik orang lain. Registrasi publik selalu user. Tipe transaksi mengikuti kategori. Jaga saldo secara atomik, gunakan nominal presisi, izinkan anggaran terlampaui dan pisahkan tabungan dari saldo.
- Jelaskan dan minta persetujuan sebelum mengubah kontrak autentikasi. Utamakan access token dalam memori, cookie HttpOnly untuk refresh dengan Secure, SameSite, CORS dan CSRF sesuai deployment serta satu refresh bersamaan.
- Kembangkan frontend bertahap di frontend/ setelah API terkait stabil. Gunakan React, JSX, Vite, Tailwind CSS, React Router, Axios, TanStack Query, React Hook Form, Zod, Recharts, Lucide React, Sonner, Vitest dan React Testing Library. Periksa kompatibilitas sebelum instalasi. Gunakan API aktual, tema monokrom responsif, terang bawaan dan preferensi gelap tersimpan.
- Perbarui README dengan hasil aktual. Dokumentasi perancangan cukup ERD dan Use Case Diagram. Pertahankan rencana OpenAPI, Postman, panduan deployment dan hasil pengujian. Ikuti aturan akademik tentang bantuan AI dan pengungkapannya.
- Repository individu. Gunakan identitas Git lokal tanpa mengubahnya. Jangan tambahkan kolaborator bot, metadata tidak akurat, commit kosong, manipulasi tanggal atau riwayat, dan force push.
- Untuk tahap yang disetujui, jalankan tes relevan, periksa status, diff dan staging selektif bebas rahasia. Commit lokal otomatis per perubahan nyata. Target minimal 25 dan sasaran 40+ tanpa memecah pekerjaan secara artifisial. Verifikasi author dan committer lalu laporkan hash, pesan, file, tes dan jumlah commit.
- Minta persetujuan sebelum push, deployment, membuat resource berbayar atau memulai tahap di luar cakupan yang disetujui. Jangan gunakan database pengguna untuk tes destruktif.
