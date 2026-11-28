/** Horizontal 0..1 level bar. */
export function LevelBar({ value, label, className = '' }: { value: number; label: string; className?: string }) {
  const pct = Math.round(Math.min(Math.max(value, 0), 1) * 100);
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className={`h-4 w-full overflow-hidden rounded-full bg-line ${className}`}
    >
      <div className="h-full rounded-full bg-haldi transition-[width] duration-100" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** dBFS -> 0..1 for a raw mic level bar (-80 dB empty, 0 dB full). */
export const dbToUnit = (db: number) => Math.min(Math.max((db + 80) / 80, 0), 1);
