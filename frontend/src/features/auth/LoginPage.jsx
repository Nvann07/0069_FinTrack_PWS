import { useState } from "react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  UserRound,
  ShieldCheck,
} from "lucide-react";
import { request } from "../../services/api.js";
import { Logo } from "../../components/Logo.jsx";

export function LoginPage({ enter, initial }) {
  const [signup, toggle] = useState(false),
    [show, reveal] = useState(false),
    [busy, wait] = useState(false),
    [error, warn] = useState(initial);
  async function submit(e) {
    e.preventDefault();
    wait(true);
    warn("");
    const { name, email, password } = Object.fromEntries(
      new FormData(e.target),
    );
    try {
      if (signup) {
        await request("auth/register", "POST", { name, email, password });
        toggle(false);
      }
      enter((await request("auth/login", "POST", { email, password })).user);
    } catch (err) {
      warn(err.message);
    } finally {
      wait(false);
    }
  }
  return (
    <main className="login">
      <section className="art">
        <Logo />
        <div className="intro">
          <small>KEUANGAN PRIBADI</small>
          <h1>
            Kenali arus uangmu.
            <br />
            <span>Rencanakan esok.</span>
          </h1>
        </div>
        <svg
          viewBox="0 0 800 540"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {Array.from({ length: 86 }, (_, i) => (
            <path
              key={i}
              d={
                "M-20 " +
                (155 + i * 3) +
                " C220 " +
                (20 + i * 6) +
                " 260 " +
                (550 - i * 4) +
                " 480 " +
                (212 + i * 2) +
                " S680 " +
                (-80 + i * 6) +
                " 840 " +
                (90 + i * 3)
              }
              stroke="white"
              opacity={0.85 - i * 0.008}
              fill="none"
              strokeWidth=".9"
            />
          ))}
        </svg>
        <footer>FinTrack &nbsp; / &nbsp; {new Date().getFullYear()}</footer>
      </section>
      <section className="access">
        <Logo />
        <form onSubmit={submit}>
          <h2>{signup ? "Buat akun" : "Selamat datang"}</h2>
          <p>
            {signup
              ? "Mulai kelola keuanganmu di FinTrack."
              : "Masuk untuk melihat keuanganmu."}
          </p>
          {signup && (
            <label>
              Nama lengkap
              <div className="input">
                <UserRound />
                <input
                  name="name"
                  placeholder="Nama kamu"
                  autoComplete="name"
                  required
                  minLength="2"
                  maxLength="100"
                />
              </div>
            </label>
          )}
          <label>
            Email
            <div className="input">
              <Mail />
              <input
                name="email"
                type="email"
                placeholder="nama@email.com"
                autoComplete="email"
                required
              />
            </div>
          </label>
          <label>
            Kata sandi
            <div className="input">
              <LockKeyhole />
              <input
                name="password"
                type={show ? "text" : "password"}
                autoComplete={signup ? "new-password" : "current-password"}
                minLength="8"
                maxLength="72"
                placeholder={
                  signup ? "Minimal 8 karakter" : "Masukkan kata sandi"
                }
                required
              />
              <button
                type="button"
                aria-label={
                  show ? "Sembunyikan kata sandi" : "Lihat kata sandi"
                }
                onClick={() => reveal(!show)}
              >
                {show ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="primary w-full" disabled={busy}>
            {busy ? "Memproses…" : signup ? "Buat akun" : "Masuk"}{" "}
            <ArrowRight />
          </button>
          <div className="switch">
            {signup ? "Sudah punya akun?" : "Belum punya akun?"}{" "}
            <button
              type="button"
              onClick={() => {
                toggle(!signup);
                warn("");
                reveal(false);
              }}
            >
              {signup ? "Masuk" : "Daftar sekarang"}
            </button>
          </div>
        </form>
        <footer>
          <ShieldCheck /> Sesi dilindungi dengan cookie HttpOnly
        </footer>
      </section>
    </main>
  );
}
