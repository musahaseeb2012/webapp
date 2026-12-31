import type { Metadata } from "next";
import Link from "next/link";
import { AdSlot } from "@/components/ad-slot";
import { CarImage } from "@/components/car-image";
import { DiyCard } from "@/components/diy-card";
import { EstimateNote } from "@/components/estimate-note";
import { JsonLd } from "@/components/json-ld";
import { ScoreMeter } from "@/components/score-meter";
import { getCars, getDiyGuides, getMakes } from "@/lib/content";
import { LAST_YEAR, soldIn } from "@/lib/model-row";
import { getBrands } from "@/lib/models";
import { annualTotal } from "@/lib/costs";
import { budgetOptions } from "@/lib/filters";
import { bodyLabel, date, money, moneyRange, yearRange } from "@/lib/format";
import { bodyTypes } from "@/lib/schema";
import { pageMetadata, websiteLd } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  ...pageMetadata({ title: `${site.name}: used car buying and DIY guides`, description: site.description, path: "/" }),
  title: { absolute: `${site.name}: used car buying and DIY guides` },
};

export default function Home() {
  const cars = getCars();
  const diy = getDiyGuides();
  const makes = getMakes();
  const brands = getBrands();
  const models = brands.flatMap((b) => b.models);
  const featured = cars.filter((c) => c.featured).sort((a, b) => a.order - b.order);
  const [cover = cars[0], lead, ...others] = featured;
  const latest = [
    ...cars.map((c) => ({ title: c.title, href: c.href, kind: "Buying guide", updated: c.updated })),
    ...diy.map((d) => ({ title: d.title, href: d.href, kind: "DIY guide", updated: d.updated })),
  ].sort((a, b) => b.updated.localeCompare(a.updated)).slice(0, 6);
  const compared = featured.slice(1, 4);
  const usedBodies = bodyTypes.filter((b) => cars.some((c) => c.bodyTypes.includes(b)));

  return (
    <>
      <JsonLd data={websiteLd} />

      <section aria-labelledby="cover-title" className="relative overflow-hidden bg-panel">
        <div className="relative aspect-video md:absolute md:inset-0 md:aspect-auto">
          <CarImage car={cover} sizes="100vw" priority decorative arrive className="object-[50%_20%]" />
        </div>
        <div className="wrap relative flex flex-col pt-7 pb-9 md:h-[min(47vw,44rem)] md:min-h-[32rem] md:justify-between md:pt-12 md:pb-10">
          <h1 id="cover-title" className="display max-w-5xl">The used car you&rsquo;ll still like in year three</h1>
          <div className="mt-5 flex flex-col gap-5 md:mt-0 md:flex-row md:items-end md:justify-between md:gap-10">
            <p className="max-w-lg text-lg">
              Which version to buy, what breaks, what it costs, and how to look after it yourself.
            </p>
            <Link href={cover.href} className="group shrink-0">
              <span className="block text-sm text-muted">On the cover</span>
              <span className="link text-lg font-semibold">{cover.name} {cover.generation} buying guide</span>
            </Link>
          </div>
        </div>
      </section>

      <section aria-label="Find a guide" className="border-b border-line bg-panel">
        <div className="wrap grid gap-6 py-7 lg:grid-cols-[1fr_1.7fr] lg:gap-10">
          <form action="/search" role="search">
            <label htmlFor="home-search" className="text-sm text-muted">Search every guide</label>
            <div className="mt-1.5 flex gap-2.5">
              <input id="home-search" name="q" type="search" placeholder="Car, fault or job" className="field" />
              <button className="button button-quiet">Search</button>
            </div>
          </form>
          <form action="/guides" aria-label="Find a car" className="grid grid-cols-2 items-end gap-2.5 sm:grid-cols-[1fr_1fr_1fr_auto]">
            <label className="min-w-0 text-sm text-muted">Brand
              <select name="brand" className="field select mt-1.5">
                <option value="">Any brand</option>
                {makes.map((m) => <option key={m.slug} value={m.slug}>{m.name}</option>)}
              </select>
            </label>
            <label className="min-w-0 text-sm text-muted">Budget
              <select name="budget" className="field select mt-1.5">
                <option value="">Any budget</option>
                {budgetOptions.map((b) => <option key={b} value={b}>Up to {money(b)}</option>)}
              </select>
            </label>
            <label className="min-w-0 text-sm text-muted">Body type
              <select name="body" className="field select mt-1.5">
                <option value="">Any body</option>
                {usedBodies.map((b) => <option key={b} value={b}>{bodyLabel(b)}</option>)}
              </select>
            </label>
            <button className="button">Find a car</button>
          </form>
        </div>
      </section>

      {lead && (
        <section aria-labelledby="featured" className="wrap pt-16 md:pt-24">
          <h2 id="featured" className="heading">Featured cars</h2>
          <div className="mt-8 grid gap-x-10 gap-y-10 lg:grid-cols-[1.45fr_1fr]">
            <article className="group relative">
              <div className="relative aspect-video overflow-hidden rounded-md bg-panel">
                <CarImage car={lead} sizes="(min-width: 1024px) 60vw, 100vw" decorative />
              </div>
              <h3 className="mt-5 text-2xl md:text-3xl">
                <Link href={lead.href} className="after:absolute after:inset-0 group-hover:underline group-hover:decoration-lamp group-hover:underline-offset-4">{lead.title}</Link>
              </h3>
              <p className="mt-2.5 max-w-2xl text-lg text-muted">{lead.summary}</p>
              <p className="mt-3">Look for: {lead.verdict}</p>
            </article>
            <div className="divide-y divide-line">
              {others.slice(0, 3).map((car) => (
                <article key={car.slug} className="group relative grid grid-cols-[8.5rem_1fr] gap-5 py-6 first:pt-0 last:pb-0 sm:grid-cols-[12rem_1fr]">
                  <div className="relative aspect-[4/3] self-start overflow-hidden rounded-md bg-panel">
                    <CarImage car={car} sizes="12rem" decorative />
                  </div>
                  <div>
                    <h3 className="text-lg">
                      <Link href={car.href} className="after:absolute after:inset-0 group-hover:underline group-hover:decoration-lamp group-hover:underline-offset-4">{car.title}</Link>
                    </h3>
                    <p className="mt-2 text-sm text-muted tabular-nums">{yearRange(car.years)}, est. {moneyRange(car.costs.price)}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <section aria-labelledby="brands" className="wrap pt-20 md:pt-28">
        <h2 id="brands" className="heading">Popular brands</h2>
        <ul className="mt-7 border-t border-line">
          {makes.map((make) => (
            <li key={make.slug} className="grid gap-x-8 gap-y-1 border-b border-line py-5 md:grid-cols-[1fr_1.4fr] md:items-baseline">
              <Link href={`/guides/${make.slug}`} className="text-3xl font-semibold tracking-tight [font-stretch:120%] hover:text-lamp md:text-4xl">{make.name}</Link>
              <ul className="flex flex-wrap gap-x-6 text-muted">
                {make.cars.map((car) => (
                  <li key={car.slug}>
                    <Link href={car.href} className="inline-block py-1.5 hover:text-ink">{car.model} {car.generation}</Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="models" className="wrap pt-20 md:pt-28">
        <div className="rounded-md bg-panel p-6 md:p-10">
          <h2 id="models" className="heading">Every model up to {LAST_YEAR}</h2>
          <p className="mt-3 max-w-2xl text-lg text-muted">
            {models.length} models from {brands.length} brands, with the years each was sold. {models.filter((m) => soldIn(m, LAST_YEAR)).length} are offered for {LAST_YEAR}.
          </p>
          <ul className="mt-6 flex flex-wrap gap-x-6">
            {brands.map((b) => <li key={b.slug}><Link href={`/models/${b.slug}`} className="inline-block py-1.5 hover:text-lamp">{b.name}</Link></li>)}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={`/models?year=${LAST_YEAR}`} className="button">See {LAST_YEAR} models</Link>
            <Link href="/models" className="button button-quiet">Browse all years</Link>
          </div>
        </div>
      </section>

      <AdSlot id="home-middle" />

      <section aria-labelledby="diy" className="wrap pt-20 md:pt-28">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h2 id="diy" className="heading">Do it yourself this weekend</h2>
          <Link href="/diy" className="link">All DIY guides</Link>
        </div>
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {diy.filter((d) => d.featured).slice(0, 4).map((guide) => <DiyCard key={guide.slug} guide={guide} />)}
        </div>
      </section>

      <div className="wrap grid gap-x-16 gap-y-20 pt-20 md:pt-28 lg:grid-cols-[1.3fr_1fr]">
        <section aria-labelledby="latest">
          <h2 id="latest" className="heading">Latest guides</h2>
          <ul className="mt-6 border-t border-line">
            {latest.map((item) => (
              <li key={item.href} className="group relative border-b border-line py-4">
                <h3 className="text-lg">
                  <Link href={item.href} className="after:absolute after:inset-0 group-hover:underline group-hover:decoration-lamp group-hover:underline-offset-4">{item.title}</Link>
                </h3>
                <p className="mt-0.5 text-sm text-muted">{item.kind}, updated {date(item.updated)}</p>
              </li>
            ))}
          </ul>
        </section>

        {compared.length > 1 && (
          <section aria-labelledby="compare">
            <h2 id="compare" className="heading">Put them side by side</h2>
            <div className="mt-6 rounded-md bg-panel p-6">
              <ul className="divide-y divide-line">
                {compared.map((car) => (
                  <li key={car.slug} className="py-4 first:pt-0">
                    <h3>{car.name} <span className="font-normal text-muted">{car.generation}</span></h3>
                    <dl className="mt-2 grid grid-cols-[7.5rem_1fr] gap-y-1 text-[0.95rem]">
                      <dt className="text-muted">Reliability</dt><dd><ScoreMeter value={car.scores.reliability} /></dd>
                      <dt className="text-muted">Cost per year</dt><dd className="tabular-nums">{moneyRange(annualTotal(car))}</dd>
                    </dl>
                  </li>
                ))}
              </ul>
              <Link href={`/compare?cars=${compared.map((c) => c.slug).join(",")}`} className="button button-quiet mt-2 w-full">Compare these cars</Link>
            </div>
            <div className="mt-4"><EstimateNote /></div>
          </section>
        )}
      </div>
    </>
  );
}
