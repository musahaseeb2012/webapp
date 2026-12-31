"use client";

import Link from "next/link";
import { useState } from "react";
import type { CarSummary } from "@/lib/car-summary";
import { annualFuel, annualTotal } from "@/lib/costs";
import { money, moneyRange, yearRange } from "@/lib/format";
import { site } from "@/lib/site";

const defaults = site.fuelDefaults;
const fields = [
  { key: "milesPerYear", label: "Miles per year", step: 500, max: 100000 },
  { key: "regular", label: "Regular, $ per gallon", step: 0.05, max: 20 },
  { key: "premium", label: "Premium, $ per gallon", step: 0.05, max: 20 },
] as const;

export function CostExplorer({ cars }: { cars: CarSummary[] }) {
  const [text, setText] = useState<Record<keyof typeof defaults, string>>({
    milesPerYear: `${defaults.milesPerYear}`,
    regular: defaults.regular.toFixed(2),
    premium: defaults.premium.toFixed(2),
  });
  /** Blank or invalid entries fall back to the default so totals never show nonsense. */
  const inputs = Object.fromEntries(
    fields.map(({ key, max }) => {
      const value = parseFloat(text[key]);
      return [key, value >= 0 && value <= max ? value : defaults[key]];
    }),
  ) as typeof defaults;
  const invalid = fields.filter(({ key, max }) => !(parseFloat(text[key]) >= 0 && parseFloat(text[key]) <= max));

  const sorted = cars
    .map((car) => ({ car, fuel: annualFuel(car, inputs), total: annualTotal(car, inputs) }))
    .sort((a, b) => a.total[0] + a.total[1] - b.total[0] - b.total[1]);

  const cell = "flex justify-between gap-4 py-1 md:table-cell md:px-3 md:py-4 md:text-right";
  const label = "text-muted md:hidden";

  return (
    <>
      <form onSubmit={(e) => e.preventDefault()} aria-label="Your driving" className="grid gap-4 rounded-md bg-panel p-4 sm:grid-cols-3 md:p-5">
        {fields.map(({ key, label, step, max }) => (
          <label key={key} className="block text-sm text-muted">
            {label}
            <input
              type="number" inputMode="decimal" min={0} max={max} step={step} value={text[key]}
              onChange={(e) => setText({ ...text, [key]: e.target.value })}
              className="field mt-1.5 tabular-nums"
            />
          </label>
        ))}
        <p role="status" className="text-sm text-muted sm:col-span-3">
          {invalid.length
            ? `Using the default for ${invalid.map((f) => f.label.split(",")[0].toLowerCase()).join(" and ")} until you enter a valid number.`
            : "The fuel column and totals update as you type."}
        </p>
      </form>

      <table className="mt-8 block w-full md:table">
        <caption className="sr-only">Estimated running costs per year for each car, cheapest first</caption>
        <thead className="hidden text-sm text-muted md:table-header-group">
          <tr className="border-b border-line">
            <th scope="col" className="py-3 pr-3 text-left font-normal">Car</th>
            {["Servicing", "Insurance", "Fuel", "Repairs", "Total per year"].map((h) => (
              <th key={h} scope="col" className="px-3 py-3 text-right font-normal last:pr-0">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="block md:table-row-group">
          {sorted.map(({ car, fuel, total }) => (
            <tr key={car.slug} className="block border-b border-line py-5 tabular-nums md:table-row md:py-0">
              <th scope="row" className="block pb-2 text-left md:table-cell md:py-4 md:pr-3">
                <Link href={`${car.href}#costs`} className="link font-semibold">{car.name}</Link>
                <span className="block text-sm font-normal text-muted">{car.generation}, {yearRange(car.years)}</span>
              </th>
              <td className={cell}><span className={label}>Servicing</span>{moneyRange(car.costs.servicing)}</td>
              <td className={cell}><span className={label}>Insurance</span>{moneyRange(car.costs.insurance)}</td>
              <td className={cell}><span className={label}>Fuel</span>{money(fuel)}</td>
              <td className={cell}><span className={label}>Repairs</span>{moneyRange(car.costs.repairs)}</td>
              <td className={`${cell} font-semibold md:pr-0`}><span className={label}>Total per year</span>{moneyRange(total)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
