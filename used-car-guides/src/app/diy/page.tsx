import type { Metadata } from "next";
import { DiyCard } from "@/components/diy-card";
import { PageHeader } from "@/components/page-header";
import { getDiyGuides } from "@/lib/content";
import { diyCategories } from "@/lib/schema";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "DIY car maintenance guides",
  description: "Step-by-step car maintenance with tools, parts, difficulty, time and safety warnings for every job.",
  path: "/diy",
});

export default function DiyPage() {
  const guides = getDiyGuides();
  return (
    <>
      <PageHeader
        title="DIY guides"
        intro="Every job lists its tools, parts, time and risks first, so you can decide before you pick up a wrench."
        crumbs={[{ label: "DIY guides", href: "/diy" }]}
      />
      <div className="wrap space-y-14">
        {diyCategories.map((category) => {
          const items = guides.filter((g) => g.category === category);
          if (!items.length) return null;
          return (
            <section key={category} aria-label={category} className="grid gap-x-10 gap-y-5 border-t border-line pt-7 lg:grid-cols-[13rem_1fr]">
              <h2 className="text-2xl">{category}</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {items.map((guide) => <DiyCard key={guide.slug} guide={guide} />)}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
