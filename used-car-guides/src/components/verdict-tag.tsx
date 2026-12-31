import type { Severity, Verdict } from "@/lib/schema";

const styles: Record<Verdict | Severity, { label: string; color: string; icon: string }> = {
  best: { label: "Best buy", color: "text-good", icon: "M2.5 8.5 6 12l7.5-8" },
  good: { label: "Good", color: "text-good", icon: "M2.5 8.5 6 12l7.5-8" },
  caution: { label: "Be careful", color: "text-fair", icon: "M8 2v7.5M8 13.2v.3" },
  avoid: { label: "Avoid", color: "text-poor", icon: "m3 3 10 10M13 3 3 13" },
  minor: { label: "Minor", color: "text-muted", icon: "M3 8h10" },
  moderate: { label: "Moderate", color: "text-fair", icon: "M8 2v7.5M8 13.2v.3" },
  serious: { label: "Serious", color: "text-poor", icon: "M8 2v7.5M8 13.2v.3" },
};

export function VerdictTag({ value }: { value: Verdict | Severity }) {
  const { label, color, icon } = styles[value];
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap ${color}`}>
      <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={icon} />
      </svg>
      {label}
    </span>
  );
}
