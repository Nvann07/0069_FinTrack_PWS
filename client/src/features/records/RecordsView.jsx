import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Plus, Pencil } from "lucide-react";
import { request } from "../../services/api";
import { resource, invalidate } from "../../services/queries";
import { pages, routeFor } from "../../config/navigation";
import { ProfileButton } from "../../components/ProfileButton";
import { useEntrance } from "../../hooks/useEntrance";
import { useFilters } from "../../hooks/useFilters";
import { useSession } from "../../app/Session";
import { Skeleton, Failure, Updating } from "../../components/Feedback";
import { Filters } from "./Filters";
import { RecordEditor } from "./RecordEditor";
import { RecordList } from "./RecordList";
import { monthValue } from "../../utils/filters";
export function RecordsView({ path }) {
  const heading = useEntrance();
  const [f, update] = useFilters(path),
    [row, edit] = useState(null),
    [busy, wait] = useState(false);
  const { user, setUser, notify } = useSession(),
    client = useQueryClient(),
    navigate = useNavigate();
  const { data, error, isFetching, refetch } = useQuery(
    resource(user, path, f),
  );
  const admin = path === "admin/users",
    profile = path === "auth/me";
  const last = data?.pagination?.totalPages;
  useEffect(() => {
    if (last != null && f.page > Math.max(1, last))
      update({ page: Math.max(1, last) }, true);
  }, [last, f.page, update]);
  function saved(result) {
    if (profile && result) setUser(result);
    edit(null);
    invalidate(client, path, user);
    notify("Perubahan tersimpan.");
  }
  async function action(r, change) {
    if (!change) return edit(r);
    const message = admin
      ? (r.isActive ? "Nonaktifkan" : "Aktifkan") + " akun " + r.name + "?"
      : "Hapus " +
        (r.name || r.description || r.categoryName || "transaksi") +
        "? Tindakan ini tidak dapat dibatalkan.";
    if (!confirm(message)) return;
    wait(true);
    try {
      const url = path + "/" + r.id;
      if (admin)
        await request(url + "/status", "PATCH", { isActive: !r.isActive });
      else await request(url, "DELETE");
      saved();
    } catch (e) {
      notify(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <div className="heading" ref={heading}>
        <h2>{pages[path][0]}</h2>
        {!profile && !admin && (
          <button
            className="primary"
            onClick={() =>
              edit(
                path === "budgets"
                  ? { period: monthValue(f) || undefined }
                  : {},
              )
            }
          >
            <Plus /> Tambah
          </button>
        )}
        <ProfileButton />
      </div>
      {!profile && <Filters path={path} filters={f} update={update} />}
      <Updating active={!!data && isFetching} />
      {error && <Failure error={error} retry={refetch} />}
      {!data ? (
        !error && <Skeleton />
      ) : profile ? (
        <article>
          <h3>{data.name}</h3>
          <p>
            {data.email} · <span className="badge">{data.role}</span>
          </p>
          <button className="link" onClick={() => edit(data)}>
            <Pencil /> Ubah nama
          </button>
        </article>
      ) : (
        <RecordList
          data={data}
          search={f.search}
          admin={admin}
          busy={busy}
          user={user}
          action={action}
          path={path}
          page={f.page}
          turn={(page) => update({ page })}
        />
      )}
      {row && (
        <RecordEditor
          path={path}
          row={row}
          close={() => edit(null)}
          done={saved}
          go={(key) => navigate(routeFor(key))}
        />
      )}
    </>
  );
}
