import { difficulties } from "@/lib/schema";

export function Difficulty({ level }: { level: (typeof difficulties)[number] }) {
  const filled = difficulties.indexOf(level) + 1;
  return (
    <span className="inline-flex items-center gap-2">
      <span className="flex gap-1" aria-hidden="true">
        {difficulties.map((name, i) => (
          <span key={name} className={`h-3 w-1.5 -skew-x-12 rounded-[1px] ${i < filled ? "bg-ink" : "bg-line"}`} />
        ))}
      </span>
      {level}
    </span>
  );
}
