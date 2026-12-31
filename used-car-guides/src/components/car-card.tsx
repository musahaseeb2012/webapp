import Link from "next/link";
import type { CarSummary } from "@/lib/car-summary";
import { bodyLabel, moneyRange, yearRange } from "@/lib/format";
import { CarImage } from "./car-image";

export function CarCard({ car, headingLevel: Heading = "h3" }: { car: CarSummary; headingLevel?: "h2" | "h3" }) {
  return (
    <article className="park group relative">
      <div className="headlamps relative aspect-video overflow-hidden rounded-md bg-panel">
        <CarImage car={car} sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" decorative />
      </div>
      <Heading className="mt-4 text-xl">
        <Link href={car.href} className="after:absolute after:inset-0 group-hover:underline group-hover:decoration-lamp group-hover:underline-offset-4">
          {car.name} <span className="font-normal text-muted">{car.generation}</span>
        </Link>
      </Heading>
      <p className="mt-0.5 text-sm text-muted">
        {yearRange(car.years)}, {car.bodyTypes.map(bodyLabel).join(" / ").toLowerCase().replace("suv", "SUV")}
      </p>
      <p className="mt-2.5 text-[0.95rem]">{car.summary}</p>
      <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <div className="flex gap-1.5"><dt className="text-muted">Est. price</dt><dd className="tabular-nums">{moneyRange(car.costs.price)}</dd></div>
        <div className="flex gap-1.5"><dt className="text-muted">Reliability</dt><dd className="tabular-nums">{car.scores.reliability}/10</dd></div>
      </dl>
    </article>
  );
}
