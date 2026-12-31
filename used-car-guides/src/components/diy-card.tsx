import Link from "next/link";
import type { DiyGuide } from "@/lib/content";
import { timeRange } from "@/lib/format";
import { Difficulty } from "./difficulty";

export function DiyCard({ guide, headingLevel: Heading = "h3" }: { guide: DiyGuide; headingLevel?: "h2" | "h3" }) {
  return (
    <article className="park group relative flex h-full flex-col rounded-md bg-panel p-6 hover:bg-raised">
      <Heading className="text-xl">
        <Link href={guide.href} className="after:absolute after:inset-0">{guide.title}</Link>
      </Heading>
      <p className="mt-2.5 mb-6 text-[0.95rem] text-muted">{guide.summary}</p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line pt-4 text-sm">
        <Difficulty level={guide.difficulty} />
        <span className="tabular-nums">{timeRange(guide.time)}</span>
      </div>
    </article>
  );
}
