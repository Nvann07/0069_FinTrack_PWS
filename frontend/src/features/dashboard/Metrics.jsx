import { ArrowDownLeft, ArrowUpRight, Wallet, Eye, EyeOff } from "lucide-react";
import { money } from "../../utils/format";
import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";

function Balance({ value }) {
  const amount = useRef(null);
  const formatted = money(value);
  useLayoutEffect(() => {
    const target = amount.current;
    const total = Number(value);
    if (!total || !Number.isSafeInteger(total)) return;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const counter = { value: 0 };
      gsap.to(counter, {
        value: total,
        duration: 0.45,
        ease: "power2.out",
        onUpdate: () => {
          target.textContent = money(Math.round(counter.value));
        },
      });
      return () => {
        target.textContent = formatted;
      };
    });
    return () => media.revert();
  }, [value, formatted]);
  return (
    <h3 aria-label={formatted}>
      <span ref={amount} aria-hidden="true">
        {formatted}
      </span>
    </h3>
  );
}

export function Metrics({ data, report, hidden, toggle }) {
  const metrics = useRef(null);
  useLayoutEffect(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(metrics.current.children, {
        y: 12,
        opacity: 0.55,
        duration: 0.35,
        stagger: 0.055,
        ease: "power2.out",
        clearProps: "transform,opacity",
      });
    });
    return () => media.revert();
  }, []);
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
    <section className="metrics" ref={metrics}>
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
          {hidden ? (
            <h3>••••••</h3>
          ) : i === 0 ? (
            <Balance key={value} value={value} />
          ) : (
            <h3>{money(value)}</h3>
          )}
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
