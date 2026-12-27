import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "../../app/Session";
import { resource } from "../../services/queries";
import { pages } from "../../config/navigation";
import { useFilters } from "../../hooks/useFilters";
import { Skeleton, Failure, Updating } from "../../components/Feedback";
import { Overview } from "./Overview";
import { ProfileButton } from "../../components/ProfileButton";
import { Today } from "../../components/Today";
import { useEntrance } from "../../hooks/useEntrance";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
export function PeriodView({ path }) {
  const heading = useEntrance();
  const [filters, update] = useFilters(path),
    { user } = useSession(),
    client = useQueryClient();
  const query = useQuery(resource(user, path, filters));
  const { year, month } = filters;
  function adjacent(step) {
    const d = new Date(year, month - 1 + step, 1);
    return { ...filters, year: d.getFullYear(), month: d.getMonth() + 1 };
  }
  function arrow(step, Icon, title) {
    const target = adjacent(step);
    const prefetch = () => client.prefetchQuery(resource(user, path, target));
    return (
      <button
        disabled={target.year < 1001 || target.year > 9998}
        aria-label={title}
        onMouseEnter={prefetch}
        onFocus={prefetch}
        onClick={() => update(target)}
      >
        <Icon />
      </button>
    );
  }
  return (
    <>
      <div className="heading" ref={heading}>
        <div>
          <h2>{pages[path][0]}</h2>
          {path === "dashboard" ? (
            <Today />
          ) : (
            <p>Bandingkan arus kas dengan bulan sebelumnya.</p>
          )}
        </div>
        <div className="period">
          {arrow(-1, ChevronLeft, "Bulan sebelumnya")}
          <CalendarDays />
          <select
            aria-label="Bulan"
            value={month}
            onChange={(e) => update({ month: e.target.value })}
          >
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i} value={i + 1}>
                {new Date(2020, i, 1).toLocaleDateString("id-ID", {
                  month: "long",
                })}
              </option>
            ))}
          </select>
          <input
            key={year}
            type="number"
            min="1001"
            max="9998"
            defaultValue={year}
            aria-label="Tahun"
            onKeyDown={(e) => {
              if (e.key === "Enter") e.target.blur();
            }}
            onBlur={(e) => {
              if (
                e.target.value &&
                e.target.validity.valid &&
                Number(e.target.value) !== year
              )
                update({ year: e.target.value });
              else e.target.value = year;
            }}
          />
          {arrow(1, ChevronRight, "Bulan berikutnya")}
        </div>
        <ProfileButton />
      </div>
      <Updating active={query.isFetching && !!query.data} />
      {query.error && <Failure error={query.error} retry={query.refetch} />}
      {query.data ? (
        <Overview data={query.data} report={path === "reports"} />
      ) : (
        !query.error && <Skeleton />
      )}
    </>
  );
}
