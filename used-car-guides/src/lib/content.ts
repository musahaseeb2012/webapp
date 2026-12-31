import "server-only";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { marked } from "marked";
import { z } from "zod";
import { carSchema, diySchema, type CarData, type DiyData } from "./schema";
import { slugify } from "./format";
import type { CarSummary } from "./car-summary";

export type Section = { id: string; heading: string; html: string };

export type CarGuide = CarData & {
  slug: string;
  name: string;
  makeSlug: string;
  modelSlug: string;
  generationSlug: string;
  href: string;
  overview: string;
  yearsAndEngines: string;
  recommendation: string;
  /** Any further "## Heading" sections found in the file. */
  extra: Section[];
};

export type DiyGuide = DiyData & {
  slug: string;
  href: string;
  intro: string;
  steps: { title: string; html: string; text: string }[];
  professional: string;
  extra: Section[];
};

const contentDir = path.join(process.cwd(), "content");

function fail(file: string, message: string): never {
  throw new Error(`\n\nProblem in content/${file}\n${message}\n`);
}

function parse(markdown: string): string {
  return marked.parse(markdown.trim(), { async: false });
}

/** Splits Markdown on headings of one level, ignoring anything inside code fences. */
function splitOn(marker: "## " | "### ", markdown: string): { intro: string; parts: { heading: string; body: string }[] } {
  const parts: { heading: string; body: string }[] = [];
  let intro = "";
  let fenced = false;
  for (const line of markdown.split(/\r?\n/)) {
    if (line.startsWith("```")) fenced = !fenced;
    if (!fenced && line.startsWith(marker)) parts.push({ heading: line.slice(marker.length).trim(), body: "" });
    else if (parts.length) parts[parts.length - 1].body += line + "\n";
    else intro += line + "\n";
  }
  return { intro, parts };
}

function readFolder<T>(folder: string, schema: z.ZodType<T>) {
  const dir = path.join(contentDir, folder);
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".md") && !name.startsWith("_"))
    .map((name) => {
      const file = `${folder}/${name}`;
      const { data, content } = matter(fs.readFileSync(path.join(dir, name), "utf8"));
      const result = schema.safeParse(data);
      if (!result.success) fail(file, z.prettifyError(result.error));
      const { intro, parts } = splitOn("## ", content);
      /** Removes a required section from the list and returns its Markdown. */
      const take = (heading: string): string => {
        const index = parts.findIndex((p) => p.heading.toLowerCase() === heading.toLowerCase());
        if (index === -1 || !parts[index].body.trim()) fail(file, `Missing section: "## ${heading}"`);
        return parts.splice(index, 1)[0].body;
      };
      const rest = (): Section[] =>
        parts.map((p) => ({ id: slugify(p.heading), heading: p.heading, html: parse(p.body) }));
      return { file, slug: name.replace(/\.md$/, ""), data: result.data, intro, take, rest };
    });
}

/** In production content is read once; in development every request sees the latest files. */
function cached<T>(load: () => T): () => T {
  let value: T | undefined;
  return () => {
    if (process.env.NODE_ENV !== "production") return load();
    return (value ??= load());
  };
}

export const getCars = cached((): CarGuide[] => {
  const cars = readFolder("cars", carSchema).map(({ slug, data, take, rest }) => {
    const makeSlug = slugify(data.make);
    const modelSlug = slugify(data.model);
    const generationSlug = slugify(data.generation);
    return {
      ...data,
      slug,
      makeSlug,
      modelSlug,
      generationSlug,
      name: `${data.make} ${data.model}`,
      href: `/guides/${makeSlug}/${modelSlug}/${generationSlug}`,
      overview: parse(take("Overview")),
      yearsAndEngines: parse(take("Best years and engines")),
      recommendation: parse(take("Final recommendation")),
      extra: rest(),
    };
  });
  const seen = new Map<string, string>();
  for (const car of cars) {
    const other = seen.get(car.href);
    if (other) fail(`cars/${car.slug}.md`, `Same make, model and generation as ${other}.md`);
    seen.set(car.href, car.slug);
  }
  return cars.sort((a, b) => a.name.localeCompare(b.name) || a.years[0] - b.years[0]);
});

export const getDiyGuides = cached((): DiyGuide[] => {
  const carSlugs = new Set(getCars().map((c) => c.slug));
  return readFolder("diy", diySchema)
    .map(({ file, slug, data, intro, take, rest }) => {
      for (const car of data.relatedCars) {
        if (!carSlugs.has(car)) fail(file, `relatedCars: there is no content/cars/${car}.md`);
      }
      const steps = splitOn("### ", take("Steps")).parts.map((step) => ({
        title: step.heading,
        html: parse(step.body),
        text: step.body.replace(/[*_`#>]|\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\s+/g, " ").trim(),
      }));
      if (!steps.length) fail(file, `"## Steps" needs at least one "### Step title"`);
      return {
        ...data,
        slug,
        href: `/diy/${slug}`,
        intro: parse(intro),
        steps,
        professional: parse(take("When to call a professional")),
        extra: rest(),
      };
    })
    .sort((a, b) => a.title.localeCompare(b.title));
});

export function getMakes() {
  const makes = new Map<string, { name: string; slug: string; cars: CarGuide[] }>();
  for (const car of getCars()) {
    const entry = makes.get(car.makeSlug) ?? { name: car.make, slug: car.makeSlug, cars: [] };
    entry.cars.push(car);
    makes.set(car.makeSlug, entry);
  }
  return [...makes.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function getYears(): number[] {
  const years = new Set<number>();
  for (const car of getCars()) for (let y = car.years[0]; y <= car.years[1]; y++) years.add(y);
  return [...years].sort((a, b) => b - a);
}

export function carsForYear(year: number): CarGuide[] {
  return getCars().filter((c) => c.years[0] <= year && year <= c.years[1]);
}

/** The slice of a guide that client components need. Keeps article text out of the bundle. */
export function toSummary(car: CarGuide): CarSummary {
  const { slug, href, name, make, makeSlug, model, generation, years, bodyTypes, summary, verdict, scores, mpg, fuel, costs, image, paint } = car;
  return {
    slug, href, name, make, makeSlug, model, generation, years, bodyTypes, summary, verdict, scores, mpg, fuel, costs, image, paint,
    engineTypes: [...new Set(car.engines.map((e) => e.type))],
  };
}
