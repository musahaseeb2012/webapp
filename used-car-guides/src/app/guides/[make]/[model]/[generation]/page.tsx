import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/ad-slot";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { CarImage } from "@/components/car-image";
import { DiyCard } from "@/components/diy-card";
import { EstimateNote } from "@/components/estimate-note";
import { GearPicks } from "@/components/gear-picks";
import { InspectionList } from "@/components/inspection-list";
import { JsonLd } from "@/components/json-ld";
import { Prose } from "@/components/prose";
import { ScoreMeter } from "@/components/score-meter";
import { SectionNav } from "@/components/section-nav";
import { VerdictTag } from "@/components/verdict-tag";
import { getCars, getDiyGuides } from "@/lib/content";
import { annualFuel, annualTotal } from "@/lib/costs";
import { date, money, moneyRange, yearRange } from "@/lib/format";
import { articleLd, pageMetadata } from "@/lib/seo";
import { site } from "@/lib/site";

type Props = { params: Promise<{ make: string; model: string; generation: string }> };
export const dynamicParams = false;
export const generateStaticParams = () =>
  getCars().map((c) => ({ make: c.makeSlug, model: c.modelSlug, generation: c.generationSlug }));

async function load(params: Props["params"]) {
  const { make, model, generation } = await params;
  return getCars().find((c) => c.href === `/guides/${make}/${model}/${generation}`) ?? notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const car = await load(params);
  return pageMetadata({
    title: `${car.name} ${car.generation} buying guide (${yearRange(car.years)})`,
    description: car.summary,
    path: car.href,
    article: car,
  });
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-t border-line pt-9">
      <h2 id={id} className="heading mb-6">{title}</h2>
      {children}
    </section>
  );
}

export default async function BuyingGuidePage({ params }: Props) {
  const car = await load(params);
  const related = getDiyGuides().filter((d) => d.relatedCars.includes(car.slug)).slice(0, 4);
  const rivals = getCars()
    .filter((c) => c.slug !== car.slug)
    .sort((a, b) => Math.abs(a.costs.price[0] - car.costs.price[0]) - Math.abs(b.costs.price[0] - car.costs.price[0]))
    .slice(0, 2);
  const { milesPerYear, [car.fuel]: fuelPrice } = site.fuelDefaults;

  const sections = [
    { id: "overview", label: "Overview" },
    { id: "best", label: "Best years and engines" },
    { id: "issues", label: "Common issues" },
    { id: "inspect", label: "What to inspect" },
    { id: "costs", label: "Ownership costs" },
    { id: "pros-cons", label: "Pros and cons" },
    ...car.extra.map((s) => ({ id: s.id, label: s.heading })),
    { id: "recommendation", label: "Final recommendation" },
  ];

  return (
    <article>
      <JsonLd
        data={articleLd({
          title: car.title, description: car.summary, path: car.href, published: car.published, updated: car.updated,
          image: car.image?.src,
          about: { "@type": "Car", name: `${car.name} ${car.generation}`, brand: { "@type": "Brand", name: car.make }, model: car.model },
        })}
      />

      <div className="relative bg-panel">
        <div className="relative aspect-video max-h-[70vh] w-full md:aspect-[21/9]">
          <CarImage car={car} sizes="100vw" priority arrive className="object-[50%_70%]" />
        </div>
      </div>
      <p className="wrap pt-3 text-xs text-muted">
        {car.image ? car.image.credit : "Placeholder illustration. It shows the body style, not the exact model."}
      </p>

      <header className="wrap pt-8 pb-14">
        <Breadcrumbs
          items={[
            { label: "Buying guides", href: "/guides" },
            { label: car.make, href: `/guides/${car.makeSlug}` },
            { label: car.model, href: `/guides/${car.makeSlug}/${car.modelSlug}` },
            { label: car.generation, href: car.href },
          ]}
        />
        <div className="mt-5 grid gap-x-16 gap-y-9 lg:grid-cols-[1.55fr_1fr] lg:items-end">
          <div>
            <h1 className="display">{car.title}</h1>
            <p className="mt-6 max-w-2xl text-xl text-muted">{car.summary}</p>
            <p className="mt-4 text-sm text-muted">Model years {yearRange(car.years)}. Updated <time dateTime={car.updated}>{date(car.updated)}</time></p>
          </div>
          <div className="rounded-md bg-panel p-6">
            <p className="text-sm text-muted">The one to look for</p>
            <p className="mt-1.5 text-xl leading-snug font-semibold">{car.verdict}</p>
            <dl className="mt-5 grid grid-cols-[7.5rem_1fr] gap-y-2 border-t border-line pt-5 text-[0.95rem]">
              <dt className="text-muted">Reliability</dt><dd><ScoreMeter value={car.scores.reliability} /></dd>
              <dt className="text-muted">Maintenance</dt><dd><ScoreMeter value={car.scores.maintenance} /></dd>
              <dt className="text-muted">Performance</dt><dd><ScoreMeter value={car.scores.performance} /></dd>
              <dt className="text-muted">Practicality</dt><dd><ScoreMeter value={car.scores.practicality} /></dd>
              <dt className="text-muted">Est. price</dt><dd className="tabular-nums">{moneyRange(car.costs.price)}</dd>
            </dl>
            <p className="mt-4 text-sm text-muted">Scores and prices are <Link href="/about#estimates" className="link">sample estimates</Link>.</p>
          </div>
        </div>
      </header>

      <div className="wrap grid gap-x-16 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <SectionNav sections={sections} />
        <div className="space-y-16">
          <Section id="overview" title="Overview"><Prose html={car.overview} /></Section>

          <Section id="best" title="Best years and engines to buy">
            <Prose html={car.yearsAndEngines} />
            {[
              { heading: "By year", items: car.bestYears.map((y) => ({ ...y, name: y.years, detail: "" })) },
              { heading: "By engine", items: car.engines.map((e) => ({ ...e, detail: e.years })) },
            ].map((group) => (
              <div key={group.heading} className="mt-10">
                <h3 className="text-xl">{group.heading}</h3>
                <ul className="mt-3 border-t border-line">
                  {group.items.map((item) => (
                    <li key={item.name} className="grid gap-x-6 gap-y-1.5 border-b border-line py-4 sm:grid-cols-[13rem_7rem_1fr]">
                      <span className="font-semibold tabular-nums">
                        {item.name}{item.detail && <span className="block text-sm font-normal text-muted">{item.detail}</span>}
                      </span>
                      <VerdictTag value={item.verdict} />
                      <span className="text-[0.95rem] text-muted">{item.note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </Section>

          <Section id="issues" title="Common issues">
            <div className="space-y-4">
              {car.issues.map((issue) => (
                <div key={issue.title} className="rounded-md bg-panel p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                    <h3 className="text-xl">{issue.title}</h3>
                    <VerdictTag value={issue.severity} />
                  </div>
                  <p className="mt-1 text-sm text-muted">Affects: {issue.affects}</p>
                  <p className="mt-3 max-w-2xl">{issue.detail}</p>
                  {issue.repair && <p className="mt-3 text-sm text-muted">Sample repair estimate: <span className="text-ink tabular-nums">{moneyRange(issue.repair)}</span></p>}
                </div>
              ))}
            </div>
            <p className="mt-6 max-w-2xl text-sm text-muted">
              Recalls are repaired free of charge. Enter the car&rsquo;s VIN at{" "}
              <a href="https://www.nhtsa.gov/recalls" className="link">nhtsa.gov/recalls</a> to see which are still open.
            </p>
          </Section>

          <AdSlot id="guide-middle" />

          <Section id="inspect" title="What to inspect before buying">
            <InspectionList items={car.inspect} />
            <p className="mt-6 max-w-2xl text-muted">
              New to this? Start with our <Link href="/diy/pre-purchase-inspection" className="link text-ink">general inspection guide</Link>, then pay a specialist to check the car you choose.
            </p>
          </Section>

          <Section id="costs" title="Estimated ownership costs">
            <table className="w-full max-w-2xl tabular-nums">
              <caption className="sr-only">Estimated yearly running costs</caption>
              <thead className="sr-only"><tr><th scope="col">Item</th><th scope="col">Estimate per year</th></tr></thead>
              <tbody className="[&_td]:py-3.5 [&_td]:text-right [&_td]:align-top [&_th]:py-3.5 [&_th]:pr-4 [&_th]:text-left [&_th]:font-normal [&_tr]:border-b [&_tr]:border-line">
                <tr><th scope="row">Servicing</th><td>{moneyRange(car.costs.servicing)}</td></tr>
                <tr><th scope="row">Insurance</th><td>{moneyRange(car.costs.insurance)}</td></tr>
                <tr>
                  <th scope="row">Fuel<span className="block text-sm text-muted">{milesPerYear.toLocaleString("en-US")} miles, {car.fuel} at ${fuelPrice.toFixed(2)}</span></th>
                  <td>{money(annualFuel(car))}</td>
                </tr>
                <tr><th scope="row">Repair fund</th><td>{moneyRange(car.costs.repairs)}</td></tr>
                <tr className="text-lg [&_td]:font-semibold [&_th]:font-semibold"><th scope="row">Total per year</th><td>{moneyRange(annualTotal(car))}</td></tr>
              </tbody>
            </table>
            <p className="mt-5 max-w-2xl text-sm text-muted">
              Fuel uses the EPA combined rating of <a href={car.mpg.url} className="link">{car.mpg.combined} mpg for the {car.mpg.version}</a>.{" "}
              <Link href="/ownership-costs" className="link">Change the miles and fuel price</Link>
            </p>
            <div className="mt-3"><EstimateNote>Servicing, insurance and repair figures are illustrative. Get your own quotes.</EstimateNote></div>
          </Section>

          <Section id="pros-cons" title="Pros and cons">
            <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
              {[
                { heading: "Pros", items: car.pros, color: "text-good", icon: "M8 3v10M3 8h10" },
                { heading: "Cons", items: car.cons, color: "text-poor", icon: "M3 8h10" },
              ].map((side) => (
                <div key={side.heading}>
                  <h3 className="text-xl">{side.heading}</h3>
                  <ul className="mt-3 space-y-3">
                    {side.items.map((item) => (
                      <li key={item} className="flex gap-3">
                        <svg viewBox="0 0 16 16" className={`mt-1 size-4 shrink-0 ${side.color}`} stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d={side.icon} /></svg>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Section>

          {car.extra.map((s) => <Section key={s.id} id={s.id} title={s.heading}><Prose html={s.html} /></Section>)}

          <Section id="recommendation" title="Final recommendation">
            <Prose html={car.recommendation} className="text-[1.375rem]!" />
            <Link href={`/compare?cars=${[car, ...rivals].map((c) => c.slug).join(",")}`} className="button mt-8 h-auto py-2.5 text-center whitespace-normal!">
              Compare with the {rivals.map((r) => r.name).join(" and ")}
            </Link>
          </Section>

          <GearPicks products={car.products} />

          {car.sources.length > 0 && (
            <section aria-labelledby="sources">
              <h2 id="sources" className="text-lg">Sources and further reading</h2>
              <ul className="mt-3 space-y-2 text-[0.95rem] text-muted">
                {car.sources.map((s) => <li key={s.url}><a href={s.url} className="link">{s.label}</a></li>)}
              </ul>
            </section>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related" className="wrap pt-20">
          <h2 id="related" className="heading">Jobs you can do on this car</h2>
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((guide) => <DiyCard key={guide.slug} guide={guide} />)}
          </div>
        </section>
      )}
    </article>
  );
}
