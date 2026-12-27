import { useState } from "react";
import { X } from "lucide-react";
import { useChoices } from "../../services/queries";
import { request } from "../../services/api.js";
import { pages } from "../../config/navigation.js";
import { types, fields, labels } from "../../config/records.js";
import { today } from "../../utils/format.js";

export function RecordEditor({ path, row, close, done, go }) {
  const [error, warn] = useState(""),
    [busy, wait] = useState(false);
  const tx = path === "transactions",
    budget = path === "budgets";
  const wallets = useChoices("wallets", tx),
    cats = useChoices("categories", tx || budget);
  const refs = {
    walletId: wallets.data,
    categoryId: cats.data?.filter((c) =>
      tx ? !row.draftType || c.type === row.draftType : c.type === "expense",
    ),
  };
  const failed = (tx && wallets.error) || ((tx || budget) && cats.error);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    wait(true);
    warn("");
    const body = Object.fromEntries(new FormData(e.target));
    if (body.description === "") body.description = null;
    try {
      const result = await request(
        path + (row.id && path !== "auth/me" ? "/" + row.id : ""),
        row.id ? "PATCH" : "POST",
        body,
      );
      done(result);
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
        {failed ? (
          <p role="alert">{failed.message}</p>
        ) : missing ? (
          refs.categoryId && (!tx || refs.walletId) ? (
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
                const matches =
                  tx && row.draftType && choices
                    ? choices.filter((option) =>
                        (" " + row.description.toLowerCase() + " ").includes(
                          " " + option.name.toLowerCase() + " ",
                        ),
                      )
                    : [];
                const value =
                  k === "period"
                    ? (row.period || today()).slice(0, 7)
                    : (row[k] ??
                      (matches.length === 1 ? matches[0].id : undefined) ??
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
