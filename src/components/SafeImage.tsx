"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  src: string;
  className?: string;
  /** Load straight away (above the fold). */
  priority?: boolean;
}

/**
 * A decorative image that simply disappears if it can't load, so whatever is
 * behind it (a soft cream background) shows instead. Never a broken-image icon.
 */
export function SafeImage({ src, className = "", priority = false }: Props) {
  const [state, setState] = useState<"loading" | "loaded" | "missing">("loading");
  const ref = useRef<HTMLImageElement>(null);

  // The image may finish (or fail) before React hydrates and attaches handlers.
  useEffect(() => {
    const img = ref.current;
    if (!img?.complete) return;
    const t = setTimeout(() => setState(img.naturalWidth > 0 ? "loaded" : "missing"), 0);
    return () => clearTimeout(t);
  }, []);

  if (state === "missing") return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element -- decorative; we need onError to hide it
    <img
      ref={ref}
      src={src}
      alt=""
      aria-hidden="true"
      draggable={false}
      decoding="async"
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      onLoad={() => setState("loaded")}
      onError={() => setState("missing")}
      className={`transition-opacity duration-500 ${state === "loaded" ? "opacity-100" : "opacity-0"} ${className}`}
    />
  );
}
