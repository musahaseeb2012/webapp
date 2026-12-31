import type { CarSummary } from "@/lib/car-summary";
import { CarCard } from "./car-card";
import { EstimateNote } from "./estimate-note";
import { PageHeader } from "./page-header";

/** Shared layout for the make, model and model-year listings. */
export function CarGridPage({ cars, ...header }: { cars: CarSummary[] } & React.ComponentProps<typeof PageHeader>) {
  return (
    <>
      <PageHeader {...header} />
      <div className="wrap">
        <div className="grid gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {cars.map((car) => <CarCard key={car.slug} car={car} headingLevel="h2" />)}
        </div>
        <div className="mt-14"><EstimateNote /></div>
      </div>
    </>
  );
}
