import type { Metadata } from "next";
import { Suspense } from "react";
import { CompareTool, CompareView } from "@/components/compare-tool";
import { EstimateNote } from "@/components/estimate-note";
import { PageHeader } from "@/components/page-header";
import { getCars, toSummary } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Compare used cars",
  description: "Compare up to three used cars on reliability, fuel economy, maintenance costs, performance and practicality.",
  path: "/compare",
});

export default function ComparePage() {
  const cars = getCars();
  const defaults = cars.filter((c) => c.featured).sort((a, b) => a.order - b.order).slice(1, 4).map((c) => c.slug);
  const summaries = cars.map(toSummary);
  return (
    <>
      <PageHeader title="Compare cars" intro="Pick up to three. The address updates as you choose, so you can share the result." crumbs={[{ label: "Compare", href: "/compare" }]} />
      <div className="wrap">
        <Suspense fallback={<CompareView cars={summaries} selected={defaults} />}>
          <CompareTool cars={summaries} defaults={defaults} />
        </Suspense>
        <div className="mt-12"><EstimateNote>Scores and dollar figures are illustrative. Fuel economy is the EPA combined rating for the version named.</EstimateNote></div>
      </div>
    </>
  );
}
