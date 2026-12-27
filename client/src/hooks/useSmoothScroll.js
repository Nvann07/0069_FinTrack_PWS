import { useEffect, useRef } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

export function useSmoothScroll(pathname) {
  const scroll = useRef(null);
  useEffect(() => {
    const media = matchMedia(
      "(prefers-reduced-motion: no-preference) and (any-pointer: fine)",
    );
    function configure() {
      scroll.current?.destroy();
      scroll.current = media.matches
        ? new Lenis({
            autoRaf: true,
            lerp: 0.16,
            prevent: (el) =>
              el.matches(
                "aside, .shade, .wallet-panel, .profile-popover, select, input",
              ),
            virtualScroll: () => !document.querySelector(".shade, aside.open"),
          })
        : null;
    }
    configure();
    media.addEventListener("change", configure);
    return () => {
      media.removeEventListener("change", configure);
      scroll.current?.destroy();
      scroll.current = null;
    };
  }, []);
  useEffect(() => {
    if (scroll.current) scroll.current.scrollTo(0, { immediate: true });
    else window.scrollTo(0, 0);
  }, [pathname]);
}
