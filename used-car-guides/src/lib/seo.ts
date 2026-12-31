import type { Metadata } from "next";
import { site } from "./site";

export const absolute = (path: string) => (path.startsWith("http") ? path : `${site.url}${path}`);

export function pageMetadata({ title, description, path, article }: {
  title: string;
  description: string;
  path: string;
  article?: { published: string; updated: string };
}): Metadata {
  const images = [{ url: "/opengraph-image", width: 1200, height: 630, alt: site.name }];
  const common = { title, description, url: path, siteName: site.name, locale: site.locale, images };
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: article
      ? { ...common, type: "article", publishedTime: article.published, modifiedTime: article.updated }
      : { ...common, type: "website" },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

const publisher = { "@type": "Organization", name: site.name, url: site.url };

export function breadcrumbLd(items: { label: string; href: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem", position: i + 1, name: item.label, item: absolute(item.href),
    })),
  };
}

export function articleLd(input: { title: string; description: string; path: string; published: string; updated: string; image?: string; about?: object }) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: input.title,
    description: input.description,
    mainEntityOfPage: absolute(input.path),
    datePublished: input.published,
    dateModified: input.updated,
    image: absolute(input.image ?? "/opengraph-image"),
    author: publisher,
    publisher,
    ...(input.about && { about: input.about }),
  };
}

export const websiteLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: site.name,
  url: site.url,
  description: site.description,
  potentialAction: {
    "@type": "SearchAction",
    target: `${site.url}/search?q={search_term_string}`,
    "query-input": "required name=search_term_string",
  },
};
