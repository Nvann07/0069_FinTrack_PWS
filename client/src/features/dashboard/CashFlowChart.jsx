import { useState } from "react";
import { ChartNoAxesColumnIncreasing } from "lucide-react";
import { date, money } from "../../utils/format";
import { Empty } from "../../components/Feedback";
export function CashFlowChart({ data, hidden }) {
  const [focus, setFocus] = useState(null);
  const rows = new Map(data.daily.map((x) => [x.date, x]));
  const days = Array.from(
    { length: Number(data.period.to.slice(-2)) },
    (_, i) => {
      const key = data.period.from.slice(0, 8) + String(i + 1).padStart(2, "0");
      return rows.get(key) || { date: key, income: 0, expense: 0 };
    },
  );
  const max = Math.max(
    1,
    ...data.daily.flatMap((x) => [+x.income, +x.expense]),
  );
  const label = (x) =>
    date(x.date) +
    (hidden
      ? ""
      : " · Masuk " + money(x.income) + " · Keluar " + money(x.expense));
  return (
    <article className="cash">
      <h3>
        <ChartNoAxesColumnIncreasing />
        Arus kas harian
      </h3>
      {rows.size ? (
        <>
          <p>
            ● Pemasukan <span className="text-zinc-400">●</span> Pengeluaran
          </p>
          <div className="bars" onMouseLeave={() => setFocus(null)}>
            {days.map((x) => (
              <div
                key={x.date}
                tabIndex={0}
                aria-label={label(x)}
                onMouseEnter={() => setFocus(x)}
                onClick={() => setFocus(x)}
                onFocus={() => setFocus(x)}
                onBlur={() => setFocus(null)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setFocus(null);
                }}
              >
                <i style={{ height: (100 * x.income) / max + "%" }} />
                <i style={{ height: (100 * x.expense) / max + "%" }} />
              </div>
            ))}
          </div>
          {focus && (
            <div role="tooltip" className="tip">
              {label(focus)}
            </div>
          )}
          <div className="flex justify-between text-xs">
            <span>{date(data.period.from)}</span>
            <span>{date(data.period.to)}</span>
          </div>
        </>
      ) : (
        <Empty>
          Belum ada arus kas. Catat transaksi untuk melihat grafik bulan ini.
        </Empty>
      )}
    </article>
  );
}
