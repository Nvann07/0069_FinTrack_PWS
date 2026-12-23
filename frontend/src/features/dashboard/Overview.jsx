import { ArrowRight, ArrowUpRight, ArrowDownLeft, Wallet } from "lucide-react";
import { types } from "../../config/records.js";
import { money, date } from "../../utils/format.js";
import { TransactionRow } from "../transactions/TransactionRow.jsx";

export function Overview({ data, go, report }) {
  const { income, expense, cashflow } = data.summary;
  const daily = Array.from(
    { length: Number(data.period.to.slice(-2)) },
    (_, i) =>
      data.daily.find((r) => Number(r.date.slice(-2)) === i + 1) || {
        date: data.period.from.slice(0, 8) + String(i + 1).padStart(2, "0"),
        income: 0,
        expense: 0,
      },
  );
  const max = Math.max(
    1,
    ...data.daily.flatMap((x) => [+x.income, +x.expense]),
  );
  return (
    <>
      <section className="metrics">
        {[
          [
            report ? "Arus kas bersih" : "Total saldo",
            report ? cashflow : data.totalBalance,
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
            <span>{date(data.period.from)}</span>
            <span>{date(data.period.to)}</span>
          </div>
        </article>
        <article>
          <h3>{report ? "Bulan sebelumnya" : "Dompet saya"}</h3>
          {report ? (
            ["income", "expense", "cashflow"].map((k) => (
              <div className="line" key={k}>
                {types[k] || "Arus kas"}
                <b className="ml-auto">{money(data.previous[k])}</b>
              </div>
            ))
          ) : (
            <>
              {data.wallets.map((w) => (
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
          ? data.categories.map((c) => (
              <div className="line" key={c.categoryId}>
                {c.name} · {types[c.type]}
                <b className="ml-auto">{money(c.amount)}</b>
              </div>
            ))
          : data.recentTransactions.map((r) => (
              <TransactionRow key={r.id} r={r} />
            ))}
        {!(report ? data.categories : data.recentTransactions).length && (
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
