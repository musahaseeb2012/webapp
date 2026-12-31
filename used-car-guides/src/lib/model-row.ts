export const FIRST_YEAR = 1990;
export const LAST_YEAR = 2027;

export const modelBodies = ["car", "suv", "pickup", "van"] as const;
export type ModelBody = (typeof modelBodies)[number];
export const modelBodyLabel: Record<ModelBody, string> = { car: "Car", suv: "SUV", pickup: "Pickup", van: "Van" };

export type ModelRow = {
  name: string;
  brand: string;
  brandSlug: string;
  slug: string;
  body: ModelBody;
  /** Inclusive runs of model years. A gap means it was not sold in between. */
  years: [number, number][];
  electric?: true;
  guide?: string;
};

export const soldIn = (model: ModelRow, year: number) => model.years.some(([from, to]) => from <= year && year <= to);

export const yearsText = (years: ModelRow["years"]) =>
  years.map(([from, to]) => (from === to ? `${from}` : `${from}–${to}`)).join(", ");
