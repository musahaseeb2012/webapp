import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CarGridPage } from "@/components/car-grid-page";
import { getMakes, toSummary } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ make: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => getMakes().map((m) => ({ make: m.slug }));

async function load(params: Props["params"]) {
  const { make: slug } = await params;
  return getMakes().find((m) => m.slug === slug) ?? notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const make = await load(params);
  return pageMetadata({
    title: `Used ${make.name} buying guides`,
    description: `Best years, common problems and ownership costs for used ${make.name} models: ${make.cars.map((c) => `${c.model} ${c.generation}`).join(", ")}.`,
    path: `/guides/${make.slug}`,
  });
}

export default async function MakePage({ params }: Props) {
  const make = await load(params);
  return (
    <CarGridPage
      title={make.name}
      intro={`Buying guides for used ${make.name} models, one generation at a time.`}
      crumbs={[{ label: "Buying guides", href: "/guides" }, { label: make.name, href: `/guides/${make.slug}` }]}
      cars={make.cars.map(toSummary)}
    />
  );
}
