import { z } from "zod";

/**
 * The shape of a guide's front matter. The build validates every file against these
 * schemas, so a missing or misspelled field fails loudly with the file name.
 */
export const bodyTypes = ["sedan", "coupe", "wagon", "hatchback", "suv"] as const;
export const engineTypes = ["4-cylinder", "4-cylinder turbo", "6-cylinder", "6-cylinder turbo or supercharged", "8-cylinder", "Hybrid"] as const;
export const verdicts = ["best", "good", "caution", "avoid"] as const;
export const severities = ["minor", "moderate", "serious"] as const;
export const difficulties = ["Beginner", "Intermediate", "Advanced"] as const;
export const diyCategories = ["Engine", "Brakes", "Electrical", "Cabin", "Wheels and tires", "Inspection"] as const;

/** A [low, high] pair, e.g. [400, 900]. */
const range = z.tuple([z.number(), z.number()]).refine(([a, b]) => a <= b, "low value must come first");
const score = z.number().min(1).max(10);
const isoDate = z.preprocess(
  (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v),
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
);

const image = z.object({
  /** File in /public (e.g. /images/audi-a4.jpg). */
  src: z.string().startsWith("/"),
  alt: z.string(),
  /** Photographer, source and licence. Shown under the image. */
  credit: z.string(),
});

const product = z.object({
  name: z.string(),
  note: z.string(),
  /** Affiliate link. Without one, the item is shown as plain advice. */
  url: z.url().optional(),
});

const source = z.object({ label: z.string(), url: z.url() });

const shared = {
  title: z.string(),
  summary: z.string(),
  published: isoDate,
  updated: isoDate,
  image: image.optional(),
  products: z.array(product).default([]),
};

export const carSchema = z.object({
  ...shared,
  make: z.string(),
  model: z.string(),
  generation: z.string(),
  years: range,
  /** The first body type picks the placeholder illustration. */
  bodyTypes: z.array(z.enum(bodyTypes)).min(1),
  /** Backdrop and paint colour of the placeholder illustration. */
  paint: z.string().regex(/^#[0-9a-f]{6}$/i),
  featured: z.boolean().default(false),
  /** Position in the homepage features, lowest first. */
  order: z.number().default(99),
  verdict: z.string(),
  engines: z
    .array(
      z.object({
        name: z.string(),
        type: z.enum(engineTypes),
        years: z.string(),
        verdict: z.enum(verdicts),
        note: z.string(),
      }),
    )
    .min(1),
  bestYears: z.array(z.object({ years: z.string(), verdict: z.enum(verdicts), note: z.string() })).min(1),
  issues: z
    .array(
      z.object({
        title: z.string(),
        affects: z.string(),
        severity: z.enum(severities),
        detail: z.string(),
        /** Sample repair estimate in dollars. */
        repair: range.optional(),
      }),
    )
    .min(1),
  inspect: z.array(z.string()).min(3),
  pros: z.array(z.string()).min(1),
  cons: z.array(z.string()).min(1),
  /** Editorial sample scores, 1 (poor) to 10 (excellent). */
  scores: z.object({ reliability: score, maintenance: score, performance: score, practicality: score }),
  /** EPA combined rating for one named version, with its source page. */
  mpg: z.object({ combined: z.number(), version: z.string(), url: z.url() }),
  fuel: z.enum(["regular", "premium"]),
  /** Sample estimates in dollars. price = typical asking price, the rest = per year. */
  costs: z.object({ price: range, servicing: range, insurance: range, repairs: range }),
  sources: z.array(source).default([]),
});

export const diySchema = z.object({
  ...shared,
  category: z.enum(diyCategories),
  difficulty: z.enum(difficulties),
  /** Minutes, [practised, first time]. */
  time: range,
  featured: z.boolean().default(false),
  /** Which cars it fits, in plain words. */
  appliesTo: z.string(),
  /** Slugs of related car guides, e.g. "audi-a4-b8". */
  relatedCars: z.array(z.string()).default([]),
  tools: z.array(z.string()).min(1),
  parts: z.array(z.string()).default([]),
  safety: z.array(z.string()).min(1),
});

export type CarData = z.infer<typeof carSchema>;
export type DiyData = z.infer<typeof diySchema>;
export type Verdict = (typeof verdicts)[number];
export type Severity = (typeof severities)[number];
export type Range = [number, number];
export type Product = z.infer<typeof product>;
