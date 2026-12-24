import { Inbox, RefreshCw } from "lucide-react";
export function Skeleton() {
  return (
    <div className="skeleton" role="status" aria-label="Memuat data">
      <i />
      <i />
      <i />
    </div>
  );
}
export function Failure({ error, retry }) {
  return (
    <article role="alert">
      <p>{error.message}</p>
      <button className="link" onClick={() => retry()}>
        <RefreshCw />
        Coba lagi
      </button>
    </article>
  );
}
export function Empty({ children }) {
  return (
    <div className="empty">
      <Inbox />
      <p>{children}</p>
    </div>
  );
}
export function Updating({ active }) {
  return active ? (
    <span className="updating" role="status">
      Memperbarui…
    </span>
  ) : null;
}
