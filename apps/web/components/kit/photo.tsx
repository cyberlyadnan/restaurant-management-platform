import { cn } from "@/lib/utils";

/** A wide photo from public/photos. Each one is saved at 900 and 1920 pixels. */
export function Photo({ name, alt = "", sizes = "100vw", eager = false, className }: { name: string; alt?: string; sizes?: string; eager?: boolean; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already sized and compressed
    <img
      src={`/photos/${name}-s.webp`}
      srcSet={`/photos/${name}-s.webp 900w, /photos/${name}.webp 1920w`}
      sizes={sizes}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
      decoding={eager ? "sync" : "async"}
      className={cn("object-cover", className)}
    />
  );
}
