import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { Search, type SearchEntry } from "@/components/search";
import { getCars, getDiyGuides } from "@/lib/content";
import { modelBodyLabel, yearsText } from "@/lib/model-row";
import { getBrands } from "@/lib/models";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...pageMetadata({ title: "Search", description: "Search buying guides and DIY guides.", path: "/search" }),
  robots: { index: false, follow: true },
};

export default function SearchPage() {
  const entries: SearchEntry[] = [
    ...getCars().map((car) => {
      const years = Array.from({ length: car.years[1] - car.years[0] + 1 }, (_, i) => car.years[0] + i);
      return {
        title: car.title, href: car.href, kind: "Buying guide", summary: car.summary,
        keywords: [car.name, car.generation, ...years, ...car.bodyTypes, ...car.engines.flatMap((e) => [e.name, e.type]), ...car.issues.map((i) => i.title)].join(" "),
      };
    }),
    ...getDiyGuides().map((d) => ({
      title: d.title, href: d.href, kind: "DIY guide", summary: d.summary,
      keywords: [d.category, d.difficulty, d.appliesTo, ...d.parts, ...d.tools, "diy how to"].join(" "),
    })),
    ...getBrands().flatMap((b) => b.models.map((m) => ({
      title: `${b.name} ${m.name}`, href: `/models/${b.slug}#${m.slug}`, kind: "Model",
      summary: `${modelBodyLabel[m.body]}, sold ${yearsText(m.years)}.`, keywords: m.electric ? "electric" : "",
    }))),
  ];
  return (
    <>
      <PageHeader title="Search" intro="Look for a car, a fault or a job." crumbs={[{ label: "Search", href: "/search" }]} />
      <div className="wrap">
        <Suspense><Search entries={entries} suggestions={["Oil consumption", "Recall", "Wagon", "Brake pads", "Hybrid"]} /></Suspense>
      </div>
    </>
  );
}
