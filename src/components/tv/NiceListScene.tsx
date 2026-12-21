import { SafeImage } from "@/components/SafeImage";
import type { NiceListRow } from "@/hooks/useCurrentVisit";
import { FitText } from "./FitText";

// Scene B: Santa's Nice List, written on the scroll. Sizes in cqw.

interface Props {
  rows: NiceListRow[];
  todayCount: number;
  arrival: number;
}

export function NiceListScene({ rows, todayCount, arrival }: Props) {
  // Only alongside names: under "Santa is getting ready…" it would read oddly.
  const more = rows.length > 0 ? Math.max(0, todayCount - rows.length) : 0;

  return (
    <div className="absolute inset-0">
      <SafeImage src="/img/tv-nice-list.webp" priority className="absolute inset-0 h-full w-full object-cover" />

      {/* The text area sits on the paper. */}
      <div className="absolute flex flex-col items-center" style={{ left: "30%", right: "30%", top: "17%", bottom: "16%" }}>
        <h2 className="font-script font-bold leading-none text-grotto-red" style={{ fontSize: "4.4cqw" }}>
          Santa&apos;s Nice List
        </h2>
        <div className="rounded-full bg-fairy" style={{ width: "7cqw", height: "0.3cqw", marginTop: "0.7cqw" }} />

        {rows.length === 0 ? (
          <p className="flex flex-1 items-center font-script font-bold text-muted" style={{ fontSize: "3.4cqw" }}>
            Santa is getting ready…
          </p>
        ) : (
          <ul key={arrival} className="mt-[0.8cqw] w-full">
            {rows.map((row, i) => (
              <li
                key={`${i}-${row.name}`}
                className="write-in flex items-center border-b-[0.12cqw] border-dashed border-[#8a6a45]/40"
                style={{ height: "4.35cqw", animationDelay: `${300 + i * 260}ms` }}
              >
                <span className="shrink-0 font-display font-semibold text-holly" style={{ fontSize: "2.7cqw", width: "4cqw" }}>
                  ✓
                </span>
                <FitText
                  measureKey={row.name}
                  max={3.1}
                  min={2.2}
                  className="h-full flex-1"
                  innerClassName={`font-display font-semibold leading-none ${row.latest ? "text-grotto-red" : "text-[#3d2c1e]"}`}
                >
                  {row.name}
                </FitText>
              </li>
            ))}
          </ul>
        )}

        {more > 0 && (
          <p className="mt-auto font-script font-bold leading-none text-[#7a5c3c]" style={{ fontSize: "2.6cqw" }}>
            …and {more} more today
          </p>
        )}
      </div>

      <div className="elf-bob absolute" style={{ left: "1.2cqw", bottom: "0.4cqw", width: "12cqw", animationDelay: "-1.4s" }}>
        <SafeImage src="/img/elf.webp" className="block h-auto w-full" />
      </div>
    </div>
  );
}
