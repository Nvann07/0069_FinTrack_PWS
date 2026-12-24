import { Empty } from "../../components/Feedback";
import { Pencil, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { types } from "../../config/records.js";
import { money, date } from "../../utils/format.js";
import { TransactionRow } from "../transactions/TransactionRow.jsx";

export function RecordList({
  data,
  search,
  admin,
  busy,
  user,
  action,
  path,
  page,
  turn,
}) {
  return (
    <article>
      {!data.items.length && (
        <Empty>
          {search
            ? "Tidak ada hasil untuk pencarian ini."
            : admin
              ? "Tidak ada pengguna yang sesuai."
              : "Belum ada data yang sesuai. Periksa filter atau pilih Tambah."}
        </Empty>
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
            <TransactionRow key={r.id} r={r}>
              {controls}
            </TransactionRow>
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
                    {money(r.amount ?? r.targetAmount)} · {r.progressPercent}%{" "}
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
        <div className="flex justify-center items-center gap-4 mt-6">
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
  );
}
