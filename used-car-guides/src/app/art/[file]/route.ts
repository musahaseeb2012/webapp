import { renderCarArt } from "@/lib/car-art";
import { getCars } from "@/lib/content";

/** Placeholder illustrations, generated at build time from each guide's body type and paint. */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return getCars().map((car) => ({ file: `${car.slug}.svg` }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const car = getCars().find((c) => `${c.slug}.svg` === file);
  if (!car) return new Response("Not found", { status: 404 });
  return new Response(renderCarArt({ body: car.bodyTypes[0], paint: car.paint }), {
    headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400" },
  });
}
