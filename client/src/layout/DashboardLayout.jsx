import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { useSession } from "../app/Session";
import { Navigation } from "./Navigation";
import { Assistant } from "../components/Assistant";
import { useSmoothScroll } from "../hooks/useSmoothScroll";
import { routeFor, pages } from "../config/navigation";
export function DashboardLayout() {
  const { user } = useSession(),
    [open, toggle] = useState(false);
  const [compact, setCompact] = useState(
    () => localStorage.getItem("ft-compact") === "1",
  );
  const [dark, setDark] = useState(
    () => localStorage.getItem("ft-theme") === "dark",
  );
  useEffect(() => {
    localStorage.setItem("ft-compact", compact ? "1" : "0");
    localStorage.setItem("ft-theme", dark ? "dark" : "light");
  }, [compact, dark]);
  const navigate = useNavigate(),
    { pathname } = useLocation();
  const path = Object.keys(pages).find(
    (k) => routeFor(k) === pathname.replace(/\/$/, ""),
  );
  useSmoothScroll(pathname);
  useEffect(() => {
    toggle(false);
    document.title =
      (pages[path]?.[0] || "Halaman tidak ditemukan") + " · FinTrack";
  }, [pathname, path]);
  return (
    <div
      className="shell"
      data-compact={compact}
      data-theme={dark ? "dark" : "light"}
    >
      <Navigation
        open={open}
        toggle={toggle}
        path={path}
        user={user}
        go={(k) => {
          toggle(false);
          navigate(routeFor(k));
        }}
        compact={compact}
        resize={() => setCompact(!compact)}
        dark={dark}
        switchTheme={() => setDark(!dark)}
      />
      <main className="workspace">
        <Outlet />
      </main>
      <Assistant key={user.id} />
    </div>
  );
}
