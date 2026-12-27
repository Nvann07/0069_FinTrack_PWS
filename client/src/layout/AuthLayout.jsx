import { Logo } from "../components/Logo";
import { ShieldCheck } from "lucide-react";
import { Outlet } from "react-router-dom";
export function AuthLayout() {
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
        <Outlet />
        <footer>
          <ShieldCheck /> Sesi dilindungi dengan cookie HttpOnly
        </footer>
      </section>
    </main>
  );
}
