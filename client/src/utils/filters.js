import { today } from "./format";
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const number = (v, max, min = 1) =>
  /^\d+$/.test(v) && +v >= min && +v <= max ? +v : undefined;
export function filtersFor(path, params) {
  const raw = Object.fromEntries(params),
    out = {};
  const choice = (key, values) => {
    if (values.includes(raw[key])) out[key] = raw[key];
  };
  const period = ["dashboard", "reports"].includes(path);
  if (path === "auth/me") return out;
  if (period || path === "budgets") {
    const current = today();
    if (period || number(raw.month, 12) || number(raw.year, 9998, 1001)) {
      out.month = number(raw.month, 12) || Number(current.slice(5, 7));
      out.year = number(raw.year, 9998, 1001) || Number(current.slice(0, 4));
    }
    if (path === "reports") out.period = "monthly";
    if (period) return out;
  }
  const search = raw.search?.trim();
  if (
    search &&
    search.length <= 100 &&
    Array.from(search).every((c) => c.charCodeAt(0) >= 32)
  )
    out.search = search;
  if (path === "wallets") choice("type", ["cash", "bank", "e_wallet"]);
  if (["transactions", "categories"].includes(path))
    choice("type", ["income", "expense"]);
  if (path === "admin/users") choice("status", ["active", "inactive"]);
  if (path === "transactions") {
    choice("sort", ["asc", "desc"]);
    if (uuid.test(raw.walletId)) out.walletId = raw.walletId;
    for (const key of ["from", "to"]) {
      const v = raw[key];
      if (
        /^[1-9]\d{3}-\d\d-\d\d$/.test(v) &&
        Number.isFinite(Date.parse(v)) &&
        new Date(v).toISOString().slice(0, 10) === v
      )
        out[key] = v;
    }
    if (out.from > out.to) {
      delete out.from;
      delete out.to;
    }
  }
  if (["transactions", "budgets"].includes(path) && uuid.test(raw.categoryId))
    out.categoryId = raw.categoryId;
  out.page = number(raw.page, 1000000) || 1;
  out.limit = number(raw.limit, 100) || 10;
  return out;
}
export const monthValue = (f) =>
  f.year ? f.year + "-" + String(f.month).padStart(2, "0") : "";
export function endpoint(path, filters) {
  const query = { ...filters };
  if (path === "dashboard") query.view = "overview";
  if (path === "reports") delete query.period;
  if (path === "budgets" && filters.year) {
    query.period = monthValue(filters);
    delete query.month;
    delete query.year;
  }
  const params = new URLSearchParams(query).toString();
  return params ? path + "?" + params : path;
}
