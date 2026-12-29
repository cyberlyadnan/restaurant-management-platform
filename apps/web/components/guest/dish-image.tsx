import { dishPhoto, photoUrl } from "@/lib/dish-photos";
import { cn } from "@/lib/utils";

/** The dish's own photo, or one of that dish from our library until the restaurant adds it. */
export function DishImage({ name, category, imageUrl, className }: { name: string; category?: string; imageUrl?: string | null; className?: string }) {
  if (imageUrl) {
    // eslint-disable-next-line @next/next/no-img-element -- any host the restaurant uses
    return <img src={imageUrl} alt="" loading="lazy" decoding="async" className={cn("object-cover", className)} />;
  }
  const slug = dishPhoto(name, category);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already sized and compressed
    <img
      src={photoUrl(slug, "small")}
      srcSet={`${photoUrl(slug, "small")} 320w, ${photoUrl(slug)} 800w`}
      sizes="auto, 150px"
      alt=""
      loading="lazy"
      decoding="async"
      className={cn("bg-muted object-cover", className)}
    />
  );
}
