import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ModelList } from "@/components/model-list";
import { ModelsNote } from "@/components/models-note";
import { PageHeader } from "@/components/page-header";
import { FIRST_YEAR, LAST_YEAR, soldIn } from "@/lib/model-row";
import { getBrands } from "@/lib/models";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ brand: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => getBrands().map((b) => ({ brand: b.slug }));

async function load(params: Props["params"]) {
  const { brand: slug } = await params;
  return getBrands().find((b) => b.slug === slug) ?? notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const brand = await load(params);
  return pageMetadata({
    title: `Every ${brand.name} model, ${FIRST_YEAR} to ${LAST_YEAR}`,
    description: `All ${brand.models.length} ${brand.name} models sold in the United States from ${FIRST_YEAR} to ${LAST_YEAR}, with the model years of each.`,
    path: `/models/${brand.slug}`,
  });
}

export default async function BrandModelsPage({ params }: Props) {
  const brand = await load(params);
  const current = brand.models.filter((m) => soldIn(m, LAST_YEAR));
  const past = brand.models.filter((m) => !soldIn(m, LAST_YEAR));
  return (
    <>
      <PageHeader
        title={`${brand.name} models`}
        intro={current.length ? `${brand.models.length} models since ${FIRST_YEAR}, ${current.length} of them offered for ${LAST_YEAR}.` : `${brand.models.length} models since ${FIRST_YEAR}. None is offered for ${LAST_YEAR}.`}
        crumbs={[{ label: "All models", href: "/models" }, { label: brand.name, href: `/models/${brand.slug}` }]}
      />
      <div className="wrap space-y-14">
        {current.length > 0 && <section aria-labelledby="current"><h2 id="current" className="heading mb-6">On sale for {LAST_YEAR}</h2><ModelList models={current} /></section>}
        {past.length > 0 && <section aria-labelledby="past"><h2 id="past" className="heading mb-6">Used only</h2><ModelList models={past} /></section>}
        <ModelsNote />
      </div>
    </>
  );
}
