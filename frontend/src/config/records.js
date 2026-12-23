export const types = {
  income: "Pemasukan",
  expense: "Pengeluaran",
  cash: "Tunai",
  bank: "Bank",
  e_wallet: "E-wallet",
};
export const fields = {
  wallets: ["name", "type", "balance"],
  categories: ["name", "type"],
  transactions: [
    "walletId",
    "categoryId",
    "amount",
    "transactionDate",
    "description",
  ],
  budgets: ["categoryId", "period", "amount"],
  "saving-goals": ["name", "targetAmount", "savedAmount", "deadline"],
  "auth/me": ["name"],
};
export const labels = {
  name: "Nama",
  type: "Jenis",
  balance: "Saldo awal (Rp)",
  walletId: "Dompet",
  categoryId: "Kategori",
  amount: "Jumlah (Rp)",
  transactionDate: "Tanggal",
  description: "Keterangan (opsional)",
  period: "Bulan",
  targetAmount: "Target (Rp)",
  savedAmount: "Sudah terkumpul (Rp)",
  deadline: "Tenggat",
};
