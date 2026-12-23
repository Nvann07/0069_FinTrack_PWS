import React, { useState as state, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowDownLeft,
  Wallet,
  ChartNoAxesColumnIncreasing,
  LayoutDashboard,
  Tags,
  ArrowLeftRight,
  ChartPie,
  PiggyBank,
  Users,
  Settings,
  LogOut,
  Plus,
  Menu,
  X,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  UserRound,
  Pencil,
  Trash2,
  Search,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
import { request, options, refresh } from "./api";
import "./style.css";

const pages = {
  dashboard: ["Ringkasan", LayoutDashboard],
  transactions: ["Transaksi", ArrowLeftRight],
  wallets: ["Dompet", Wallet],
  categories: ["Kategori", Tags],
  budgets: ["Anggaran", ChartPie],
  "saving-goals": ["Target tabungan", PiggyBank],
  reports: ["Laporan", ChartNoAxesColumnIncreasing],
  "admin/users": ["Pengguna", Users],
  "auth/me": ["Profil", Settings],
};
const types = {
  income: "Pemasukan",
  expense: "Pengeluaran",
  cash: "Tunai",
  bank: "Bank",
  e_wallet: "E-wallet",
};
const money = (x) =>
  "Rp " +
  new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(
    String(x ?? 0),
  );
const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(
    new Date(),
  );
const date = (s) =>
  new Date(s + "T00:00:00").toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
function Logo() {
  return (
    <strong className="logo">
      <img src="/mark.svg" alt="" />
      FinTrack
    </strong>
  );
}
function Login({ enter, initial }) {
  const [signup, toggle] = state(false),
    [show, reveal] = state(false),
    [busy, wait] = state(false),
    [error, warn] = state(initial);
  async function submit(e) {
    e.preventDefault();
    wait(true);
    warn("");
    const { name, email, password } = Object.fromEntries(
      new FormData(e.target),
    );
    try {
      if (signup) {
        await request("auth/register", "POST", { name, email, password });
        toggle(false);
      }
      enter((await request("auth/login", "POST", { email, password })).user);
    } catch (err) {
      warn(err.message);
    } finally {
      wait(false);
    }
  }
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
        <form onSubmit={submit}>
          <h2>{signup ? "Buat akun" : "Selamat datang"}</h2>
          <p>
            {signup
              ? "Mulai kelola keuanganmu di FinTrack."
              : "Masuk untuk melihat keuanganmu."}
          </p>
          {signup && (
            <label>
              Nama lengkap
              <div className="input">
                <UserRound />
                <input
                  name="name"
                  placeholder="Nama kamu"
                  autoComplete="name"
                  required
                  minLength="2"
                  maxLength="100"
                />
              </div>
            </label>
          )}
          <label>
            Email
            <div className="input">
              <Mail />
              <input
                name="email"
                type="email"
                placeholder="nama@email.com"
                autoComplete="email"
                required
              />
            </div>
          </label>
          <label>
            Kata sandi
            <div className="input">
              <LockKeyhole />
              <input
                name="password"
                type={show ? "text" : "password"}
                autoComplete={signup ? "new-password" : "current-password"}
                minLength="8"
                maxLength="72"
                placeholder={
                  signup ? "Minimal 8 karakter" : "Masukkan kata sandi"
                }
                required
              />
              <button
                type="button"
                aria-label={
                  show ? "Sembunyikan kata sandi" : "Lihat kata sandi"
                }
                onClick={() => reveal(!show)}
              >
                {show ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="primary w-full" disabled={busy}>
            {busy ? "Memproses…" : signup ? "Buat akun" : "Masuk"}{" "}
            <ArrowRight />
          </button>
          <div className="switch">
            {signup ? "Sudah punya akun?" : "Belum punya akun?"}{" "}
            <button
              type="button"
              onClick={() => {
                toggle(!signup);
                warn("");
                reveal(false);
              }}
            >
              {signup ? "Masuk" : "Daftar sekarang"}
            </button>
          </div>
        </form>
        <footer>
          <ShieldCheck /> Sesi dilindungi dengan cookie HttpOnly
        </footer>
      </section>
    </main>
  );
}
function Line({ r, children }) {
  const income = r.categoryType === "income";
  return (
    <div className="line">
      <i>{income ? <ArrowDownLeft /> : <ArrowUpRight />}</i>
      <div className="grow">
        <b>{r.description || r.Category?.name || types[r.categoryType]}</b>
        <p>
          {r.Wallet?.name} · {date(r.transactionDate)}
        </p>
      </div>
      <b>
        {income ? "+" : "−"} {money(r.amount)}
      </b>
      {children}
    </div>
  );
}
function Overview({ data: d, go, report }) {
  const { income, expense, cashflow } = d.summary;
  const daily = Array.from(
    { length: Number(d.period.to.slice(-2)) },
    (_, i) =>
      d.daily.find((r) => Number(r.date.slice(-2)) === i + 1) || {
        date: d.period.from.slice(0, 8) + String(i + 1).padStart(2, "0"),
        income: 0,
        expense: 0,
      },
  );
  const max = Math.max(1, ...d.daily.flatMap((x) => [+x.income, +x.expense]));
  return (
    <>
      <section className="metrics">
        {[
          [
            report ? "Arus kas bersih" : "Total saldo",
            report ? cashflow : d.totalBalance,
            Wallet,
          ],
          ["Pemasukan", income, ArrowDownLeft],
          ["Pengeluaran", expense, ArrowUpRight],
        ].map(([title, value, Icon]) => (
          <article key={title}>
            <div className="flex justify-between">
              {title}
              <Icon />
            </div>
            <h3>{money(value)}</h3>
          </article>
        ))}
      </section>
      <div className="panels">
        <article>
          <h3>Arus kas harian</h3>
          <p>
            ● Pemasukan　<span className="text-zinc-400">●</span> Pengeluaran
          </p>
          <div className="bars">
            {daily.map((x) => (
              <div
                key={x.date}
                title={
                  date(x.date) +
                  " · Masuk " +
                  money(x.income) +
                  " · Keluar " +
                  money(x.expense)
                }
              >
                <i style={{ height: (100 * x.income) / max + "%" }} />
                <i style={{ height: (100 * x.expense) / max + "%" }} />
              </div>
            ))}
          </div>
          <div className="flex justify-between text-xs">
            <span>{date(d.period.from)}</span>
            <span>{date(d.period.to)}</span>
          </div>
        </article>
        <article>
          <h3>{report ? "Bulan sebelumnya" : "Dompet saya"}</h3>
          {report ? (
            ["income", "expense", "cashflow"].map((k) => (
              <div className="line" key={k}>
                {types[k] || "Arus kas"}
                <b className="ml-auto">{money(d.previous[k])}</b>
              </div>
            ))
          ) : (
            <>
              {d.wallets.map((w) => (
                <div className="line" key={w.id}>
                  {w.name}
                  <b className="ml-auto">{money(w.balance)}</b>
                </div>
              ))}
              <button className="link" onClick={() => go("wallets")}>
                Kelola dompet <ArrowRight />
              </button>
            </>
          )}
        </article>
      </div>
      <article>
        <h3>{report ? "Rincian per kategori" : "Transaksi terbaru"}</h3>
        {report
          ? d.categories.map((c) => (
              <div className="line" key={c.categoryId}>
                {c.name} · {types[c.type]}
                <b className="ml-auto">{money(c.amount)}</b>
              </div>
            ))
          : d.recentTransactions.map((r) => <Line key={r.id} r={r} />)}
        {!(report ? d.categories : d.recentTransactions).length && (
          <p className="py-6">Belum ada transaksi pada bulan ini.</p>
        )}
        {!report && (
          <button className="link" onClick={() => go("transactions")}>
            Lihat semua transaksi <ArrowRight />
          </button>
        )}
      </article>
    </>
  );
}

const fields = {
  wallets: ["name", "type", "balance"],
  categories: ["name", "type"],
  transactions: [
    "walletId",
    "categoryId",
    "amount",
    "transactionDate",
    "description",
  ],
  budgets: ["categoryId", "period", "amount"],
  "saving-goals": ["name", "targetAmount", "savedAmount", "deadline"],
  "auth/me": ["name"],
};
const labels = {
  name: "Nama",
  type: "Jenis",
  balance: "Saldo awal (Rp)",
  walletId: "Dompet",
  categoryId: "Kategori",
  amount: "Jumlah (Rp)",
  transactionDate: "Tanggal",
  description: "Keterangan (opsional)",
  period: "Bulan",
  targetAmount: "Target (Rp)",
  savedAmount: "Sudah terkumpul (Rp)",
  deadline: "Tenggat",
};
function Editor({ path, row, close, done, go }) {
  const [refs, set] = state({}),
    [error, warn] = state(""),
    [busy, wait] = state(false);
  const tx = path === "transactions",
    budget = path === "budgets";
  useEffect(() => {
    if (tx || budget)
      Promise.all([options("categories"), tx ? options("wallets") : []])
        .then(([cats, w]) =>
          set({
            walletId: w,
            categoryId: cats.filter((c) => tx || c.type === "expense"),
          }),
        )
        .catch((e) => warn(e.message));
  }, []);
  async function submit(e) {
    e.preventDefault();
    wait(true);
    warn("");
    const body = Object.fromEntries(new FormData(e.target));
    if (body.description === "") body.description = null;
    try {
      await request(
        path + (row.id && path !== "auth/me" ? "/" + row.id : ""),
        row.id ? "PATCH" : "POST",
        body,
      );
      done();
    } catch (e) {
      warn(e.message);
      wait(false);
    }
  }
  const missing =
    tx && !refs.walletId?.length
      ? "wallets"
      : (tx || budget) && !refs.categoryId?.length
        ? "categories"
        : null;
  return (
    <div className="shade">
      <form role="dialog" aria-modal="true" className="modal" onSubmit={submit}>
        <div className="flex items-center justify-between">
          <h3>
            {row.id ? "Ubah" : "Tambah"} {pages[path][0].toLowerCase()}
          </h3>
          <button
            type="button"
            aria-label="Tutup"
            disabled={busy}
            onClick={close}
          >
            <X />
          </button>
        </div>
        {missing ? (
          refs.categoryId ? (
            <>
              <p className="my-5">
                Buat{" "}
                {missing === "wallets"
                  ? "dompet"
                  : budget
                    ? "kategori pengeluaran"
                    : "kategori"}{" "}
                terlebih dahulu.
              </p>
              <button
                className="primary"
                type="button"
                onClick={() => go(missing)}
              >
                Buka {pages[missing][0]}
              </button>
            </>
          ) : (
            <p>Memuat pilihan…</p>
          )
        ) : (
          <>
            {fields[path]
              .filter((k) => k !== "balance" || !row.id)
              .map((k) => {
                const choices =
                  k === "type"
                    ? (path === "wallets"
                        ? ["cash", "bank", "e_wallet"]
                        : ["income", "expense"]
                      ).map((id) => ({ id, name: types[id] }))
                    : refs[k];
                const amount = [
                  "amount",
                  "balance",
                  "targetAmount",
                  "savedAmount",
                ].includes(k);
                const type =
                  k === "period"
                    ? "month"
                    : ["transactionDate", "deadline"].includes(k)
                      ? "date"
                      : "text";
                const value =
                  k === "period"
                    ? (row.period || today()).slice(0, 7)
                    : (row[k] ??
                      (k === "transactionDate"
                        ? today()
                        : ["balance", "savedAmount"].includes(k)
                          ? "0"
                          : ""));
                return (
                  <label key={k}>
                    {labels[k]}
                    {choices ? (
                      <select name={k} defaultValue={value} required>
                        <option value="">
                          Pilih {labels[k].toLowerCase()}
                        </option>
                        {choices.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.name}
                            {k === "categoryId" ? " · " + types[o.type] : ""}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        name={k}
                        required={k !== "description"}
                        defaultValue={value}
                        type={type}
                        maxLength={k === "description" ? 500 : 100}
                        inputMode={amount ? "decimal" : undefined}
                        pattern={
                          amount
                            ? (k === "balance" ? "-?" : "") +
                              "[0-9]+([.][0-9]{1,2})?"
                            : undefined
                        }
                        title={
                          amount
                            ? "Masukkan angka tanpa pemisah ribuan, gunakan titik untuk desimal."
                            : undefined
                        }
                      />
                    )}
                  </label>
                );
              })}
            {path === "saving-goals" && (
              <p>Tabungan dicatat terpisah dari saldo dompet.</p>
            )}
            <button disabled={busy} className="primary w-full">
              {busy ? "Menyimpan…" : "Simpan"}
            </button>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </form>
    </div>
  );
}
function Workspace({ path, go, setUser, user }) {
  const [month, when] = state(today().slice(0, 7)),
    [page, turn] = state(1),
    [search, filter] = state(""),
    [version, reload] = state(0),
    [data, show] = state(null),
    [error, warn] = state(""),
    [row, edit] = state(null),
    [busy, wait] = state(false);
  const overview = ["dashboard", "reports"].includes(path),
    admin = path === "admin/users",
    profile = path === "auth/me";
  const query = profile
    ? ""
    : overview
      ? "?year=" + month.slice(0, 4) + "&month=" + Number(month.slice(-2))
      : "?page=" +
        page +
        (search ? "&search=" + encodeURIComponent(search) : "");
  useEffect(() => {
    let current = true;
    show(null);
    warn("");
    request(path + query)
      .then((r) => {
        if (!current) return;
        if (r.pagination && page > 1 && !r.items.length) {
          turn(page - 1);
          return;
        }
        show(r);
        if (profile) setUser(r);
      })
      .catch((e) => {
        if (current) warn(e.message);
      });
    return () => {
      current = false;
    };
  }, [query, version]);
  async function action(r, change) {
    if (
      change &&
      !confirm(
        admin
          ? (r.isActive ? "Nonaktifkan" : "Aktifkan") + " akun " + r.name + "?"
          : "Hapus " +
              (r.name || r.description || r.categoryName || "transaksi") +
              "?",
      )
    )
      return;
    wait(true);
    warn("");
    try {
      const url = path + "/" + r.id;
      if (!change) edit(await request(url));
      else {
        if (admin)
          await request(url + "/status", "PATCH", { isActive: !r.isActive });
        else await request(url, "DELETE");
        reload(version + 1);
      }
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <div className="heading">
        <h2>{pages[path][0]}</h2>
        {overview ? (
          <input
            type="month"
            aria-label="Periode"
            value={month}
            min="1001-01"
            max="9998-12"
            onChange={(e) => {
              if (e.target.value && e.target.validity.valid)
                when(e.target.value);
            }}
          />
        ) : (
          !admin &&
          !profile && (
            <button className="primary" onClick={() => edit({})}>
              <Plus /> Tambah
            </button>
          )
        )}
      </div>
      {error && (
        <p role="alert">
          {error} <button onClick={() => reload(version + 1)}>Coba lagi</button>
        </p>
      )}
      {!overview && !profile && (
        <form
          className="input mb-5"
          onSubmit={(e) => {
            e.preventDefault();
            turn(1);
            filter(e.target.search.value.trim());
          }}
        >
          <Search />
          <input
            name="search"
            placeholder={
              path === "transactions"
                ? "Cari keterangan transaksi"
                : "Cari nama"
            }
            maxLength="100"
            onChange={(e) => {
              if (!e.target.value) filter("");
            }}
          />
          <button>Cari</button>
        </form>
      )}
      {!data ? (
        !error && <p>Memuat…</p>
      ) : overview ? (
        <Overview data={data} go={go} report={path === "reports"} />
      ) : profile ? (
        <article>
          <h3>{data.name}</h3>
          <p>
            {data.email} · {data.role}
          </p>
          <button className="link" onClick={() => edit(data)}>
            <Pencil /> Ubah nama
          </button>
        </article>
      ) : (
        <article>
          {!data.items.length && (
            <p className="py-10 text-center">
              {search ? "Tidak ada hasil." : "Belum ada data."}
            </p>
          )}
          {data.items.map((r) => {
            const controls = (
              <div className="actions">
                {admin ? (
                  <button
                    disabled={busy || user.id === r.id}
                    onClick={() => action(r, true)}
                  >
                    {r.isActive ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                ) : (
                  <>
                    <button
                      aria-label="Ubah"
                      disabled={busy}
                      onClick={() => action(r)}
                    >
                      <Pencil />
                    </button>
                    <button
                      disabled={busy}
                      aria-label="Hapus"
                      onClick={() => action(r, true)}
                    >
                      <Trash2 />
                    </button>
                  </>
                )}
              </div>
            );
            if (path === "transactions")
              return (
                <Line key={r.id} r={r}>
                  {controls}
                </Line>
              );
            return (
              <div className="line" key={r.id}>
                <div className="grow">
                  <b>{r.name || r.categoryName}</b>
                  <p>
                    {admin
                      ? r.email +
                        " · " +
                        r.role +
                        " · " +
                        (r.isActive ? "Aktif" : "Nonaktif")
                      : types[r.type] ||
                        (r.period
                          ? "Bulan " + r.period.slice(0, 7)
                          : "Tenggat " + date(r.deadline))}
                  </p>
                  {r.progressPercent != null && (
                    <>
                      <progress
                        max="100"
                        value={Math.min(100, +r.progressPercent)}
                      />
                      <p>
                        {money(r.spent ?? r.savedAmount)} dari{" "}
                        {money(r.amount ?? r.targetAmount)} ·{" "}
                        {r.progressPercent}%{" "}
                        {r.overBudget ? "(melebihi anggaran)" : ""}
                      </p>
                    </>
                  )}
                </div>
                {r.balance != null && <b>{money(r.balance)}</b>}
                {controls}
              </div>
            );
          })}
          {data.pagination.totalPages > 1 && (
            <div className="flex justify-center gap-4 mt-6">
              <button
                aria-label="Sebelumnya"
                disabled={page === 1}
                onClick={() => turn(page - 1)}
              >
                <ChevronLeft />
              </button>
              {page} / {data.pagination.totalPages}
              <button
                aria-label="Berikutnya"
                disabled={page >= data.pagination.totalPages}
                onClick={() => turn(page + 1)}
              >
                <ChevronRight />
              </button>
            </div>
          )}
        </article>
      )}
      {row && (
        <Editor
          path={path}
          row={row}
          close={() => edit(null)}
          done={() => {
            edit(null);
            reload(version + 1);
          }}
          go={go}
        />
      )}
    </>
  );
}
function App() {
  const [user, set] = state(),
    [path, nav] = state("dashboard"),
    [open, toggle] = state(false),
    [error, warn] = state("");
  function go(k) {
    nav(k);
    toggle(false);
    window.scrollTo(0, 0);
  }
  function exit() {
    set(null);
    go("dashboard");
  }
  useEffect(() => {
    window.addEventListener("expired", exit);
    if (localStorage.getItem("ft-session"))
      refresh()
        .then(set)
        .catch((e) => {
          if (e.status !== 401) warn(e.message);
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
      <Login
        initial={error}
        enter={(u) => {
          localStorage.setItem("ft-session", "1");
          warn("");
          set(u);
        }}
      />
    );
  return (
    <div className="shell">
      <header>
        <Logo />
        <button aria-label="Menu" onClick={() => toggle(!open)}>
          {open ? <X /> : <Menu />}
        </button>
      </header>
      <aside className={open ? "open" : ""}>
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
      <main className="workspace">
        <Workspace key={path} path={path} go={go} setUser={set} user={user} />
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
