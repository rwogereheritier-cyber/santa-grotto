"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  kind: "santa" | "holly";
  className?: string;
}

/**
 * The 3D Santa / holly PNG from /public/img. Until the file exists (or if it
 * fails to load) a neat neutral placeholder shows instead: never a broken image.
 */
export function BrandImage({ kind, className = "" }: Props) {
  const [state, setState] = useState<"loading" | "loaded" | "missing">("loading");
  const imgRef = useRef<HTMLImageElement>(null);

  // The image may finish loading before React hydrates and attaches onLoad.
  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete) {
      const next = img.naturalWidth > 0 ? "loaded" : "missing";
      const t = setTimeout(() => setState(next), 0);
      return () => clearTimeout(t);
    }
  }, []);

  return (
    <div className={`relative shrink-0 ${className}`} aria-hidden="true">
      {state !== "loaded" && (
        <div className="absolute inset-0 rounded-[24px] border-2 border-dashed border-line bg-marshmallow" />
      )}
      {state !== "missing" && (
        // eslint-disable-next-line @next/next/no-img-element -- tiny local PNG; we need onError
        <img
          ref={imgRef}
          src={`/img/${kind}.png`}
          alt=""
          draggable={false}
          onLoad={() => setState("loaded")}
          onError={() => setState("missing")}
          className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-300 ${
            state === "loaded" ? "opacity-100" : "opacity-0"
          }`}
        />
      )}
    </div>
  );
}
