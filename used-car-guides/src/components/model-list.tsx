import Link from "next/link";
import { FIRST_YEAR, LAST_YEAR, modelBodyLabel, yearsText, type ModelRow } from "@/lib/model-row";

const span = LAST_YEAR - FIRST_YEAR + 1;

/** One line per model, with its years drawn on a shared 1990–2027 scale. */
export function ModelList({ models, showBrand }: { models: ModelRow[]; showBrand?: boolean }) {
  return (
    <div>
      <div aria-hidden="true" className="hidden grid-cols-[1.2fr_1.6fr_1fr_7rem] gap-6 border-b border-line pb-2 text-sm text-muted tabular-nums md:grid">
        <span>Model</span><span className="flex justify-between"><span>{FIRST_YEAR}</span><span>{LAST_YEAR}</span></span><span>Model years</span><span />
      </div>
      <ul>
        {models.map((model) => (
          <li
            key={`${model.brandSlug}-${model.slug}`}
            id={showBrand ? undefined : model.slug}
            className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 border-b border-line py-3.5 target:bg-raised md:grid-cols-[1.2fr_1.6fr_1fr_7rem]"
          >
            <p>
              <strong className="font-semibold">{showBrand && `${model.brand} `}{model.name}</strong>
              <span className="block text-sm text-muted">{model.electric && "Electric "}{model.electric && model.body !== "suv" ? modelBodyLabel[model.body].toLowerCase() : modelBodyLabel[model.body]}</span>
            </p>
            <span aria-hidden="true" className="relative col-span-full row-start-2 h-1.5 rounded bg-line md:col-span-1 md:row-start-auto">
              <span className="years absolute inset-0">
                {model.years.map(([from, to]) => (
                  <span
                    key={from}
                    className={`absolute inset-y-0 rounded ${to === LAST_YEAR ? "bg-lamp" : "bg-[#b9c4c8]"}`}
                    style={{ left: `${((from - FIRST_YEAR) / span) * 100}%`, width: `${((to - from + 1) / span) * 100}%` }}
                  />
                ))}
              </span>
            </span>
            <span className="max-w-40 text-right text-[0.95rem] tabular-nums md:max-w-none md:text-left">{yearsText(model.years)}</span>
            {model.guide && <Link href={model.guide} className="link col-span-full py-1 text-[0.95rem] md:col-span-1 md:text-right">Full guide</Link>}
          </li>
        ))}
      </ul>
    </div>
  );
}
