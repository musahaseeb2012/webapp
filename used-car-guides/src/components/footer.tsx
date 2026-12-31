import Link from "next/link";
import { getMakes } from "@/lib/content";
import { navigation, site } from "@/lib/site";
import { Logo } from "./logo";
import { Newsletter } from "./newsletter";

export function Footer() {
  const column = "space-y-2.5 text-muted [&_a:hover]:text-ink";
  return (
    <footer className="mt-24 border-t border-line bg-panel">
      <div className="wrap grid gap-12 py-14 md:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr]">
        <Newsletter />
        <nav aria-label="Site" className="text-[0.95rem]">
          <h2 className="mb-3.5 text-base">Explore</h2>
          <ul className={column}>
            {navigation.map((item) => <li key={item.href}><Link href={item.href}>{item.label}</Link></li>)}
            <li><Link href="/about">How we work</Link></li>
          </ul>
        </nav>
        <nav aria-label="Brands" className="text-[0.95rem]">
          <h2 className="mb-3.5 text-base">Brands</h2>
          <ul className={column}>
            {getMakes().map((make) => <li key={make.slug}><Link href={`/guides/${make.slug}`}>{make.name}</Link></li>)}
          </ul>
        </nav>
      </div>
      <div className="wrap flex flex-col gap-4 border-t border-line py-7 text-sm text-muted md:flex-row md:items-center md:justify-between">
        <Logo />
        <p className="max-w-2xl">
          Prices, costs and scores are sample estimates. Always check a specific car with a specialist and follow the
          maker&rsquo;s service information. {site.name} is not affiliated with any car maker.
        </p>
      </div>
    </footer>
  );
}
