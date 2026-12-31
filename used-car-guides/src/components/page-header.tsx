import { Breadcrumbs } from "./breadcrumbs";

export function PageHeader({ title, intro, crumbs }: { title: string; intro: string; crumbs: { label: string; href: string }[] }) {
  return (
    <div className="wrap pt-10 pb-10 md:pt-14">
      {crumbs.length > 1 && <div className="mb-5"><Breadcrumbs items={crumbs} /></div>}
      <h1 className="display max-w-4xl">{title}</h1>
      <p className="mt-5 max-w-2xl text-lg text-muted">{intro}</p>
    </div>
  );
}
