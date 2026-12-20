import { ScrollText } from "lucide-react";

/** Top-centre badge: "N on Santa's Nice List today". Pulses when N changes. */
export function NiceBadge({ count, top }: { count: number; top: string }) {
  return (
    <div
      className="absolute left-1/2 z-10 -translate-x-1/2 transition-[top] duration-[900ms] ease-in-out"
      style={{ top }}
    >
      <div
        key={count}
        className="badge-pulse flex items-center rounded-full border-[0.12cqw] border-line bg-white/92 text-ink shadow-[0_0.3cqw_1cqw_rgba(42,42,42,0.12)]"
        style={{ gap: "0.7cqw", padding: "0.6cqw 1.5cqw 0.6cqw 1.1cqw", fontSize: "1.4cqw" }}
      >
        <ScrollText className="text-grotto-red" strokeWidth={2} style={{ width: "1.8cqw", height: "1.8cqw" }} />
        <span className="font-ui font-medium">
          <b className="font-display font-semibold text-grotto-red" style={{ fontSize: "1.7cqw" }}>
            {count}
          </b>{" "}
          on Santa&apos;s Nice List today
        </span>
      </div>
    </div>
  );
}
