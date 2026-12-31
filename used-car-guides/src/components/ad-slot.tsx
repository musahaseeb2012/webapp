import { site } from "@/lib/site";

/**
 * Optional advertising position. Renders nothing unless NEXT_PUBLIC_ADS_ENABLED is "true".
 * Put your ad network's tag inside the inner div; its fixed height prevents layout shift.
 */
export function AdSlot({ id }: { id: string }) {
  if (!site.ads.enabled) return null;
  return (
    <aside aria-label="Advertisement" className="wrap my-14">
      <p className="mb-1.5 text-xs text-muted">Advertisement</p>
      <div data-ad-slot={id} className="grid h-64 place-items-center rounded-md border border-line bg-panel md:h-32" />
    </aside>
  );
}
