import Link from "next/link";
import { breadcrumbLd } from "@/lib/seo";
import { JsonLd } from "./json-ld";

type Crumb = { label: string; href: string };

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-muted">
      <JsonLd data={breadcrumbLd([{ label: "Home", href: "/" }, ...items])} />
      <ol className="flex flex-wrap gap-x-2 gap-y-1">
        {items.map((item, i) => (
          <li key={item.href} className="flex gap-2">
            {i > 0 && <span aria-hidden="true" className="text-edge">/</span>}
            {i === items.length - 1
              ? <span aria-current="page">{item.label}</span>
              : <Link href={item.href} className="hover:text-ink">{item.label}</Link>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
