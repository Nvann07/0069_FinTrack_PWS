import {
  ArrowUpRight,
  ArrowDownLeft,
  Utensils,
  Bus,
  ShoppingBag,
  Briefcase,
} from "lucide-react";
import { types } from "../../config/records.js";
import { money, date } from "../../utils/format.js";

export function TransactionRow({ r: transaction, children, hidden = false }) {
  const income = transaction.categoryType === "income";
  const name = transaction.Category?.name || "";
  const Icon = /makan|minum|konsumsi/i.test(name)
    ? Utensils
    : /transport|bensin/i.test(name)
      ? Bus
      : /belanja/i.test(name)
        ? ShoppingBag
        : /gaji/i.test(name)
          ? Briefcase
          : income
            ? ArrowDownLeft
            : ArrowUpRight;
  return (
    <div className="line">
      <i>
        <Icon />
      </i>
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
        {income ? "+" : "−"} {hidden ? "••••••" : money(transaction.amount)}
      </b>
      {children}
    </div>
  );
}
