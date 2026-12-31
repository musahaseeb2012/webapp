import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/ad-slot";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Difficulty } from "@/components/difficulty";
import { GearPicks } from "@/components/gear-picks";
import { InspectionList } from "@/components/inspection-list";
import { JsonLd } from "@/components/json-ld";
import { Prose } from "@/components/prose";
import { getCars, getDiyGuides } from "@/lib/content";
import { date, timeRange } from "@/lib/format";
import { absolute, articleLd, pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => getDiyGuides().map(({ slug }) => ({ slug }));

async function load(params: Props["params"]) {
  const { slug } = await params;
  return getDiyGuides().find((g) => g.slug === slug) ?? notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const guide = await load(params);
  return pageMetadata({ title: guide.title, description: guide.summary, path: guide.href, article: guide });
}

export default async function DiyGuidePage({ params }: Props) {
  const guide = await load(params);
  const cars = getCars().filter((c) => guide.relatedCars.includes(c.slug));

  return (
    <article>
      <JsonLd data={articleLd({ title: guide.title, description: guide.summary, path: guide.href, published: guide.published, updated: guide.updated, image: guide.image?.src })} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "HowTo",
          name: guide.title,
          description: guide.summary,
          totalTime: `PT${guide.time[1]}M`,
          tool: guide.tools.map((name) => ({ "@type": "HowToTool", name })),
          supply: guide.parts.map((name) => ({ "@type": "HowToSupply", name })),
          step: guide.steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.title, text: s.text, url: `${absolute(guide.href)}#step-${i + 1}` })),
        }}
      />
      <header className="wrap pt-10 pb-12 md:pt-14">
        <Breadcrumbs items={[{ label: "DIY guides", href: "/diy" }, { label: guide.title, href: guide.href }]} />
        <h1 className="display mt-5 max-w-4xl">{guide.title}</h1>
        <p className="mt-5 max-w-2xl text-xl text-muted">{guide.summary}</p>
        <dl className="mt-9 grid gap-x-10 gap-y-5 border-y border-line py-6 sm:grid-cols-[auto_auto_1fr] [&_dt]:mb-1 [&_dt]:text-sm [&_dt]:text-muted">
          <div><dt>Difficulty</dt><dd className="font-semibold"><Difficulty level={guide.difficulty} /></dd></div>
          <div><dt>Estimated time</dt><dd className="font-semibold">{timeRange(guide.time)}</dd></div>
          <div><dt>Fits</dt><dd>{guide.appliesTo}</dd></div>
        </dl>
        {guide.image && (
          <figure className="mt-9">
            <div className="relative aspect-video overflow-hidden rounded-md">
              <Image src={guide.image.src} alt={guide.image.alt} fill sizes="(min-width: 1312px) 1216px, 100vw" className="object-cover" preload />
            </div>
            <figcaption className="mt-2 text-xs text-muted">{guide.image.credit}</figcaption>
          </figure>
        )}
      </header>

      <div className="wrap grid gap-x-16 gap-y-14 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <aside aria-label="What you need" className="space-y-10 lg:order-2 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto">
          <section aria-labelledby="tools">
            <h2 id="tools" className="text-xl">Tools</h2>
            <div className="mt-3 text-[0.95rem]"><InspectionList items={guide.tools} /></div>
          </section>
          <section aria-labelledby="parts">
            <h2 id="parts" className="text-xl">Parts</h2>
            <div className="mt-3 text-[0.95rem]">
              {guide.parts.length ? <InspectionList items={guide.parts} /> : <p className="text-muted">No parts needed.</p>}
            </div>
          </section>
        </aside>

        <div className="space-y-14">
          <section aria-labelledby="safety" className="rounded-md border border-fair/60 bg-panel p-6 md:p-7">
            <h2 id="safety" className="flex items-center gap-3 text-2xl">
              <svg viewBox="0 0 24 24" className="size-6 shrink-0 text-fair" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d="M12 3 2 20.5h20zM12 10v5M12 17.7v.1" /></svg>
              Safety first
            </h2>
            <ul className="mt-4 list-disc space-y-2.5 pl-5 marker:text-fair">
              {guide.safety.map((item) => <li key={item} className="pl-1">{item}</li>)}
            </ul>
          </section>

          <Prose html={guide.intro} />

          <section aria-labelledby="steps">
            <h2 id="steps" className="heading">Step by step</h2>
            <ol className="mt-7">
              {guide.steps.map((step, i) => (
                <li key={step.title} id={`step-${i + 1}`} className="grid grid-cols-[2.25rem_1fr] gap-x-3 border-t border-line py-7 sm:grid-cols-[4.5rem_1fr]">
                  <span aria-hidden="true" className="text-2xl leading-tight font-semibold text-muted tabular-nums sm:text-4xl sm:leading-none">{i + 1}</span>
                  <div>
                    <h3 className="text-xl">{step.title}</h3>
                    <Prose html={step.html} className="mt-2.5" />
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <AdSlot id="diy-after-steps" />

          {guide.extra.map((s) => (
            <section key={s.id} aria-labelledby={s.id}><h2 id={s.id} className="heading mb-5">{s.heading}</h2><Prose html={s.html} /></section>
          ))}

          <section aria-labelledby="professional" className="border-t border-line pt-9">
            <h2 id="professional" className="heading mb-5">When to call a professional</h2>
            <Prose html={guide.professional} />
            <p className="mt-6 max-w-2xl text-sm text-muted">
              This is general guidance. Your car&rsquo;s service manual has the correct procedure, fluids and torque values, and it always takes priority.
            </p>
          </section>

          <GearPicks products={guide.products} />

          {cars.length > 0 && (
            <section aria-labelledby="cars">
              <h2 id="cars" className="text-xl">Buying guides for cars this job suits</h2>
              <ul className="mt-3 flex flex-wrap gap-x-7">
                {cars.map((car) => <li key={car.slug}><Link href={car.href} className="link inline-block py-2">{car.name} {car.generation}</Link></li>)}
              </ul>
            </section>
          )}
          <p className="text-sm text-muted">Updated <time dateTime={guide.updated}>{date(guide.updated)}</time></p>
        </div>
      </div>
    </article>
  );
}
