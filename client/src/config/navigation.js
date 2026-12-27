import {
  Wallet,
  ChartNoAxesColumnIncreasing,
  LayoutDashboard,
  Tags,
  ArrowLeftRight,
  ChartPie,
  PiggyBank,
  Users,
  Settings,
} from "lucide-react";

export const pages = {
  dashboard: ["Ringkasan", LayoutDashboard],
  transactions: ["Transaksi", ArrowLeftRight],
  wallets: ["Dompet", Wallet],
  categories: ["Kategori", Tags],
  budgets: ["Anggaran", ChartPie],
  "saving-goals": ["Target tabungan", PiggyBank],
  reports: ["Laporan", ChartNoAxesColumnIncreasing],
  "admin/users": ["Pengguna", Users],
  "auth/me": ["Profil", Settings],
};

export const routeFor = (key) =>
  "/" + ({ "auth/me": "profile", "saving-goals": "savings-goals" }[key] || key);
