"use client";

import { useEffect, useState } from "react";
import type { CarSummary } from "@/lib/car-summary";

/** Seconds to cross the line. A higher sample performance score is quicker. */
const seconds = (car: CarSummary) => 4.6 - car.scores.performance * 0.25;

/** For fun: the compared cars race, paced by the sample performance score shown in the table. */
export function DragRace({ cars }: { cars: CarSummary[] }) {
  const [run, setRun] = useState<"ready" | "racing" | "done">("ready");
  const slowest = Math.max(...cars.map(seconds));
  const best = Math.max(...cars.map((c) => c.scores.performance));
  const winners = cars.filter((c) => c.scores.performance === best).map((c) => `${c.name} ${c.generation}`);

  useEffect(() => {
    if (run !== "racing") return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setRun("done"), still ? 0 : slowest * 1000 + 100);
    return () => clearTimeout(timer);
  }, [run, slowest]);

  return (
    <section aria-labelledby="race" className="mt-16 overflow-hidden rounded-md bg-panel p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="race" className="text-2xl">Drag race</h2>
          <p className="mt-1.5 text-sm text-muted">Just for fun. Paced by our sample performance scores, not real test times.</p>
        </div>
        <button type="button" disabled={run === "racing"} onClick={() => setRun(run === "done" ? "ready" : "racing")} className="button disabled:opacity-60">
          {run === "done" ? "Back to the line" : run === "racing" ? "Racing" : "Start the race"}
        </button>
      </div>
      <ul className="race mt-6" data-run={run}>
        {cars.map((car) => (
          <li key={car.slug} className="race-lane" style={{ "--time": `${seconds(car)}s` } as React.CSSProperties}>
            <span className="text-sm text-muted">{car.name} {car.generation}, {car.scores.performance}/10</span>
            <div className="race-track">
              <div className="race-car">
                {["car", "rolling"].map((variant) => (
                  // Vector files need no resizing.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={variant} src={`/art/${car.slug}-${variant}.svg`} alt="" width={1160} height={396} className={variant === "car" ? "race-still" : "race-rolling"} />
                ))}
              </div>
            </div>
          </li>
        ))}
      </ul>
      <p role="status" className="mt-4 min-h-7 text-lg font-semibold">
        {run === "done" && (winners.length > 1 ? `Dead heat: ${winners.join(" and ")}` : `${winners[0]} wins`)}
      </p>
    </section>
  );
}
