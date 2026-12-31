import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CarGridPage } from "@/components/car-grid-page";
import { getCars, toSummary } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ make: string; model: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => getCars().map((c) => ({ make: c.makeSlug, model: c.modelSlug }));

async function load(params: Props["params"]) {
  const { make, model } = await params;
  const cars = getCars().filter((c) => c.makeSlug === make && c.modelSlug === model);
  return cars.length ? cars : notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const cars = await load(params);
  const [{ name, makeSlug, modelSlug }] = cars;
  return pageMetadata({
    title: `Used ${name} buying guides by generation`,
    description: `Compare ${name} generations: ${cars.map((c) => c.generation).join(", ")}. Best years, common problems and running costs.`,
    path: `/guides/${makeSlug}/${modelSlug}`,
  });
}

export default async function ModelPage({ params }: Props) {
  const cars = await load(params);
  const [{ name, make, model, makeSlug, modelSlug }] = cars;
  return (
    <CarGridPage
      title={name}
      intro={`Choose a generation of the ${name}.`}
      crumbs={[
        { label: "Buying guides", href: "/guides" },
        { label: make, href: `/guides/${makeSlug}` },
        { label: model, href: `/guides/${makeSlug}/${modelSlug}` },
      ]}
      cars={cars.map(toSummary)}
    />
  );
}
