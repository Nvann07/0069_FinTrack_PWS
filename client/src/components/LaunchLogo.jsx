import { useEffect, useRef, useState } from "react";
import mark from "../../mark.svg";
import "../styles/launch.css";

const HOLD_MS = 550;
const MORPH_MS = 720;
const MAX_WAIT_MS = 900;
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

function findVisibleTargetLogo() {
  const logos = document.querySelectorAll(".logo");
  for (const logo of logos) {
    const style = getComputedStyle(logo);
    if (style.display === "none" || style.visibility === "hidden") continue;
    const rect = logo.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) return logo;
  }
  return null;
}

function getFilterValue(el) {
  const value = getComputedStyle(el).filter;
  return value && value !== "none" ? value : "invert(0)";
}

export function LaunchLogo() {
  const [visible, setVisible] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const backdropRef = useRef(null);
  const markRef = useRef(null);
  const textRef = useRef(null);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!visible) return;

    let cancelled = false;
    let hiddenTarget = null;
    let prevVisibility = "";
    let timerId;

    const finish = () => {
      if (hiddenTarget) {
        hiddenTarget.style.visibility = prevVisibility;
        hiddenTarget = null;
      }
      if (!cancelled) setVisible(false);
    };

    const startTime = performance.now();

    const runMorph = () => {
      if (cancelled) return;

      const root = rootRef.current;
      const backdrop = backdropRef.current;
      const markEl = markRef.current;
      const textEl = textRef.current;
      if (!root || !backdrop || !markEl || !textEl) return;

      const targetLogo = findVisibleTargetLogo();
      if (!targetLogo && performance.now() - startTime < MAX_WAIT_MS) {
        timerId = window.setTimeout(runMorph, 60);
        return;
      }

      root.classList.add("is-morphing");

      const backdropAnim = backdrop.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: MORPH_MS,
        easing: EASE,
        fill: "forwards",
      });

      if (!targetLogo) {
        markEl.animate(
          [
            { opacity: 1, transform: "scale(1)" },
            { opacity: 0, transform: "scale(1.06)" },
          ],
          { duration: MORPH_MS * 0.7, easing: EASE, fill: "forwards" },
        );
        textEl.animate(
          [
            { opacity: 1, transform: "translateY(0)" },
            { opacity: 0, transform: "translateY(6px)" },
          ],
          { duration: MORPH_MS * 0.7, easing: EASE, fill: "forwards" },
        );
        backdropAnim.onfinish = finish;
        return;
      }

      const targetImg = targetLogo.querySelector("img");
      const targetSpan = targetLogo.querySelector("span");
      const startMark = markEl.getBoundingClientRect();
      const startText = textEl.getBoundingClientRect();

      const applySharedLayer = (el, rect) => {
        el.style.position = "fixed";
        el.style.left = "0";
        el.style.top = "0";
        el.style.width = `${rect.width}px`;
        el.style.height = `${rect.height}px`;
        el.style.margin = "0";
        el.style.transformOrigin = "top left";
      };

      applySharedLayer(markEl, startMark);
      applySharedLayer(textEl, startText);

      // Hide real logo while the shared clone flies into place
      hiddenTarget = targetLogo;
      prevVisibility = targetLogo.style.visibility;
      targetLogo.style.visibility = "hidden";

      const anims = [backdropAnim];

      if (targetImg) {
        const endMark = targetImg.getBoundingClientRect();
        const scaleX = endMark.width / startMark.width;
        const scaleY = endMark.height / startMark.height;
        const startFilter = getFilterValue(markEl);
        const endFilter = getFilterValue(targetImg);

        anims.push(
          markEl.animate(
            [
              {
                transform: `translate3d(${startMark.left}px, ${startMark.top}px, 0) scale(1, 1)`,
                filter: startFilter,
              },
              {
                transform: `translate3d(${endMark.left}px, ${endMark.top}px, 0) scale(${scaleX}, ${scaleY})`,
                filter: endFilter,
              },
            ],
            { duration: MORPH_MS, easing: EASE, fill: "forwards" },
          ),
        );
      }

      if (targetSpan) {
        const spanStyle = getComputedStyle(targetSpan);
        const endText = targetSpan.getBoundingClientRect();
        const hasVisibleText =
          spanStyle.display !== "none" && endText.width > 0 && endText.height > 0;

        if (hasVisibleText) {
          const textScale = endText.height / startText.height;
          const startColor = getComputedStyle(textEl).color;
          const endColor = spanStyle.color;

          anims.push(
            textEl.animate(
              [
                {
                  transform: `translate3d(${startText.left}px, ${startText.top}px, 0) scale(1)`,
                  color: startColor,
                },
                {
                  transform: `translate3d(${endText.left}px, ${endText.top}px, 0) scale(${textScale})`,
                  color: endColor,
                },
              ],
              { duration: MORPH_MS, easing: EASE, fill: "forwards" },
            ),
          );
        } else {
          anims.push(
            textEl.animate(
              [
                {
                  transform: `translate3d(${startText.left}px, ${startText.top}px, 0) scale(1)`,
                  opacity: 1,
                },
                {
                  transform: `translate3d(${startText.left}px, ${startText.top - 8}px, 0) scale(0.88)`,
                  opacity: 0,
                },
              ],
              { duration: MORPH_MS * 0.55, easing: EASE, fill: "forwards" },
            ),
          );
        }
      }

      Promise.allSettled(anims.map((anim) => anim.finished)).then(finish);
    };

    timerId = window.setTimeout(runMorph, HOLD_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      if (hiddenTarget) {
        hiddenTarget.style.visibility = prevVisibility;
      }
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      ref={rootRef}
      className="launch-logo"
      aria-hidden="true"
      data-theme={localStorage.getItem("ft-theme")}
    >
      <div ref={backdropRef} className="launch-backdrop" />
      <div className="launch-stage">
        <img ref={markRef} className="launch-mark" src={mark} alt="" />
        <span ref={textRef} className="launch-word">
          FinTrack
        </span>
      </div>
    </div>
  );
}
