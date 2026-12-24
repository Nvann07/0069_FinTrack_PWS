export const loaders = {
  dashboard: () => import("../pages/DashboardPage.jsx"),
  reports: () => import("../pages/ReportsPage.jsx"),
  transactions: () => import("../pages/TransactionsPage.jsx"),
  wallets: () => import("../pages/WalletsPage.jsx"),
  categories: () => import("../pages/CategoriesPage.jsx"),
  budgets: () => import("../pages/BudgetsPage.jsx"),
  "saving-goals": () => import("../pages/SavingsGoalsPage.jsx"),
  "auth/me": () => import("../pages/ProfilePage.jsx"),
  "admin/users": () => import("../pages/UsersPage.jsx"),
};
