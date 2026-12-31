import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { getCars } from "./content";
import { FIRST_YEAR, LAST_YEAR, modelBodies, type ModelRow } from "./model-row";

const year = z.number().int().min(FIRST_YEAR).max(LAST_YEAR);
const schema = z.array(
  z.object({
    name: z.string().min(1),
    models: z.array(
      z.strictObject({
        name: z.string().min(1),
        body: z.enum(modelBodies),
        years: z.array(z.tuple([year, year]).refine(([from, to]) => from <= to, "The first year is after the last")).min(1),
        electric: z.literal(true).optional(),
      }),
    ).min(1),
  }),
);

export type Brand = { name: string; slug: string; models: ModelRow[] };

export const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

let cache: Brand[] | undefined;

/** Every brand and model in content/models.json, with a link to the full guide where there is one. */
export function getBrands(): Brand[] {
  return (cache ??= schema
    .parse(JSON.parse(readFileSync(path.join(process.cwd(), "content/models.json"), "utf8")))
    .map((brand) => {
      const slug = slugify(brand.name);
      return {
        name: brand.name,
        slug,
        models: brand.models.map((model) => {
          const guides = getCars().filter((car) => car.make === brand.name && car.model === model.name);
          return {
            ...model,
            brand: brand.name,
            brandSlug: slug,
            slug: slugify(model.name),
            ...(guides.length && { guide: guides.length > 1 ? `/guides/${guides[0].makeSlug}/${guides[0].modelSlug}` : guides[0].href }),
          };
        }),
      };
    }));
}
