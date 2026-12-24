import { memo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Metrics } from "./Metrics";
import { WalletOverview } from "./WalletOverview";
import { CashFlowChart } from "./CashFlowChart";
import { TransactionRow } from "../transactions/TransactionRow";
import { RecordEditor } from "../records/RecordEditor";
import { money } from "../../utils/format";
import { types } from "../../config/records";
import { Empty } from "../../components/Feedback";
import { useSession } from "../../app/Session";
import { invalidate } from "../../services/queries";
import { Plus, ArrowRight } from "lucide-react";
export const Overview = memo(function Overview({ data, report }) {
  const [hidden, hide] = useState(
      () => sessionStorage.getItem("hide-amounts") === "1",
    ),
    [editor, open] = useState(null);
  const { user, notify } = useSession(),
    client = useQueryClient(),
    navigate = useNavigate();
  const value = (x) => (hidden ? "••••••" : money(x));
  const items = report ? data.categories : data.recentTransactions;
  return (
    <>
      <Metrics
        data={data}
        report={report}
        hidden={hidden}
        toggle={() => {
          sessionStorage.setItem("hide-amounts", hidden ? "0" : "1");
          hide(!hidden);
        }}
      />
      <div className="panels">
        <CashFlowChart key={data.period.from} data={data} hidden={hidden} />
        {report ? (
          <article>
            <h3>Bulan sebelumnya</h3>
            {["income", "expense", "cashflow"].map((k) => (
              <div className="line" key={k}>
                {types[k] || "Arus kas"}
                <b className="ml-auto">{value(data.previous[k])}</b>
              </div>
            ))}
          </article>
        ) : (
          <WalletOverview
            wallets={data.wallets}
            hidden={hidden}
            add={() => open("wallets")}
          />
        )}
      </div>
      <article>
        <div className="recent">
          <h3>{report ? "Rincian per kategori" : "Transaksi terbaru"}</h3>
          {!report && (
            <button className="primary" onClick={() => open("transactions")}>
              <Plus />
              Tambah transaksi
            </button>
          )}
        </div>
        {!items.length && <Empty>Belum ada transaksi pada bulan ini.</Empty>}
        {items.map((r) =>
          report ? (
            <div className="line" key={r.categoryId}>
              {r.name} · {types[r.type]}
              <b className="ml-auto">{value(r.amount)}</b>
            </div>
          ) : (
            <TransactionRow key={r.id} r={r} hidden={hidden} />
          ),
        )}
        {!report && (
          <Link className="link" to="/transactions">
            Lihat semua transaksi <ArrowRight />
          </Link>
        )}
      </article>
      {editor && (
        <RecordEditor
          path={editor}
          row={{}}
          close={() => open(null)}
          go={(k) => navigate("/" + k)}
          done={() => {
            invalidate(client, editor, user);
            open(null);
            notify("Data berhasil ditambahkan.");
          }}
        />
      )}
    </>
  );
});
