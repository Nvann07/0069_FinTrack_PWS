import { Wallet, Landmark, Banknote, ArrowRight, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { money } from "../../utils/format";
import { Empty } from "../../components/Feedback";
export function WalletOverview({ wallets, hidden, add }) {
  return (
    <article className="wallet-panel">
      <div className="flex justify-between items-center">
        <h3>Dompet saya</h3>
        <button aria-label="Tambah dompet" onClick={add}>
          <Plus />
        </button>
      </div>
      {!wallets.length && (
        <Empty>Tambahkan dompet untuk mencatat saldo awal.</Empty>
      )}
      {wallets.map((w) => {
        const Icon =
          w.type === "bank" ? Landmark : w.type === "cash" ? Banknote : Wallet;
        return (
          <div className="line" key={w.id}>
            <i>
              <Icon />
            </i>
            <span className="grow">{w.name}</span>
            <b>{hidden ? "••••••" : money(w.balance)}</b>
          </div>
        );
      })}
      <Link className="link" to="/wallets">
        Kelola dompet <ArrowRight />
      </Link>
    </article>
  );
}
