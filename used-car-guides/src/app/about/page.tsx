import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { pageMetadata } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "How we work",
  description: `How ${site.name} makes its estimates and scores, chooses sources and labels affiliate links.`,
  path: "/about",
});

export default function AboutPage() {
  return (
    <>
      <PageHeader title="How we work" intro="What the numbers mean, where facts come from and how the site is paid for." crumbs={[{ label: "How we work", href: "/about" }]} />
      <div className="wrap">
        <div className="prose [&_h2]:font-sans [&_h2]:text-3xl [&_h2]:not-first:mt-14!">
          <h2 id="estimates">Estimates and scores</h2>
          <p>Purchase prices, servicing, insurance, repair costs and scores out of ten are <strong>sample figures</strong>. They show how a guide works and roughly how cars differ. They are not quotes, survey results or market data, and should be replaced with researched figures for your area before you rely on them.</p>
          <p>Fuel costs are calculated. We take the EPA combined rating of one named version, then apply the miles and fuel price shown. Every rating links to its page on fueleconomy.gov. Real consumption depends on the version and how you drive.</p>
          <h2 id="sources">Sources</h2>
          <p>Recall and warranty details come from public records where possible, and guides link to them. Common faults also draw on specialist and owner reports, which are useful but not scientific. We avoid quoting exact torque values, fluid quantities and similar specifications. Those belong to your car&rsquo;s service manual.</p>
          <h2 id="images">Pictures</h2>
          <p>The cars you see are original illustrations of a body style. They stand in until a licensed photograph is available, and do not show the exact model.</p>
          <h2 id="links">Affiliate links and advertising</h2>
          <p>{site.affiliate.disclosure} Affiliate links are always marked as sponsored. Advertising, when present, is labeled.</p>
          <h2 id="safety">Working on your own car</h2>
          <p>DIY guides are general guidance for typical cars. If you are unsure about a step, stop and ask a qualified mechanic, above all with brakes, steering, airbags, fuel and high-voltage systems.</p>
        </div>
      </div>
    </>
  );
}
