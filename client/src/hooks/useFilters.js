import { useSearchParams } from "react-router-dom";
import { useEffect } from "react";
import { filtersFor } from "../utils/filters";
export function useFilters(path) {
  const [params, set] = useSearchParams();
  const filters = filtersFor(path, params);
  const canonical = new URLSearchParams(filters).toString();
  useEffect(() => {
    if (params.toString() !== canonical) set(canonical, { replace: true });
  }, [canonical, params, set]);
  function update(patch, replace = false) {
    const next = { ...filters, page: 1, ...patch };
    set(filtersFor(path, new URLSearchParams(next)), { replace });
  }
  return [filters, update];
}
