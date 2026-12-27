import { useEffect, useState } from "react";
import { Clock3 } from "lucide-react";

const date = new Intl.DateTimeFormat("id-ID", { dateStyle: "full" });
const clock = new Intl.DateTimeFormat("id-ID", { timeStyle: "short" });

export function Today() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setTimeout(
      () => setNow(new Date()),
      60000 - (Date.now() % 60000),
    );
    return () => clearTimeout(timer);
  }, [now]);
  return (
    <p className="today">
      <Clock3 aria-hidden="true" />
      {date.format(now)}
      <time dateTime={now.toISOString()}>{clock.format(now)}</time>
    </p>
  );
}
