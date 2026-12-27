import { useLayoutEffect, useRef } from "react";
import { animate } from "motion/mini";

export function useEntrance() {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animation = animate(
      ref.current,
      {
        opacity: [0.6, 1],
        transform: ["translateY(6px)", "none"],
      },
      { duration: 0.22, ease: "easeOut" },
    );
    return () => animation.cancel();
  }, []);
  return ref;
}
