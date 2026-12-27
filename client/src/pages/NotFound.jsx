import { Link } from "react-router-dom";
export function NotFound() {
  return (
    <main className="missing">
      <article>
        <small>FINTRACK / 404</small>
        <h2>Halaman tidak ditemukan</h2>
        <p>Periksa alamat atau kembali ke halaman utama.</p>
        <Link className="link" to="/">
          Kembali ke FinTrack →
        </Link>
      </article>
    </main>
  );
}
