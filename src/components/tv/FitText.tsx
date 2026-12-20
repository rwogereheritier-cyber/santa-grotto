"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

interface Props {
  /** Largest and smallest font size, in % of the TV stage width. */
  max: number;
  min: number;
  /** Also shrink to fit the box height (multi-line blocks). */
  fitHeight?: boolean;
  /** Changes whenever the text changes, so it is measured again. */
  measureKey: string;
  className?: string;
  innerClassName?: string;
  children: ReactNode;
}

/**
 * Text that starts at `max` and shrinks until it fits its box, never below
 * `min`. Sizes are relative to the 16:9 stage ([data-stage]), so 1080p and 4K
 * look identical. Uses layout sizes (offsetWidth), so animations that scale
 * the text don't confuse the measurement.
 */
export function FitText({ max, min, fitHeight = false, measureKey, className = "", innerClassName = "", children }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const text = textRef.current;
    if (!box || !text) return;
    const stage = box.closest<HTMLElement>("[data-stage]");

    const fit = () => {
      const unit = (stage?.clientWidth || window.innerWidth) / 100;
      const fits = (px: number) => {
        text.style.fontSize = `${px}px`;
        return (
          text.offsetWidth <= box.clientWidth + 0.5 &&
          (!fitHeight || text.offsetHeight <= box.clientHeight + 0.5)
        );
      };
      let lo = min * unit;
      let hi = max * unit;
      if (fits(hi)) return;
      for (let i = 0; i < 14; i++) {
        const mid = (lo + hi) / 2;
        if (fits(mid)) lo = mid;
        else hi = mid;
      }
      text.style.fontSize = `${Math.floor(lo * 10) / 10}px`;
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    if (stage) observer.observe(stage);
    // Web fonts may arrive after first paint and change the width.
    document.fonts?.ready.then(fit).catch(() => {});
    document.fonts?.addEventListener?.("loadingdone", fit);
    return () => {
      observer.disconnect();
      document.fonts?.removeEventListener?.("loadingdone", fit);
    };
  }, [measureKey, max, min, fitHeight]);

  return (
    <div ref={boxRef} className={`flex min-w-0 items-center overflow-visible ${className}`}>
      <div ref={textRef} className={`inline-block whitespace-nowrap ${innerClassName}`} style={{ fontSize: `${max}cqw` }}>
        {children}
      </div>
    </div>
  );
}
