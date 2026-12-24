import { LogOut, Menu, X } from "lucide-react";
import { pages } from "../config/navigation.js";
import { Logo } from "../components/Logo.jsx";

export function Navigation({ open, toggle, path, user, go, logout }) {
  return (
    <>
      <header>
        <Logo />
        <button
          aria-label="Menu"
          aria-expanded={open}
          aria-controls="navigation-panel"
          onClick={() => toggle(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </header>
      <aside id="navigation-panel" className={open ? "open" : ""}>
        <Logo />
        <nav>
          {Object.entries(pages)
            .filter(([k]) => k !== "admin/users" || user.role === "admin")
            .map(([k, [title, Icon]]) => (
              <button
                key={k}
                className={path === k ? "selected" : ""}
                onClick={() => go(k)}
              >
                <Icon />
                {title}
              </button>
            ))}
        </nav>
        <div className="account">
          <b>{user.name}</b>
          <p>{user.email}</p>
          <button onClick={logout}>
            <LogOut />
            Keluar
          </button>
        </div>
      </aside>
    </>
  );
}
