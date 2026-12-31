"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

const MAX_SHOWN = 40;

export type SearchEntry = { title: string; href: string; kind: string; summary: string; keywords: string };

function find(entries: SearchEntry[], query: string): SearchEntry[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return entries
    .map((entry) => {
      const title = entry.title.toLowerCase();
      const rest = `${entry.summary} ${entry.keywords}`.toLowerCase();
      const scores = words.map((word) => (title.includes(word) ? 3 : rest.includes(word) ? 1 : 0));
      return { entry, score: scores.includes(0) ? 0 : scores.reduce<number>((a, b) => a + b, 0) };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.entry);
}

export function Search({ entries, suggestions }: { entries: SearchEntry[]; suggestions: string[] }) {
  const [query, setQuery] = useState(useSearchParams().get("q") ?? "");
  const results = find(entries, query);
  const searched = query.trim().length > 0;

  function change(value: string) {
    setQuery(value);
    window.history.replaceState(null, "", value.trim() ? `?q=${encodeURIComponent(value.trim())}` : window.location.pathname);
  }

  return (
    <div className="max-w-3xl">
      <form role="search" action="/search" onSubmit={(e) => e.preventDefault()}>
        <label htmlFor="search-input" className="sr-only">Search guides</label>
        <input
          id="search-input" name="q" type="search" autoFocus autoComplete="off" value={query}
          onChange={(e) => change(e.target.value)}
          placeholder="Try “timing chain” or “Accord”"
          className="field h-14 text-lg"
        />
      </form>
      <p role="status" className="mt-4 text-muted">
        {searched && (results.length ? `${results.length} ${results.length === 1 ? "result" : "results"}` : `Nothing found for “${query.trim()}”. Try a make, a model, a year or a part name.`)}
      </p>
      {!results.length && (
        <div className="mt-4 flex flex-wrap gap-2.5">
          {suggestions.map((s) => (
            <button key={s} type="button" onClick={() => change(s)} className="button button-quiet font-normal">{s}</button>
          ))}
        </div>
      )}
      <ul className="mt-2 divide-y divide-line">
        {results.slice(0, MAX_SHOWN).map((r) => (
          <li key={r.href} className="group relative py-5">
            <h2 className="text-xl tracking-normal [font-stretch:100%]">
              <Link href={r.href} className="after:absolute after:inset-0 group-hover:underline group-hover:decoration-lamp group-hover:underline-offset-4">{r.title}</Link>
            </h2>
            <p className="mt-1.5 text-[0.95rem] text-muted">{r.kind}. {r.summary}</p>
          </li>
        ))}
      </ul>
      {results.length > MAX_SHOWN && <p className="mt-4 text-muted">Showing the best {MAX_SHOWN}. Add a word to narrow it down.</p>}
    </div>
  );
}
