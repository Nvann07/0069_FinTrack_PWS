import { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { Search } from "lucide-react";
import { types } from "../../config/records";
import { monthValue } from "../../utils/filters";
import { useChoices } from "../../services/queries";
export function Filters({ path, filters: f, update }) {
  const tx = path === "transactions",
    budget = path === "budgets";
  const wallets = useChoices("wallets", tx),
    cats = useChoices("categories", tx || budget);
  const [term, set] = useState(f.search || "");
  const timer = useRef();
  const { search } = useLocation();
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    set(f.search || "");
    clearTimeout(timer.current);
  }, [f.search, search]);
  function change(v) {
    set(v);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => update({ search: v.trim() }), 350);
  }
  function select(key, label, items) {
    return (
      <select
        aria-label={label}
        value={f[key] || ""}
        onChange={(e) => {
          clearTimeout(timer.current);
          update({ [key]: e.target.value, search: term });
        }}
      >
        <option value="">{label}</option>
        {items.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    );
  }
  const choices = (ids) => ids.map((id) => ({ id, name: types[id] }));
  return (
    <div className="filters">
      <form
        className="input"
        onSubmit={(e) => {
          e.preventDefault();
          clearTimeout(timer.current);
          update({ search: term.trim() });
        }}
      >
        <Search />
        <input
          aria-label="Cari"
          type="search"
          placeholder={tx ? "Cari keterangan transaksi" : "Cari nama"}
          value={term}
          maxLength={100}
          onChange={(e) => change(e.target.value)}
        />
      </form>
      {tx &&
        select("sort", "Urutkan tanggal", [
          { id: "desc", name: "Terbaru" },
          { id: "asc", name: "Terlama" },
        ])}
      {(tx || path === "categories" || path === "wallets") &&
        select(
          "type",
          "Semua jenis",
          choices(
            path === "wallets"
              ? ["cash", "bank", "e_wallet"]
              : ["income", "expense"],
          ),
        )}
      {path === "admin/users" &&
        select("status", "Semua status", [
          { id: "active", name: "Aktif" },
          { id: "inactive", name: "Nonaktif" },
        ])}
      {tx && select("walletId", "Semua dompet", wallets.data || [])}
      {(tx || budget) &&
        select(
          "categoryId",
          "Semua kategori",
          cats.data?.filter((c) => tx || c.type === "expense") || [],
        )}
      {tx &&
        ["from", "to"].map((k) => (
          <label key={k}>
            {k === "from" ? "Dari" : "Sampai"}
            <input
              type="date"
              min={k === "to" ? f.from : undefined}
              max={k === "from" ? f.to : undefined}
              value={f[k] || ""}
              onChange={(e) => {
                if (e.target.validity.valid) update({ [k]: e.target.value });
              }}
            />
          </label>
        ))}
      {budget && (
        <input
          aria-label="Bulan anggaran"
          type="month"
          value={monthValue(f)}
          onChange={(e) => {
            const [year, month] = e.target.value.split("-");
            update({ month, year });
          }}
        />
      )}
      <select
        aria-label="Jumlah per halaman"
        value={f.limit}
        onChange={(e) => update({ limit: e.target.value })}
      >
        {[...new Set([10, 25, 50, 100, f.limit])].map((n) => (
          <option key={n} value={n}>
            {n} per halaman
          </option>
        ))}
      </select>
      {((tx && wallets.error) || ((tx || budget) && cats.error)) && (
        <p role="alert">
          Gagal memuat pilihan.{" "}
          <button
            onClick={() => {
              if (wallets.error) wallets.refetch();
              if (cats.error) cats.refetch();
            }}
          >
            Coba lagi
          </button>
        </p>
      )}
    </div>
  );
}
