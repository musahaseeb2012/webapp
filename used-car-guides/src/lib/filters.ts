import type { CarSummary } from "./car-summary";

export type Filters = { brand: string; budget: string; body: string; engine: string; reliability: string; year: string };

export const filterKeys = ["brand", "budget", "body", "engine", "reliability", "year"] as const;

export const budgetOptions = [8000, 12000, 16000, 20000];
export const reliabilityOptions = [6, 7, 8, 9];

export function readFilters(params: { get(key: string): string | null }): Filters {
  return Object.fromEntries(filterKeys.map((key) => [key, params.get(key) ?? ""])) as Filters;
}

export function filterCars(cars: CarSummary[], f: Filters): CarSummary[] {
  return cars.filter(
    (car) =>
      (!f.brand || car.makeSlug === f.brand) &&
      (!f.budget || car.costs.price[0] <= Number(f.budget)) &&
      (!f.body || car.bodyTypes.some((b) => b === f.body)) &&
      (!f.engine || car.engineTypes.includes(f.engine)) &&
      (!f.reliability || car.scores.reliability >= Number(f.reliability)) &&
      (!f.year || (car.years[0] <= Number(f.year) && Number(f.year) <= car.years[1])),
  );
}
