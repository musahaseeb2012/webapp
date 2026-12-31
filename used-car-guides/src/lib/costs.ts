import type { CarSummary } from "./car-summary";
import type { Range } from "./schema";
import { site } from "./site";

export type FuelInputs = { milesPerYear: number; regular: number; premium: number };

export function annualFuel(car: Pick<CarSummary, "mpg" | "fuel">, inputs: FuelInputs = site.fuelDefaults): number {
  return Math.round(((inputs.milesPerYear / car.mpg.combined) * inputs[car.fuel]) / 10) * 10;
}

/** Running costs per year: servicing + insurance + repairs + fuel. Purchase price excluded. */
export function annualTotal(car: Pick<CarSummary, "mpg" | "fuel" | "costs">, inputs?: FuelInputs): Range {
  const fuel = annualFuel(car, inputs);
  const { servicing, insurance, repairs } = car.costs;
  return [0, 1].map((i) => servicing[i] + insurance[i] + repairs[i] + fuel) as Range;
}
