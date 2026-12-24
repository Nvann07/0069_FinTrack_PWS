import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { useSession } from "../app/Session";
import { Navigation } from "./Navigation";
import { routeFor, pages } from "../config/navigation";
export function DashboardLayout() {
  const { user, logout } = useSession(),
    [open, toggle] = useState(false);
  const navigate = useNavigate(),
    { pathname } = useLocation();
  const path = Object.keys(pages).find(
    (k) => routeFor(k) === pathname.replace(/\/$/, ""),
  );
  useEffect(() => {
    toggle(false);
    window.scrollTo(0, 0);
    document.title =
      (pages[path]?.[0] || "Halaman tidak ditemukan") + " · FinTrack";
  }, [pathname, path]);
  return (
    <div className="shell">
      <Navigation
        open={open}
        toggle={toggle}
        path={path}
        user={user}
        go={(k) => {
          toggle(false);
          navigate(routeFor(k));
        }}
        logout={logout}
      />
      <main className="workspace">
        <Outlet />
      </main>
    </div>
  );
}
