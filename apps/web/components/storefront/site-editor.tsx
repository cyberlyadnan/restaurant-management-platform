"use client";

import { SITE_THEMES, type SiteDto } from "@nodedr-restaurant/types";
import { Copy, ExternalLink, QrCode, Send } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Field } from "@/components/kit/form";
import { Panel } from "@/components/kit/page";
import { StyledQr } from "@/components/kit/styled-qr";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useBranchMutation } from "@/hooks/use-branch-api";
import type { BranchSettings, RestaurantSettings } from "@/hooks/use-settings";
import { downloadSvg } from "@/lib/download";
import { cn } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";
import { WEEKDAYS } from "./site";
import { SiteHero } from "./site-hero";
import { themeOf, themeStyle } from "./theme";
import { copyText } from "@/lib/copy";

export function SiteEditor({ initial, restaurant, branch }: { initial: SiteDto; restaurant: RestaurantSettings; branch: BranchSettings }) {
  const [form, setForm] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const qr = useRef<SVGSVGElement>(null);
  const save = useBranchMutation<SiteDto, SiteDto>((body) => ({ method: "put", path: "/storefront", body }), {
    invalidates: ["storefront"],
    success: (site) => (site.isPublished ? "Saved. Your page is live." : "Saved as a draft"),
  });
  const set = <K extends keyof SiteDto>(key: K, value: SiteDto[K]) => setForm({ ...form, [key]: value });
  const submit = (next: SiteDto) => {
    setForm(next);
    save.mutate(next, { onSuccess: () => setSaved(next) });
  };
  const url = `${window.location.origin}/site/${saved.slug}`;
  const toggles = [
    { key: "acceptsDelivery", label: "Delivery orders" },
    { key: "acceptsPickup", label: "Pickup orders" },
    { key: "acceptsBookings", label: "Table bookings" },
  ] as const;

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[1fr_25rem]">
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          submit(form);
        }}
      >
        <Panel title="What guests read">
          <div className="space-y-4">
            <Field label="Headline" hint={`Leave it empty to show ${restaurant.name}.`}>{(id) => <Input id={id} maxLength={90} placeholder="Wood-fired pizza, ten minutes away" value={form.headline} onChange={(e) => set("headline", e.target.value)} />}</Field>
            <Field label="About you">{(id) => <Textarea id={id} rows={3} maxLength={900} placeholder="What you cook, and what people come back for." value={form.about} onChange={(e) => set("about", e.target.value)} />}</Field>
            <Field label="Photo link" hint="A wide photo of your food or your room.">{(id) => <Input id={id} placeholder="https://" value={form.heroUrl ?? ""} onChange={(e) => set("heroUrl", e.target.value || null)} />}</Field>
            <div>
              <p className="mb-1.5 text-sm font-medium">Colours</p>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Colours">
                {SITE_THEMES.map((key) => {
                  const theme = themeOf(key);
                  return (
                    <button key={key} type="button" role="radio" aria-checked={form.theme === key} onClick={() => set("theme", key)} className={cn("flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium ring-1 outline-none focus-visible:ring-2 focus-visible:ring-ring", form.theme === key ? "bg-accent text-accent-foreground ring-primary/40" : "text-muted-foreground ring-border")}>
                      <span className="flex overflow-hidden rounded-full">{[theme.ink, theme.primary, theme.accent].map((c) => <span key={c} className="h-4 w-2" style={{ background: c }} />)}</span> {theme.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </Panel>
        <Panel title="Orders and hours">
          <div className="space-y-5">
            <ul className="divide-y rounded-xl ring-1 ring-border">
              {toggles.map(({ key, label }) => (
                <li key={key}><label className="flex items-center justify-between px-4 py-3 text-sm font-medium">{label}<Switch checked={form[key]} onCheckedChange={(on) => set(key, on)} /></label></li>
              ))}
            </ul>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Field label="Opens">{(id) => <Input id={id} type="time" value={form.opensAt ?? ""} onChange={(e) => set("opensAt", e.target.value || null)} />}</Field>
              <Field label="Closes">{(id) => <Input id={id} type="time" value={form.closesAt ?? ""} onChange={(e) => set("closesAt", e.target.value || null)} />}</Field>
              <Field label="Smallest order">{(id) => <Input id={id} type="number" min={0} value={form.minOrder} onChange={(e) => set("minOrder", Number(e.target.value))} />}</Field>
              <Field label="Usually ready in">{(id) => <Input id={id} type="number" min={5} max={240} value={form.prepMinutes} onChange={(e) => set("prepMinutes", Number(e.target.value))} />}</Field>
            </div>
            <div>
              <p className="mb-1.5 text-sm font-medium">Closed on</p>
              <div className="flex flex-wrap gap-1.5">
                {WEEKDAYS.map((name, day) => {
                  const shut = form.closedDays.includes(day);
                  return <button key={name} type="button" aria-pressed={shut} onClick={() => set("closedDays", shut ? form.closedDays.filter((d) => d !== day) : [...form.closedDays, day].sort())} className={cn("h-9 rounded-lg px-3 text-sm font-medium ring-1 outline-none focus-visible:ring-2 focus-visible:ring-ring", shut ? "bg-foreground text-background ring-foreground" : "text-muted-foreground ring-border")}>{name.slice(0, 3)}</button>;
                })}
              </div>
            </div>
            <Field label="Delivery note" hint="Shown under the address, for example the areas you reach.">{(id) => <Input id={id} maxLength={200} value={form.deliveryNote ?? ""} onChange={(e) => set("deliveryNote", e.target.value || null)} />}</Field>
          </div>
        </Panel>
        <Panel title="Address of the page">
          <Field label="Your part of the link" hint={`${window.location.host}/site/${form.slug || "…"}`}>
            {(id) => <Input id={id} required minLength={3} maxLength={40} pattern="[a-z0-9]+(-[a-z0-9]+)*" title="Small letters, numbers and single dashes" value={form.slug} onChange={(e) => set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} />}
          </Field>
        </Panel>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" size="lg" variant={form.isPublished ? "default" : "outline"} disabled={save.isPending}>{form.isPublished ? "Save changes" : "Save draft"}</Button>
          <Button type="button" size="lg" variant={form.isPublished ? "outline" : "default"} disabled={save.isPending} onClick={(e) => e.currentTarget.form?.reportValidity() && submit({ ...form, isPublished: !form.isPublished })}>{form.isPublished ? "Take the page down" : "Publish the page"}</Button>
        </div>
      </form>

      <div className="space-y-5 xl:sticky xl:top-0">
        <Panel title={saved.isPublished ? "Your page is live" : "Not published yet"} description={saved.isPublished ? undefined : "Only you can see this preview."}>
          {saved.isPublished && (
            <div className="mb-5 flex items-center gap-4">
              <StyledQr value={url} svgRef={qr} className="size-28 shrink-0 rounded-lg ring-1 ring-border" />
              <div className="flex min-w-0 flex-col items-start gap-2">
                <a href={url} target="_blank" rel="noreferrer" className={buttonVariants({ size: "sm" })}><ExternalLink /> Open page</a>
                <Button size="sm" variant="outline" onClick={() => copyText(url).then(() => toast.success("Link copied"))}><Copy /> Copy link</Button>
                <Button size="sm" variant="outline" onClick={() => qr.current && downloadSvg(qr.current, `${saved.slug}-qr.svg`)}><QrCode /> Save QR</Button>
                <a href={whatsappLink("", `Order directly from ${restaurant.name}: ${url}`)} target="_blank" rel="noreferrer" className={buttonVariants({ size: "sm", variant: "outline" })}><Send /> Share</a>
              </div>
            </div>
          )}
          <div className="overflow-hidden rounded-2xl ring-1 ring-border" style={themeStyle(form.theme)} inert>
            <SiteHero compact site={{ ...form, restaurantName: restaurant.name, logoUrl: restaurant.logoUrl, branchName: branch.name, address: branch.address, phone: branch.phone }}>
              <span className="rounded-lg bg-sidebar-primary px-4 py-2 text-sm font-medium text-[#1c1203]">{form.acceptsDelivery || form.acceptsPickup ? "Order now" : "See the menu"}</span>
              {form.acceptsBookings && <span className="rounded-lg px-4 py-2 text-sm font-medium text-white ring-1 ring-white/25">Book a table</span>}
            </SiteHero>
          </div>
        </Panel>
      </div>
    </div>
  );
}
