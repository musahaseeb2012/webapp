import type { CarData } from "./schema";

export type CarSummary = Pick<
  CarData,
  | "make" | "model" | "generation" | "years" | "bodyTypes" | "summary" | "verdict"
  | "scores" | "mpg" | "fuel" | "costs" | "image" | "paint"
> & {
  slug: string;
  href: string;
  name: string;
  makeSlug: string;
  engineTypes: string[];
};
