import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ModelBrowser, ModelBrowserView } from "@/components/model-browser";
import { ModelsNote } from "@/components/models-note";
import { PageHeader } from "@/components/page-header";
import { FIRST_YEAR, LAST_YEAR } from "@/lib/model-row";
import { getBrands } from "@/lib/models";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: `Every car model, ${FIRST_YEAR} to ${LAST_YEAR}`,
  description: `Look up any brand and model sold in the United States and see which model years it was offered, from ${FIRST_YEAR} to ${LAST_YEAR}.`,
  path: "/models",
});

export default function ModelsPage() {
  const brands = getBrands();
  const models = brands.flatMap((b) => b.models);
  const props = { models, brands: brands.map(({ name, slug }) => ({ name, slug })) };
  return (
    <>
      <PageHeader
        title={`Every model, ${FIRST_YEAR} to ${LAST_YEAR}`}
        intro={`${models.length} models from ${brands.length} brands, and the years each was sold in the United States. A yellow bar means it is offered for ${LAST_YEAR}.`}
        crumbs={[{ label: "All models", href: "/models" }]}
      />
      <div className="wrap">
        <Suspense fallback={<ModelBrowserView {...props} filters={{ q: "", brand: "", year: "", type: "" }} />}>
          <ModelBrowser {...props} />
        </Suspense>
        <ModelsNote />
      </div>
      <section aria-labelledby="brands" className="wrap pt-16">
        <h2 id="brands" className="heading">Browse by brand</h2>
        <ul className="mt-6 columns-2 gap-8 sm:columns-3 lg:columns-5">
          {brands.map((b) => (
            <li key={b.slug}><Link href={`/models/${b.slug}`} className="inline-block py-1.5 hover:text-lamp">{b.name} <span className="text-sm text-muted tabular-nums">{b.models.length}</span></Link></li>
          ))}
        </ul>
      </section>
    </>
  );
}
