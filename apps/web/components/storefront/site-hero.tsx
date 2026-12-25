import { Clock, MapPin, Phone } from "lucide-react";
import { cn } from "@/lib/utils";
import { hoursText, type Site } from "./site";

type HeroSite = Pick<Site, "restaurantName" | "branchName" | "logoUrl" | "headline" | "about" | "heroUrl" | "opensAt" | "closesAt" | "closedDays" | "address" | "phone"> & { openNow?: boolean };

/** Top of the restaurant's site. The editor shows the same piece as its preview. */
export function SiteHero({ site, children, compact = false }: { site: HeroSite; children?: React.ReactNode; compact?: boolean }) {
  return (
    <header className="bg-sidebar text-sidebar-foreground">
      <div className={cn("mx-auto grid max-w-6xl", site.heroUrl && !compact && "lg:grid-cols-2")}>
        <div className={cn("flex flex-col justify-center px-5", compact ? "py-8" : "py-10 sm:px-8 sm:py-16")}>
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- any host the restaurant uses */}
            {site.logoUrl && <img src={site.logoUrl} alt="" className="size-11 rounded-xl bg-white object-contain" />}
            <p className="font-medium text-white">
              {site.restaurantName}
              <span className="block text-sm font-normal text-sidebar-foreground">{site.branchName}</span>
            </p>
          </div>
          <h1 className={cn("mt-7 font-heading font-semibold tracking-tight text-white", compact ? "text-3xl" : "text-4xl sm:text-6xl")}>
            {site.headline || site.restaurantName}
          </h1>
          {site.about && <p className="mt-4 max-w-lg text-base leading-relaxed">{site.about}</p>}
          {children && <div className="mt-7 flex flex-wrap gap-3">{children}</div>}
          <ul className="mt-8 space-y-2.5 border-t border-sidebar-border pt-6 text-sm">
            <li className="flex gap-3">
              <Clock className="mt-0.5 size-4 shrink-0 text-sidebar-primary" />
              <span>{site.openNow !== undefined && <span className="font-medium text-white">{site.openNow ? "Open now. " : "Closed now. "}</span>}{hoursText(site)}</span>
            </li>
            {site.address && (
              <li>
                <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${site.restaurantName} ${site.address}`)}`} target="_blank" rel="noreferrer" className="flex gap-3 hover:text-white">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-sidebar-primary" /> {site.address}
                </a>
              </li>
            )}
            {site.phone && (
              <li>
                <a href={`tel:${site.phone}`} className="flex gap-3 hover:text-white"><Phone className="mt-0.5 size-4 shrink-0 text-sidebar-primary" /> {site.phone}</a>
              </li>
            )}
          </ul>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- any host the restaurant uses */}
        {site.heroUrl && <img src={site.heroUrl} alt="" className={cn("w-full object-cover", compact ? "h-40" : "h-64 lg:h-full lg:min-h-[32rem]")} />}
      </div>
    </header>
  );
}
