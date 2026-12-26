import { ARCS } from "@/lib/company";

/** App4Arc's mark: four arcs on a night-blue tile. `on` picks out one arc and dims the rest. */
export function Mark({ className, on, onPick }: { className?: string; on?: number; onPick?: (i: number) => void }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx={onPick ? 5 : 15} fill="#0b1440" />
      {ARCS.map((color, i) => {
        const r = 24.5 - i * 6;
        return <path key={color} d={`M${32 - r} 53V38.5a${r} ${r} 0 0 1 ${2 * r} 0V53`} fill="none" stroke={color} strokeWidth={4.4}
          opacity={on === undefined || on === i ? 1 : 0.22} onPointerEnter={onPick && (() => onPick(i))} />;
      })}
    </svg>
  );
}
