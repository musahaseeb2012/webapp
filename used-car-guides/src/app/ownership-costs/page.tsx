import type { Metadata } from "next";
import Link from "next/link";
import { CostExplorer } from "@/components/cost-explorer";
import { EstimateNote } from "@/components/estimate-note";
import { PageHeader } from "@/components/page-header";
import { getCars, toSummary } from "@/lib/content";
import { moneyRange } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Used car ownership costs",
  description: "Estimated servicing, insurance, fuel and repair costs per year, plus common repair estimates for each car.",
  path: "/ownership-costs",
});

export default function OwnershipCostsPage() {
  const cars = getCars();
  return (
    <>
      <PageHeader title="What it costs to keep" intro="The purchase price is only the start. Enter how far you drive and what fuel costs near you to compare a year of ownership." crumbs={[{ label: "Ownership costs", href: "/ownership-costs" }]} />
      <div className="wrap">
        <CostExplorer cars={cars.map(toSummary)} />
        <div className="mt-6"><EstimateNote>Servicing, insurance and repairs are illustrative ranges. Fuel is calculated from the EPA combined rating of one version of each car.</EstimateNote></div>
      </div>

      <section aria-labelledby="repairs" className="wrap pt-20">
        <h2 id="repairs" className="heading">Common repairs</h2>
        <p className="mt-3 max-w-2xl text-muted">Faults each car is known for, with a sample price for an independent shop. Free recall repairs are not listed.</p>
        <div className="mt-8 grid gap-x-12 gap-y-10 lg:grid-cols-2">
          {cars.map((car) => (
            <section key={car.slug} aria-label={car.name}>
              <h3 className="text-xl"><Link href={`${car.href}#issues`} className="link">{car.name}</Link> <span className="font-normal text-muted">{car.generation}</span></h3>
              <ul className="mt-3 border-t border-line">
                {car.issues.flatMap((issue) => issue.repair ? [(
                  <li key={issue.title} className="flex justify-between gap-6 border-b border-line py-3 text-[0.95rem]">
                    <span>{issue.title}<span className="block text-sm text-muted">{issue.affects}</span></span>
                    <span className="shrink-0 tabular-nums">{moneyRange(issue.repair)}</span>
                  </li>
                )] : [])}
              </ul>
            </section>
          ))}
        </div>
      </section>
    </>
  );
}
