import { lazy, Suspense } from "react";
import { Navigate, Routes, Route } from "react-router-dom";
import { DashboardLayout } from "../layout/DashboardLayout";
import { AuthLayout } from "../layout/AuthLayout";
import { LoginPage } from "../pages/auth/LoginPage";
import { RegisterPage } from "../pages/auth/RegisterPage";
import { NotFound } from "../pages/NotFound";
import { routeFor } from "../config/navigation";
import { useSession } from "./Session";
import { loaders } from "./loaders";
import { Skeleton } from "../components/Feedback";
const views = {
  dashboard: lazy(loaders["dashboard"]),
  reports: lazy(loaders["reports"]),
  transactions: lazy(loaders["transactions"]),
  wallets: lazy(loaders["wallets"]),
  categories: lazy(loaders["categories"]),
  budgets: lazy(loaders["budgets"]),
  "saving-goals": lazy(loaders["saving-goals"]),
  "auth/me": lazy(loaders["auth/me"]),
  "admin/users": lazy(loaders["admin/users"]),
};
export function AppRoutes() {
  const { user } = useSession();
  const home = user ? "/dashboard" : "/login";
  return (
    <Routes>
      <Route path="/" element={<Navigate replace to={home} />} />
      <Route element={user ? <Navigate replace to={home} /> : <AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route
        element={user ? <DashboardLayout /> : <Navigate replace to="/login" />}
      >
        {Object.entries(views).map(([key, Page]) => (
          <Route
            key={key}
            path={routeFor(key)}
            element={
              key === "admin/users" && user?.role !== "admin" ? (
                <NotFound />
              ) : (
                <Suspense fallback={<Skeleton />}>
                  <Page />
                </Suspense>
              )
            }
          />
        ))}
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
