import Link from "next/link";

export function EstimateNote({ children }: { children?: React.ReactNode }) {
  return (
    <p className="max-w-2xl text-sm text-muted">
      <strong className="font-semibold text-ink">Sample estimates.</strong>{" "}
      {children ?? "Dollar figures and scores are illustrative, not quotes or survey data."}{" "}
      <Link href="/about#estimates" className="link">How we estimate</Link>
    </p>
  );
}
