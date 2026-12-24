import { ArrowDownLeft, ArrowUpRight, Wallet, Eye, EyeOff } from "lucide-react";
import { money } from "../../utils/format";
export function Metrics({ data, report, hidden, toggle }) {
  const { income, expense, cashflow } = data.summary;
  const cards = [
    [
      report ? "Arus kas bersih" : "Total saldo",
      report ? cashflow : data.totalBalance,
      Wallet,
    ],
    ["Pemasukan", income, ArrowDownLeft],
    ["Pengeluaran", expense, ArrowUpRight],
  ];
  return (
    <section className="metrics">
      {cards.map(([label, value, Icon], i) => (
        <article key={label}>
          <div className="card-label">
            <i>
              <Icon />
            </i>
            {label}
            {i === 0 && (
              <button
                aria-label={hidden ? "Tampilkan saldo" : "Sembunyikan saldo"}
                aria-pressed={hidden}
                onClick={toggle}
              >
                {hidden ? <EyeOff /> : <Eye />}
              </button>
            )}
          </div>
          <h3>{hidden ? "••••••" : money(value)}</h3>
          {i === 0 && (
            <svg
              className="waves"
              aria-hidden="true"
              viewBox="0 0 260 120"
              preserveAspectRatio="none"
            >
              {Array.from({ length: 13 }, (_, j) => (
                <path
                  key={j}
                  d={
                    "M-10 " +
                    (118 + j * 3) +
                    " Q120 " +
                    (35 + j * 8) +
                    " 160 74 T290 " +
                    j * 5
                  }
                  fill="none"
                  stroke="currentColor"
                />
              ))}
            </svg>
          )}
        </article>
      ))}
    </section>
  );
}
