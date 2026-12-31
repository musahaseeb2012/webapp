/** A score out of ten: the number carries the value, the bar makes it scannable. */
export function ScoreMeter({ value }: { value: number }) {
  return (
    <span className="flex items-center gap-3">
      <span className="w-11 shrink-0 tabular-nums"><strong className="font-semibold">{value}</strong><span className="text-muted">/10</span></span>
      <span aria-hidden="true" className="h-1.5 w-full max-w-36 overflow-hidden rounded-r bg-line">
        <span className="gauge block h-full rounded-r bg-[#b9c4c8]" style={{ width: `${value * 10}%` }} />
      </span>
    </span>
  );
}
