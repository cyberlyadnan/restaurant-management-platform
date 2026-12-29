import { money } from "@/lib/format";
import type { GuestActiveOffer } from "@/lib/guest-menu";
import { cn } from "@/lib/utils";
import { DishImage } from "./dish-art";

const LOOKS = [
  { card: "bg-hero text-white", code: "border-white/45", quiet: "text-white/85", band: "var(--hero-line)" },
  { card: "bg-[#f6b73c] text-[#2b1a02]", code: "border-[#2b1a02]/45", quiet: "text-[#4a3004]", band: "#f9c863" },
  { card: "bg-[#a8321f] text-white", code: "border-white/45", quiet: "text-white/90", band: "#bb4632" },
  { card: "bg-[#233a7a] text-white", code: "border-white/45", quiet: "text-white/85", band: "#31498c" },
];

/** "Weekend feast" from "Weekend feast: 15% off", and "Your first visit" from "₹100 off your first visit". The figure is already in large type. */
function occasion(name: string) {
  const amount = String.raw`(?:₹\s*)?\d[\d,.]*\s*%?\s*off`;
  const text = name.replace(new RegExp(`^\\s*${amount}\\s*(?:on|for)?\\s*`, "i"), "").replace(new RegExp(`:?\\s*${amount}.*$`, "i"), "").trim();
  return text ? text[0].toUpperCase() + text.slice(1) : "Special offer";
}

/** One offer, drawn like a shop-window poster. */
export function OfferBanner({ offer, index = 0, dish, className }: { offer: Omit<GuestActiveOffer, "id">; index?: number; /** Its picture sits on the right. */ dish?: { name: string; imageUrl?: string | null }; className?: string }) {
  const look = LOOKS[index % LOOKS.length];
  const terms = [offer.minOrder > 0 && `On bills above ${money(offer.minOrder)}`, offer.type === "PERCENT" && offer.maxDiscount && `${offer.minOrder > 0 ? "up" : "Up"} to ${money(offer.maxDiscount)}`].filter(Boolean).join(", ");
  return (
    <article className={cn("relative isolate flex h-44 min-w-0 flex-col justify-between overflow-hidden rounded-3xl p-5", look.card, className)}>
      <svg aria-hidden viewBox="0 0 320 176" preserveAspectRatio="xMaxYMid slice" className="absolute inset-0 -z-10 size-full" fill="none"><circle cx="292" cy="96" r="92" fill={look.band} /></svg>
      <DishImage name={dish?.name ?? "Biryani"} imageUrl={dish?.imageUrl} className="absolute -right-8 bottom-1/2 -z-10 size-34 translate-y-1/2 rounded-full shadow-xl [&>svg]:size-full" />
      <div className="max-w-[68%]">
        <p className={cn("line-clamp-1 text-sm font-medium", look.quiet)}>{occasion(offer.name)}</p>
        <p className="mt-0.5 font-heading text-[2.1rem] leading-none font-bold tracking-tight">{offer.type === "PERCENT" ? `${offer.value}%` : money(offer.value)} off</p>
        {terms && <p className={cn("mt-2 text-[0.8rem] leading-snug", look.quiet)}>{terms}</p>}
      </div>
      <p className="flex items-center gap-2 text-[0.8rem]">
        <span className={cn("rounded-lg border border-dashed px-2.5 py-1 font-mono text-sm font-bold", look.code)}>{offer.code}</span>
        <span className={look.quiet}>at billing</span>
      </p>
    </article>
  );
}

/** Swipe from one offer to the next. */
export function OfferRail({ offers, dishes, className }: { offers: GuestActiveOffer[]; dishes: { name: string; imageUrl?: string | null }[]; className?: string }) {
  if (offers.length === 0) return null;
  return (
    <ul aria-label="Offers" className={cn("no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4", className)}>
      {offers.map((offer, i) => (
        <li key={offer.id} className={cn("shrink-0 snap-center", offers.length === 1 ? "w-full" : "w-[88%] sm:w-[22rem]")}>
          <OfferBanner offer={offer} index={i} dish={dishes.length ? dishes[(i * 2) % dishes.length] : undefined} />
        </li>
      ))}
    </ul>
  );
}
