import { useState, useEffect } from "react";
import { refresh, request } from "./services/api.js";
import { LoginPage } from "./features/auth/LoginPage.jsx";
import { Workspace } from "./pages/Workspace.jsx";
import { Navigation } from "./layout/Navigation.jsx";

export function App() {
  const [user, setUser] = useState(),
    [path, setPath] = useState("dashboard"),
    [open, toggle] = useState(false),
    [error, setError] = useState("");
  function go(k) {
    setPath(k);
    toggle(false);
    window.scrollTo(0, 0);
  }
  function exit() {
    setUser(null);
    go("dashboard");
  }
  useEffect(() => {
    window.addEventListener("expired", exit);
    if (localStorage.getItem("ft-session"))
      refresh()
        .then(setUser)
        .catch((e) => {
          if (e.status !== 401) setError(e.message);
          exit();
        });
    else exit();
    return () => window.removeEventListener("expired", exit);
  }, []);
  async function logout() {
    try {
      await request("auth/logout", "POST");
      localStorage.removeItem("ft-session");
      exit();
    } catch (e) {
      alert(e.message);
    }
  }
  if (user === undefined) return <p className="p-10">Memuat FinTrack…</p>;
  if (!user)
    return (
      <LoginPage
        initial={error}
        enter={(u) => {
          localStorage.setItem("ft-session", "1");
          setError("");
          setUser(u);
        }}
      />
    );
  return (
    <div className="shell">
      <Navigation
        open={open}
        toggle={toggle}
        path={path}
        user={user}
        go={go}
        logout={logout}
      />
      <main className="workspace">
        <Workspace key={path} path={path} go={go} setUser={setUser} user={user} />
      </main>
    </div>
  );
}
