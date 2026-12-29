import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import type { Site } from "@/components/storefront/site";
import { SitePage } from "@/components/storefront/site-page";

export const dynamic = "force-dynamic";

// Rendered on the server so search engines and WhatsApp previews see the restaurant.
const load = cache(async (slug: string): Promise<Site | null> => {
  const base = process.env.BACKEND_URL ?? "http://localhost:4000";
  const res = await fetch(`${base}/api/v1/public/sites/${encodeURIComponent(slug)}`, { cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("The restaurant page did not load");
  return res.json();
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const site = await load((await params).slug);
  if (!site) return { title: { absolute: "Page not found" } };
  const title = `${site.restaurantName}, ${site.branchName}`;
  const description = site.about || site.headline || "See the menu, order and book a table.";
  return { title: { absolute: title }, description, openGraph: { title, description, images: site.heroUrl ? [site.heroUrl] : undefined } };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const site = await load((await params).slug);
  if (!site) notFound();
  return <SitePage site={site} />;
}
