import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CarGridPage } from "@/components/car-grid-page";
import { carsForYear, getYears, toSummary } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ year: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => getYears().map((y) => ({ year: `${y}` }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { year } = await params;
  return pageMetadata({
    title: `Best used cars from ${year}`,
    description: `Buying guides for cars sold in model year ${year}, with common problems, inspection checks and running costs.`,
    path: `/guides/year/${year}`,
  });
}

export default async function YearPage({ params }: Props) {
  const { year } = await params;
  const cars = carsForYear(Number(year));
  if (!cars.length) notFound();
  return (
    <CarGridPage
      title={`${year} cars`}
      intro={`Guides that cover model year ${year}. Each one tells you whether it was a good year.`}
      crumbs={[{ label: "Buying guides", href: "/guides" }, { label: year, href: `/guides/year/${year}` }]}
      cars={cars.map(toSummary)}
    />
  );
}
