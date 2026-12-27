import { useQuery } from "@tanstack/react-query";
import { request, options } from "./api";
import { endpoint, filtersFor } from "../utils/filters";
import { useSession } from "../app/Session";
export function resource(
  user,
  path,
  filters = filtersFor(path, new URLSearchParams()),
) {
  return {
    queryKey: [path, user.id, filters],
    queryFn: ({ signal }) =>
      request(endpoint(path, filters), "GET", undefined, true, signal),
    staleTime: path === "categories" ? 180000 : 60000,
  };
}
export function useChoices(path, enabled) {
  const { user } = useSession();
  return useQuery({
    queryKey: [path, user.id, "choices"],
    queryFn: ({ signal }) => options(path, signal),
    enabled,
    staleTime: 180000,
  });
}
const dependencies = {
  transactions: ["wallets", "dashboard", "reports", "budgets"],
  wallets: ["dashboard", "transactions"],
  categories: ["transactions", "dashboard", "reports", "budgets"],
  budgets: ["dashboard"],
  "saving-goals": ["dashboard"],
};
export function invalidate(client, path, user) {
  for (const key of [path, ...(dependencies[path] || [])])
    client.invalidateQueries({ queryKey: [key, user.id] });
}
