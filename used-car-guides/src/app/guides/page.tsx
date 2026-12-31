import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EstimateNote } from "@/components/estimate-note";
import { GuideBrowser, GuideBrowserView } from "@/components/guide-browser";
import { PageHeader } from "@/components/page-header";
import { getCars, getMakes, getYears, toSummary } from "@/lib/content";
import { readFilters } from "@/lib/filters";
import { yearRange } from "@/lib/format";
import { bodyTypes, engineTypes } from "@/lib/schema";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Used car buying guides",
  description: "Filter used car buying guides by brand, budget, body type, engine, reliability and model year.",
  path: "/guides",
});

export default function GuidesPage() {
  const cars = getCars();
  const makes = getMakes();
  const years = getYears();
  const props = {
    cars: cars.map(toSummary),
    options: {
      brands: makes.map(({ slug, name }) => ({ slug, name })),
      bodies: bodyTypes.filter((b) => cars.some((c) => c.bodyTypes.includes(b))),
      engines: engineTypes.filter((t) => cars.some((c) => c.engines.some((e) => e.type === t))),
      years,
    },
  };

  return (
    <>
      <PageHeader title="Buying guides" intro="Each guide covers one generation: the years and engines to choose, the faults to expect and what it costs to run." crumbs={[{ label: "Buying guides", href: "/guides" }]} />
      <div className="wrap">
        {/* The fallback is the full unfiltered list, so the page is complete without JavaScript. */}
        <Suspense fallback={<GuideBrowserView {...props} filters={readFilters(new URLSearchParams())} />}>
          <GuideBrowser {...props} />
        </Suspense>
        <div className="mt-12"><EstimateNote>Budget uses the low end of each estimated price range, and reliability is an editorial sample score.</EstimateNote></div>
      </div>

      <section aria-labelledby="tree" className="wrap pt-20">
        <h2 id="tree" className="heading">Browse by make and model</h2>
        <div className="mt-7 grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-5">
          {makes.map((make) => (
            <div key={make.slug}>
              <h3 className="text-lg"><Link href={`/guides/${make.slug}`} className="link">{make.name}</Link></h3>
              <ul className="mt-2 text-[0.95rem] text-muted">
                {make.cars.map((car) => (
                  <li key={car.slug}><Link href={car.href} className="block py-1.5 hover:text-ink">{car.model} {car.generation}, {yearRange(car.years)}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="years" className="wrap pt-16">
        <h2 id="years" className="heading">Browse by model year</h2>
        <ul className="mt-6 flex flex-wrap gap-2.5">
          {years.map((year) => (
            <li key={year}><Link href={`/guides/year/${year}`} className="button button-quiet px-4 font-normal tabular-nums">{year}</Link></li>
          ))}
        </ul>
      </section>
    </>
  );
}
