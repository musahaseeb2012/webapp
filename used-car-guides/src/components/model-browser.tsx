"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { FIRST_YEAR, LAST_YEAR, modelBodies, modelBodyLabel, soldIn, type ModelRow } from "@/lib/model-row";
import { ModelList } from "./model-list";

const PAGE = 50;
const keys = ["q", "brand", "year", "type"] as const;
type Filters = Record<(typeof keys)[number], string>;
type Props = { models: ModelRow[]; brands: { name: string; slug: string }[] };

const years = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => `${LAST_YEAR - i}`);
const types: [string, string][] = [...modelBodies.map((b): [string, string] => [b, `${modelBodyLabel[b]}s`]), ["electric", "Electric only"]];

export function ModelBrowser(props: Props) {
  const params = useSearchParams();
  return <ModelBrowserView {...props} filters={Object.fromEntries(keys.map((k) => [k, params.get(k) ?? ""])) as Filters} />;
}

export function ModelBrowserView({ models, brands, filters }: Props & { filters: Filters }) {
  const [text, setText] = useState(filters.q);
  const [shown, setShown] = useState(PAGE);
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const results = models.filter(
    (m) =>
      (!filters.brand || m.brandSlug === filters.brand) &&
      (!filters.year || soldIn(m, Number(filters.year))) &&
      (!filters.type || (filters.type === "electric" ? m.electric : m.body === filters.type)) &&
      words.every((word) => `${m.brand} ${m.name}`.toLowerCase().includes(word)),
  );
  const active = words.length > 0 || filters.brand || filters.year || filters.type;

  function update(next: Partial<Filters>) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...filters, q: text.trim(), ...next })) if (value) params.set(key, value);
    const query = params.toString();
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
    setShown(PAGE);
  }

  const selects: { key: "brand" | "year" | "type"; label: string; any: string; options: [string, string][] }[] = [
    { key: "brand", label: "Brand", any: "Any brand", options: brands.map((b) => [b.slug, b.name]) },
    { key: "year", label: "Model year", any: "Any year", options: years.map((y) => [y, y]) },
    { key: "type", label: "Type", any: "Any type", options: types },
  ];

  return (
    <>
      <form action="/models" aria-label="Filter models" onSubmit={(e) => e.preventDefault()} className="grid grid-cols-2 gap-x-3 gap-y-4 rounded-md bg-panel p-4 md:p-5 lg:grid-cols-4">
        <label className="block min-w-0 text-sm text-muted">
          Model name
          <input
            name="q" type="search" autoComplete="off" value={text} placeholder="Any model" className="field mt-1.5"
            onChange={(e) => { setText(e.target.value); update({ q: e.target.value.trim() }); }}
          />
        </label>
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
      <div className="my-6 flex min-h-11 flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-muted">{results.length === 1 ? "1 model" : `${results.length} models`}{active && ` of ${models.length}`}</p>
        {active && (
          <button type="button" onClick={() => { setText(""); update({ q: "", brand: "", year: "", type: "" }); }} className="link min-h-11">Clear filters</button>
        )}
      </div>
      {results.length ? (
        <ModelList models={results.slice(0, shown)} showBrand />
      ) : (
        <div className="rounded-md border border-line px-6 py-14 text-center">
          <p className="text-xl font-semibold">No model matches all of those</p>
          <p className="mx-auto mt-2 max-w-md text-muted">Try another year or fewer words. <Link href="/search" className="link">Search the guides</Link> for faults and jobs.</p>
        </div>
      )}
      {results.length > shown && (
        <button type="button" onClick={() => setShown(shown + PAGE * 2)} className="button button-quiet mt-6 w-full">Show more models</button>
      )}
    </>
  );
}
