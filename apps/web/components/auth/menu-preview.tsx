import { DishImage } from "@/components/guest/dish-image";
import { OfferBanner } from "@/components/guest/offer-banner";

const DISHES = [["Paneer Tikka", "₹280"], ["Butter Chicken", "₹480"], ["Garlic Naan", "₹90"]];

/** The QR menu a new owner is about to get, with their own name already on it. */
export function MenuPreview({ name }: { name: string }) {
  const title = name.trim() || "Your restaurant";
  return (
    <div aria-hidden className="w-80">
      <div className="overflow-hidden rounded-[2.75rem] border-[10px] border-[#0a1510] bg-[#f6f4ef] text-[#1c2420] shadow-2xl">
        <div className="flex items-center gap-3 px-5 pt-6 pb-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-hero font-heading text-lg font-semibold text-white">{title[0].toUpperCase()}</span>
          <span className="min-w-0"><span className="block truncate font-heading text-lg leading-tight font-semibold">{title}</span><span className="block text-sm text-[#5c6560]">Table 4</span></span>
        </div>
        <OfferBanner offer={{ name: "Weekday lunch", code: "LUNCH15", type: "PERCENT", value: 15, minOrder: 500, maxDiscount: null }} dish={{ name: "Chicken Biryani" }} className="mx-3 h-40" />
        <ul className="mt-3 divide-y divide-black/8 bg-white px-4">
          {DISHES.map(([dish, price]) => (
            <li key={dish} className="flex items-center gap-3 py-3">
              <span className="min-w-0 flex-1"><span className="block truncate font-medium">{dish}</span><span className="block text-sm text-[#5c6560]">{price}</span></span>
              <DishImage name={dish} className="size-14 rounded-xl" />
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-6 text-center">What your guests see when they scan the table</p>
    </div>
  );
}
