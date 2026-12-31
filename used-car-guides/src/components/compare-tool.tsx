"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { CarSummary } from "@/lib/car-summary";
import { annualTotal } from "@/lib/costs";
import { bodyLabel, moneyRange, yearRange } from "@/lib/format";
import { CarImage } from "./car-image";
import { DragRace } from "./drag-race";
import { ScoreMeter } from "./score-meter";

const MAX = 3;
type Props = { cars: CarSummary[]; defaults: string[] };

type Row = {
  label: string;
  hint?: string;
  render: (car: CarSummary) => React.ReactNode;
  /** Higher is better. Leave out for rows with no winner. */
  rank?: (car: CarSummary) => number;
};

const middle = ([low, high]: [number, number]) => (low + high) / 2;

const rows: Row[] = [
  { label: "Our pick", render: (c) => c.verdict },
  { label: "Reliability", hint: "Sample score", render: (c) => <ScoreMeter value={c.scores.reliability} />, rank: (c) => c.scores.reliability },
  { label: "Fuel economy", hint: "EPA combined, one version", render: (c) => <><strong className="font-semibold">{c.mpg.combined} mpg</strong><span className="block text-sm text-muted">{c.mpg.version}</span></>, rank: (c) => c.mpg.combined },
  { label: "Maintenance", hint: "Sample score, higher is cheaper", render: (c) => <ScoreMeter value={c.scores.maintenance} />, rank: (c) => c.scores.maintenance },
  { label: "Servicing per year", hint: "Sample estimate", render: (c) => moneyRange(c.costs.servicing), rank: (c) => -middle(c.costs.servicing) },
  { label: "Repairs per year", hint: "Sample estimate", render: (c) => moneyRange(c.costs.repairs), rank: (c) => -middle(c.costs.repairs) },
  { label: "Performance", hint: "Sample score", render: (c) => <ScoreMeter value={c.scores.performance} />, rank: (c) => c.scores.performance },
  { label: "Practicality", hint: "Sample score", render: (c) => <ScoreMeter value={c.scores.practicality} />, rank: (c) => c.scores.practicality },
  { label: "Price today", hint: "Sample estimate", render: (c) => moneyRange(c.costs.price), rank: (c) => -middle(c.costs.price) },
  { label: "All running costs per year", hint: "Fuel, insurance, servicing, repairs", render: (c) => <strong className="font-semibold">{moneyRange(annualTotal(c))}</strong>, rank: (c) => -middle(annualTotal(c)) },
  { label: "Body and engines", render: (c) => `${c.bodyTypes.map(bodyLabel).join(", ")}. ${c.engineTypes.join(", ")}` },
];

export function CompareTool({ cars, defaults }: Props) {
  const params = useSearchParams();
  const requested = params.get("cars")?.split(",") ?? defaults;
  return <CompareView cars={cars} selected={requested} />;
}

export function CompareView({ cars, selected }: { cars: CarSummary[]; selected: string[] }) {
  const chosen = [...new Set(selected)].flatMap((slug) => cars.find((c) => c.slug === slug) ?? []).slice(0, MAX);

  function set(index: number, slug: string) {
    const next = chosen.map((c) => c.slug);
    if (slug) next[index] = slug;
    else next.splice(index, 1);
    // Commas are kept readable in the address bar on purpose.
    window.history.replaceState(null, "", `?cars=${next.join(",")}`);
  }

  const columns = { "--cars": chosen.length } as React.CSSProperties;
  const grid = "grid grid-cols-[repeat(var(--cars),minmax(0,1fr))] gap-x-4 lg:grid-cols-[13rem_repeat(var(--cars),minmax(0,1fr))] lg:gap-x-8";

  return (
    <>
      <div className="grid gap-3 rounded-md bg-panel p-4 sm:grid-cols-3 md:p-5">
        {Array.from({ length: MAX }, (_, i) => (
          <label key={i} className="block min-w-0 text-sm text-muted">
            Car {i + 1}
            <select
              value={chosen[i]?.slug ?? ""}
              disabled={i > chosen.length}
              onChange={(e) => set(i, e.target.value)}
              className="field select mt-1.5 disabled:opacity-50"
            >
              <option value="">{chosen[i] ? "Remove" : "Choose a car"}</option>
              {cars.map((car) => (
                <option key={car.slug} value={car.slug} disabled={chosen.some((c, j) => c.slug === car.slug && j !== i)}>
                  {car.name} {car.generation} ({yearRange(car.years)})
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>

      {chosen.length === 0 ? (
        <p className="mt-8 rounded-md border border-line px-6 py-14 text-center text-lg">Choose a car above to start comparing.</p>
      ) : (
        <div role="table" aria-label="Car comparison" className="mt-10" style={columns}>
          <div role="row" className={grid}>
            <span role="columnheader" className="sr-only">Measure</span>
            <span aria-hidden="true" className="hidden lg:block" />
            {chosen.map((car) => (
              <div role="columnheader" key={car.slug} className="min-w-0">
                <div className="relative mb-3 aspect-[4/3] overflow-hidden rounded-md bg-panel sm:aspect-video">
                  <CarImage car={car} sizes="33vw" decorative />
                </div>
                <Link href={car.href} className="link text-[0.95rem] leading-tight font-semibold sm:text-xl">{car.name}</Link>
                <span className="mt-1 block text-sm text-muted">{car.generation}, {yearRange(car.years)}</span>
              </div>
            ))}
          </div>
          {rows.map((row) => {
            const ranks = row.rank ? chosen.map(row.rank) : [];
            const top = Math.max(...ranks);
            const hasWinner = ranks.length > 1 && ranks.some((r) => r !== top);
            return (
              <div role="row" key={row.label} className={`${grid} mt-5 border-t border-line pt-4`}>
                <div role="rowheader" className="col-span-full mb-2 lg:col-span-1 lg:mb-0">
                  <span className="font-semibold">{row.label}</span>
                  {row.hint && <span className="ml-2 text-sm text-muted lg:ml-0 lg:block">{row.hint}</span>}
                </div>
                {chosen.map((car, i) => (
                  <div role="cell" key={car.slug} className="min-w-0 text-[0.95rem] tabular-nums sm:text-base">
                    {row.render(car)}
                    {hasWinner && ranks[i] === top && <span className="mt-1 block winner text-sm font-semibold text-good">Best here</span>}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}
      {chosen.length > 1 && <DragRace key={chosen.map((c) => c.slug).join()} cars={chosen} />}
    </>
  );
}
