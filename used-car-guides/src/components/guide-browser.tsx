"use client";

import { useSearchParams } from "next/navigation";
import type { CarSummary } from "@/lib/car-summary";
import { budgetOptions, filterCars, filterKeys, readFilters, reliabilityOptions, type Filters } from "@/lib/filters";
import { bodyLabel, money } from "@/lib/format";
import { CarCard } from "./car-card";

type Options = { brands: { slug: string; name: string }[]; bodies: string[]; engines: string[]; years: number[] };
type Props = { cars: CarSummary[]; options: Options };

/** Filters live in the URL, so any filtered view can be linked to and shared. */
export function GuideBrowser(props: Props) {
  const params = useSearchParams();
  return <GuideBrowserView {...props} filters={readFilters(params)} />;
}

export function GuideBrowserView({ cars, options, filters }: Props & { filters: Filters }) {
  const results = filterCars(cars, filters);
  const active = filterKeys.some((key) => filters[key]);

  function update(next: Partial<Filters>) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...filters, ...next })) if (value) params.set(key, value);
    const query = params.toString();
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  }

  const selects: { key: keyof Filters; label: string; any: string; options: [string, string][] }[] = [
    { key: "brand", label: "Brand", any: "Any brand", options: options.brands.map((b) => [b.slug, b.name]) },
    { key: "budget", label: "Budget", any: "Any budget", options: budgetOptions.map((b) => [`${b}`, `Up to ${money(b)}`]) },
    { key: "body", label: "Body type", any: "Any body", options: options.bodies.map((b) => [b, bodyLabel(b)]) },
    { key: "engine", label: "Engine", any: "Any engine", options: options.engines.map((e) => [e, e]) },
    { key: "reliability", label: "Reliability", any: "Any score", options: reliabilityOptions.map((r) => [`${r}`, `${r}/10 or better`]) },
    { key: "year", label: "Model year", any: "Any year", options: options.years.map((y) => [`${y}`, `${y}`]) },
  ];

  return (
    <>
      <form
        action="/guides"
        aria-label="Filter buying guides"
        onSubmit={(e) => e.preventDefault()}
        className="grid grid-cols-2 gap-x-3 gap-y-4 rounded-md bg-panel p-4 md:grid-cols-3 md:p-5 lg:grid-cols-6"
      >
        {selects.map((select) => (
          <label key={select.key} className="block min-w-0 text-sm text-muted">
            {select.label}
            <select name={select.key} value={filters[select.key]} onChange={(e) => update({ [select.key]: e.target.value })} className="field select mt-1.5">
              <option value="">{select.any}</option>
              {select.options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        ))}
      </form>
      <div className="mt-6 flex min-h-11 flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-muted">
          {results.length === 1 ? "1 guide" : `${results.length} guides`}{active && ` of ${cars.length}`}
        </p>
        {active && (
          <button type="button" onClick={() => update(Object.fromEntries(filterKeys.map((k) => [k, ""])))} className="link min-h-11">
            Clear filters
          </button>
        )}
      </div>
      {results.length ? (
        <div className="mt-4 grid gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((car) => <CarCard key={car.slug} car={car} headingLevel="h2" />)}
        </div>
      ) : (
        <div className="mt-4 rounded-md border border-line px-6 py-14 text-center">
          <p className="text-xl font-semibold">No guide matches all of those yet</p>
          <p className="mx-auto mt-2 max-w-md text-muted">Try a higher budget or remove one filter. Engine and reliability narrow the list the most.</p>
        </div>
      )}
    </>
  );
}
