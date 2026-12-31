import type { Product } from "@/lib/schema";
import { site } from "@/lib/site";

/**
 * Product recommendations from a guide's `products` list. Without a URL an item reads as
 * plain buying advice. As soon as one has a URL, the link and the disclosure appear.
 */
export function GearPicks({ products }: { products: Product[] }) {
  if (!products.length) return null;
  const hasLinks = products.some((p) => p.url);
  return (
    <section aria-labelledby="gear" className="rounded-md bg-panel p-6 md:p-8">
      <h2 id="gear" className="text-2xl">Gear worth having</h2>
      {hasLinks && <p className="mt-2 text-sm text-muted">{site.affiliate.disclosure}</p>}
      <ul className="mt-5 divide-y divide-line">
        {products.map((product) => (
          <li key={product.name} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
            <div>
              <h3>{product.name}</h3>
              <p className="mt-1 max-w-xl text-[0.95rem] text-muted">{product.note}</p>
            </div>
            {product.url && (
              <a href={product.url} rel="sponsored nofollow noopener" target="_blank" className="button button-quiet shrink-0">
                Check price<span className="sr-only"> of {product.name} (opens in a new tab)</span>
              </a>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
