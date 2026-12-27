import { loaders } from "../app/loaders";
import { useQueryClient } from "@tanstack/react-query";
import { resource } from "../services/queries";
import {
  Menu,
  X,
  Moon,
  Sun,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { pages } from "../config/navigation.js";
import { Logo } from "../components/Logo.jsx";
import { ProfileButton } from "../components/ProfileButton";

export function Navigation({
  open,
  toggle,
  path,
  user,
  go,
  compact,
  resize,
  dark,
  switchTheme,
}) {
  const client = useQueryClient();
  function preload(key) {
    loaders[key]();
    client.prefetchQuery(resource(user, key));
  }
  return (
    <>
      <header>
        <Logo />
        <ProfileButton onClick={() => toggle(false)} />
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
        <div className="brand-row">
          <Logo />
          <button
            className="resize-nav"
            onClick={resize}
            aria-label={compact ? "Perluas sidebar" : "Ciutkan sidebar"}
            aria-expanded={!compact}
          >
            {compact ? <PanelLeftOpen /> : <PanelLeftClose />}
          </button>
        </div>
        <nav aria-label="Navigasi utama">
          {Object.entries(pages)
            .filter(
              ([k]) =>
                k !== "auth/me" &&
                (k !== "admin/users" || user.role === "admin"),
            )
            .map(([k, [title, Icon]]) => (
              <button
                key={k}
                title={title}
                aria-label={title}
                aria-current={path === k ? "page" : undefined}
                onMouseEnter={() => preload(k)}
                onFocus={() => preload(k)}
                className={path === k ? "selected" : ""}
                onClick={() => go(k)}
              >
                <Icon />
                <span>{title}</span>
              </button>
            ))}
        </nav>
        <div className="account">
          <button
            onClick={switchTheme}
            aria-label="Mode gelap"
            aria-pressed={dark}
            title="Mode gelap"
          >
            {dark ? <Sun /> : <Moon />}
            <span>Mode gelap</span>
            <i className="theme-switch" aria-hidden="true" />
          </button>
        </div>
      </aside>
    </>
  );
}
