import { useState, useEffect } from "react";
import { Plus, Pencil, Search } from "lucide-react";
import { request } from "../services/api.js";
import { pages } from "../config/navigation.js";
import { today } from "../utils/format.js";
import { Overview } from "../features/dashboard/Overview.jsx";
import { RecordEditor } from "../features/records/RecordEditor.jsx";
import { RecordList } from "../features/records/RecordList.jsx";

export function Workspace({ path, go, setUser, user }) {
  const [month, when] = useState(today().slice(0, 7)),
    [page, turn] = useState(1),
    [search, filter] = useState(""),
    [version, reload] = useState(0),
    [data, show] = useState(null),
    [error, warn] = useState(""),
    [row, edit] = useState(null),
    [busy, wait] = useState(false);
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
        <RecordList
          data={data}
          search={search}
          admin={admin}
          busy={busy}
          user={user}
          action={action}
          path={path}
          page={page}
          turn={turn}
        />
      )}
      {row && (
        <RecordEditor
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
