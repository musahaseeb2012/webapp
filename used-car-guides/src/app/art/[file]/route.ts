import { artVariants, renderCarArt } from "@/lib/car-art";
import { getCars } from "@/lib/content";

/** Placeholder illustrations, generated at build time from each guide's body type and paint. */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return files().map(({ file }) => ({ file }));
}

function files() {
  return getCars().flatMap((car) =>
    artVariants.map((variant) => ({ car, variant, file: `${car.slug}${variant === "still" ? "" : `-${variant}`}.svg` })),
  );
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const art = files().find((f) => f.file === file);
  if (!art) return new Response("Not found", { status: 404 });
  return new Response(renderCarArt({ body: art.car.bodyTypes[0], paint: art.car.paint, variant: art.variant }), {
    headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400" },
  });
}
