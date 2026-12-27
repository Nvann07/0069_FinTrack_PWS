import { useState, useRef } from "react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  UserRound,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { request } from "../../services/api";
import { useSession } from "../../app/Session";
export function AuthForm({ signup }) {
  const [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [show, reveal] = useState(false);
  const locked = useRef(false),
    navigate = useNavigate(),
    { enter, notify } = useSession();
  async function submit(e) {
    e.preventDefault();
    if (locked.current) return;
    const { name, email, password, confirmation } = Object.fromEntries(
      new FormData(e.currentTarget),
    );
    if (new TextEncoder().encode(password).length > 72)
      return warn("Kata sandi maksimal 72 byte.");
    if (signup && password !== confirmation)
      return warn("Konfirmasi kata sandi tidak cocok.");
    locked.current = true;
    wait(true);
    warn("");
    try {
      if (signup) {
        await request("auth/register", "POST", {
          name: name.trim(),
          email: email.trim(),
          password,
        });
        notify("Akun berhasil dibuat. Silakan masuk.");
        navigate("/login", { replace: true });
      } else {
        const session = await request("auth/login", "POST", {
          email: email.trim(),
          password,
        });
        enter(session.user);
        navigate("/dashboard", { replace: true });
      }
    } catch (err) {
      warn(
        err.status === 409
          ? "Email sudah terdaftar. Silakan masuk."
          : err.message,
      );
    } finally {
      locked.current = false;
      wait(false);
    }
  }
  return (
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
            placeholder={signup ? "Minimal 8 karakter" : "Masukkan kata sandi"}
            required
          />
          <button
            type="button"
            aria-label={show ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
            onClick={() => reveal(!show)}
          >
            {show ? <EyeOff /> : <Eye />}
          </button>
        </div>
      </label>
      {signup && (
        <label>
          Konfirmasi kata sandi
          <div className="input">
            <LockKeyhole />
            <input
              name="confirmation"
              type={show ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Ulangi kata sandi"
              required
              minLength={8}
              maxLength={72}
            />
          </div>
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="primary w-full" disabled={busy}>
        {busy ? "Memproses…" : signup ? "Buat akun" : "Masuk"} <ArrowRight />
      </button>
      <div className="switch">
        {signup ? "Sudah punya akun?" : "Belum punya akun?"}{" "}
        <button
          type="button"
          disabled={busy}
          onClick={() => navigate(signup ? "/login" : "/register")}
        >
          {signup ? "Masuk" : "Daftar sekarang"}
        </button>
      </div>
    </form>
  );
}
