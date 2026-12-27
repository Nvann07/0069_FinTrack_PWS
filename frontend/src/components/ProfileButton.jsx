import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, UserRound, LogOut } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { NavLink } from "react-router-dom";
import { loaders } from "../app/loaders";
import { useSession } from "../app/Session";
import { routeFor } from "../config/navigation";
import { resource } from "../services/queries";

export function ProfileButton({ onClick }) {
  const { user, logout } = useSession();
  const [open, setOpen] = useState(false);
  const id = useId();
  const trigger = useRef(null);
  useEffect(() => {
    if (!open) return;
    const closeOutside = (event) => {
      if (!trigger.current?.parentElement.contains(event.target))
        setOpen(false);
    };
    const closeEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", closeEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", closeEscape);
    };
  }, [open]);
  const client = useQueryClient();
  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("")
    .toUpperCase();

  function preload() {
    loaders["auth/me"]();
    client.prefetchQuery(resource(user, "auth/me"));
  }

  return (
    <div className="profile-menu">
      <button
        ref={trigger}
        className="profile-button"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={`Menu akun ${user.name}`}
        onMouseEnter={preload}
        onFocus={preload}
        onClick={() => {
          onClick?.();
          setOpen(!open);
        }}
      >
        <span className="avatar">{initials}</span>
        <span className="profile-info">
          <b>{user.name}</b>
          <small>{user.role === "admin" ? "Admin" : "Pengguna"}</small>
        </span>
        <ChevronDown />
      </button>
      {open && (
        <div className="profile-popover" id={id}>
          <div>
            <strong>{user.name}</strong>
            <p>{user.email}</p>
          </div>
          <NavLink to={routeFor("auth/me")} onClick={() => setOpen(false)}>
            <UserRound /> Profil saya
          </NavLink>
          <button
            onClick={() => {
              setOpen(false);
              logout();
            }}
          >
            <LogOut /> Keluar
          </button>
        </div>
      )}
    </div>
  );
}
