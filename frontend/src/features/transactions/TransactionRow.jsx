import { ArrowUpRight, ArrowDownLeft } from "lucide-react";
import { types } from "../../config/records.js";
import { money, date } from "../../utils/format.js";

export function TransactionRow({ r: transaction, children }) {
  const income = transaction.categoryType === "income";
  return (
    <div className="line">
      <i>{income ? <ArrowDownLeft /> : <ArrowUpRight />}</i>
      <div className="grow">
        <b>
          {transaction.description ||
            transaction.Category?.name ||
            types[transaction.categoryType]}
        </b>
        <p>
          {transaction.Wallet?.name} · {date(transaction.transactionDate)}
        </p>
      </div>
      <b>
        {income ? "+" : "−"} {money(transaction.amount)}
      </b>
      {children}
    </div>
  );
}
