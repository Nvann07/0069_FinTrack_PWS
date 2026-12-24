import {
  useCallback,
  createContext,
  useState,
  useEffect,
  useContext,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { request, refresh, forget } from "../services/api";
const Session = createContext(null);
export const useSession = () => useContext(Session);
export function SessionProvider({ children }) {
  const cache = useQueryClient();
  const [user, setUser] = useState(null),
    [ready, setReady] = useState(false),
    [message, notify] = useState("");
  useEffect(() => {
    if (!message) return;
    const id = setTimeout(() => notify(""), 4500);
    return () => clearTimeout(id);
  }, [message]);
  const clear = useCallback(() => {
    forget();
    cache.clear();
    localStorage.removeItem("ft-session");
    setUser(null);
    notify("");
  }, [cache]);
  useEffect(() => {
    const expired = () => {
      clear();
      notify("Sesi berakhir. Silakan masuk lagi.");
    };
    window.addEventListener("expired", expired);
    if (localStorage.getItem("ft-session"))
      refresh()
        .then(setUser)
        .catch((e) => {
          if (e.status === 401 || e.status === 403) expired();
          else notify(e.message);
        })
        .finally(() => setReady(true));
    else setReady(true);
    return () => window.removeEventListener("expired", expired);
  }, [clear]);
  function enter(account) {
    cache.clear();
    localStorage.setItem("ft-session", "1");
    setUser(account);
    notify("");
  }
  async function logout() {
    try {
      await cache.cancelQueries();
      await request("auth/logout", "POST");
      clear();
    } catch (e) {
      notify(e.message);
    }
  }
  return (
    <Session.Provider value={{ user, setUser, enter, logout, notify }}>
      {ready ? children : <p className="p-10">Memeriksa sesi…</p>}
      {message && (
        <div role="status" className="toast">
          {message}
        </div>
      )}
    </Session.Provider>
  );
}
