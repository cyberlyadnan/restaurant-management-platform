import { Photo } from "@/components/kit/photo";
import { cn } from "@/lib/utils";

const KITCHENS = [
  { photo: "table", title: "Restaurants", text: "Table plan, QR ordering, kitchen screens and split bills.", className: "col-span-2 row-span-2", big: true },
  { photo: "pizzeria", title: "Pizzerias", text: "Sizes and toppings as choices on the dish.", className: "col-span-2" },
  { photo: "cafe", title: "Cafes", text: "Quick counter bills, points for regulars.", className: "" },
  { photo: "bakery", title: "Bakeries", text: "Recipes that count the butter and flour.", className: "" },
  { photo: "sweets", title: "Sweet shops", text: "Festival offers with their own code.", className: "" },
  { photo: "chai", title: "Tea stalls", text: "Billing on the phone in your pocket.", className: "" },
  { photo: "plating", title: "Cloud kitchens", text: "Your own ordering website, no tables needed.", className: "col-span-2" },
];

/** Who it is for, shown by what they cook. */
export function Kitchens() {
  return (
    <section className="bg-background">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
        <h2 className="max-w-2xl font-heading text-4xl font-semibold tracking-[-0.025em] sm:text-5xl">Whatever you serve, it fits your kitchen</h2>
        <ul className="mt-10 grid auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[14rem] sm:gap-4 lg:grid-cols-4">
          {KITCHENS.map((k) => (
            <li key={k.title} className={cn("group relative isolate flex items-end overflow-hidden rounded-3xl bg-sidebar text-white", k.className)}>
              <Photo name={`marketing/${k.photo}`} sizes={k.className ? "(min-width: 1024px) 560px, 100vw" : "(min-width: 1024px) 280px, 50vw"} className="absolute inset-0 -z-20 size-full transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transform-none" />
              <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/85 via-black/30 to-transparent" />
              <div className={cn("p-4 sm:p-5", k.big && "sm:p-7")}>
                <h3 className={cn("font-heading text-xl font-semibold tracking-tight", k.big && "text-3xl sm:text-4xl")}>{k.title}</h3>
                <p className={cn("mt-1 text-sm leading-snug text-white/90", k.big && "max-w-sm sm:text-base")}>{k.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
