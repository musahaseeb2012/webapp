import Image from "next/image";
import type { CarSummary } from "@/lib/car-summary";

type Props = {
  car: Pick<CarSummary, "slug" | "name" | "generation" | "image">;
  sizes: string;
  /** Load immediately. Use for the main image at the top of a page only. */
  priority?: boolean;
  /** Hide from screen readers when the car's name is right next to it. */
  decorative?: boolean;
  /** Play the drive-in when the illustration loads. Photos are unaffected. */
  arrive?: boolean;
  className?: string;
};

/** Fills its parent (which must be `relative`). Uses the licensed photo if the guide has one, else the illustration. */
export function CarImage({ car, sizes, priority, decorative, arrive, className = "" }: Props) {
  if (car.image) {
    return (
      <Image src={car.image.src} alt={decorative ? "" : car.image.alt} fill sizes={sizes} preload={priority} className={`object-cover ${className}`} />
    );
  }
  return (
    // A vector file needs no resizing, so next/image would add nothing here.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/art/${car.slug}${arrive ? "-arrive" : ""}.svg`}
      alt={decorative ? "" : `Studio illustration standing in for a photo of the ${car.name} ${car.generation}`}
      width={1600}
      height={900}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      className={`absolute inset-0 size-full object-cover ${className}`}
    />
  );
}
