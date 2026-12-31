import type { MetadataRoute } from "next";
import { getCars, getDiyGuides, getMakes, getYears } from "@/lib/content";
import { getBrands } from "@/lib/models";
import { absolute } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const cars = getCars();
  const pages = [
    "/", "/guides", "/models", "/diy", "/compare", "/ownership-costs", "/about",
    ...getMakes().map((m) => `/guides/${m.slug}`),
    ...new Set(cars.map((c) => `/guides/${c.makeSlug}/${c.modelSlug}`)),
    ...getBrands().map((b) => `/models/${b.slug}`),
    ...getYears().map((y) => `/guides/year/${y}`),
  ];
  return [
    ...pages.map((path) => ({ url: absolute(path) })),
    ...[...cars, ...getDiyGuides()].map((g) => ({ url: absolute(g.href), lastModified: g.updated })),
  ];
}
