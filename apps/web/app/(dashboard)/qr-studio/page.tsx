"use client";

import { dishPhoto, photoUrl } from "@/lib/dish-photos";
import { Download, Printer, QrCode } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { FeatureGate } from "@/components/kit/feature-gate";
import { Field, NativeSelect, Segmented } from "@/components/kit/form";
import { EmptyState, PageHeader, Panel } from "@/components/kit/page";
import { PALETTES, type Palette } from "@/components/qr-studio/palettes";
import { Pamphlet, PAMPHLET_DESIGNS, PAMPHLET_SIZES, type PamphletContent, type PamphletDesign } from "@/components/qr-studio/pamphlet";
import { PrintSheet } from "@/components/kit/print-sheet";
import { StyledQr, type QrShape } from "@/components/kit/styled-qr";
import { CARD_DESIGNS, CARD_FORMATS, QrTableCard, type CardContent, type CardDesign, type CardFormat } from "@/components/qr-studio/table-card";
import { tableName } from "@/components/tables/table-status";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useBranch } from "@/hooks/use-branch";
import { useBranchMutation, useBranchQuery } from "@/hooks/use-branch-api";
import { useEntitlements } from "@/hooks/use-entitlements";
import { useMenuItems } from "@/hooks/use-menu";
import { useSettings } from "@/hooks/use-settings";
import { useFloors, type RestaurantTable } from "@/hooks/use-tables";
import { downloadSvg } from "@/lib/download";
import { money } from "@/lib/format";
import { cn } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";

export default function QrStudioPage() {
  return (
    <FeatureGate feature="qr_studio">
      <Studio />
    </FeatureGate>
  );
}

function Studio() {
  const { branchId } = useBranch();
  const { data: settings } = useSettings(branchId);
  const [view, setView] = useState<"tables" | "pamphlet">("tables");
  return (
    <>
      <PageHeader title="QR studio" description="Cards for your tables and pamphlets for the street, ready to print or save as PDF.">
        <Segmented label="What to make" value={view} onChange={setView} options={[{ value: "tables", label: "Table QR cards" }, { value: "pamphlet", label: "Pamphlet" }]} />
      </PageHeader>
      {!settings ? <Skeleton className="h-[34rem] rounded-2xl" /> : view === "tables" ? <TableCards settings={settings} /> : <PamphletMaker settings={settings} />}
    </>
  );
}

type Settings = NonNullable<ReturnType<typeof useSettings>["data"]>;

function PalettePicker({ value, onChange }: { value: Palette; onChange: (palette: Palette) => void }) {
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">Colours</p>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Colours">
        {PALETTES.map((p) => (
          <button
            key={p.key}
            type="button"
            role="radio"
            aria-checked={value.key === p.key}
            aria-label={p.name}
            title={p.name}
            onClick={() => onChange(p)}
            className={cn("size-10 rounded-full ring-offset-2 ring-offset-card outline-none focus-visible:ring-2 focus-visible:ring-ring", value.key === p.key ? "ring-2 ring-primary" : "ring-1 ring-border")}
            style={{ background: `linear-gradient(135deg, ${p.base} 50%, ${p.accent} 50%)` }}
          />
        ))}
      </div>
    </div>
  );
}

const SHAPES: { value: QrShape; label: string }[] = [{ value: "round", label: "Smooth" }, { value: "dots", label: "Dots" }, { value: "square", label: "Classic" }];

function TableCards({ settings }: { settings: Settings }) {
  const { branchId } = useBranch();
  const { has } = useEntitlements();
  const { data: floors } = useFloors(branchId);
  const ordering = has("qr_ordering");
  const [design, setDesign] = useState<CardDesign>("arch");
  const [format, setFormat] = useState<CardFormat>("tent");
  const [palette, setPalette] = useState(PALETTES[0]);
  const [shape, setShape] = useState<QrShape>("round");
  const [headline, setHeadline] = useState(ordering ? "Scan to order" : "Scan for the menu");
  const [note, setNote] = useState(ordering ? "Order, call a waiter or ask for the bill from your phone." : "Point your camera at the code to see today's menu.");
  const [skipped, setSkipped] = useState<Set<string>>(new Set());
  const [printing, setPrinting] = useState(false);
  const qrRef = useRef<SVGSVGElement>(null);
  const makeCode = useBranchMutation<string>((id) => ({ method: "post", path: `/tables/${id}/qr-token` }), { invalidates: ["floors"] });

  const tables = floors?.flatMap((f) => f.tables) ?? [];
  const ready = tables.filter((t) => t.qrToken);
  const missing = tables.filter((t) => !t.qrToken);
  const chosen = ready.filter((t) => !skipped.has(t.id));
  // Before any code exists the preview still shows what the card will look like.
  const sample = chosen[0] ?? ready[0] ?? tables[0];
  const content = (table: RestaurantTable): CardContent => ({
    restaurant: settings.restaurant.name,
    table: tableName(table),
    headline,
    note,
    url: `${window.location.origin}/order/${table.qrToken ?? "preview"}`,
    logoUrl: settings.restaurant.logoUrl,
    shape,
  });

  if (floors && tables.length === 0) {
    return <Panel><EmptyState icon={QrCode} title="Add tables first" action={<Link href="/tables" className={buttonVariants()}>Go to tables</Link>}>Each table gets its own code, so orders arrive with the right table on them.</EmptyState></Panel>;
  }
  const spec = CARD_FORMATS[format];
  // A6 prints four to an A4 sheet; 90 mm stickers print six.
  const perPage = format === "tent" ? 4 : 6;
  const pages = Array.from({ length: Math.ceil(chosen.length / perPage) }, (_, i) => chosen.slice(i * perPage, (i + 1) * perPage));

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-5">
        <div className="flex min-h-[30rem] items-center justify-center overflow-hidden rounded-2xl bg-[#e4e8e1] p-6 ring-1 ring-border sm:p-10 dark:bg-[#1a2420]">
          {sample && (
            <div className="shadow-2xl" style={{ fontSize: format === "tent" ? "min(9px, 2vw)" : "min(10.5px, 2vw)" }}>
              <QrTableCard design={design} format={format} palette={palette} content={content(sample)} />
            </div>
          )}
        </div>
        <Panel title="Which tables?" action={<Button variant="ghost" size="sm" onClick={() => setSkipped(skipped.size ? new Set() : new Set(ready.map((t) => t.id)))}>{skipped.size ? "Pick all" : "Pick none"}</Button>}>
          <div className="flex flex-wrap gap-2">
            {ready.map((t) => {
              const on = !skipped.has(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    const next = new Set(skipped);
                    if (on) next.add(t.id);
                    else next.delete(t.id);
                    setSkipped(next);
                  }}
                  className={cn("h-9 rounded-lg px-3 text-sm font-medium ring-1 outline-none focus-visible:ring-2 focus-visible:ring-ring", on ? "bg-accent text-accent-foreground ring-primary/40" : "text-muted-foreground ring-border")}
                >
                  {tableName(t)}
                </button>
              );
            })}
          </div>
          {missing.length > 0 && (
            <p className="mt-4 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              {missing.length} {missing.length === 1 ? "table has" : "tables have"} no code yet.
              <Button size="sm" variant="outline" disabled={makeCode.isPending} onClick={async () => { for (const t of missing) await makeCode.mutateAsync(t.id); }}>
                {makeCode.isPending ? "Making codes…" : "Make them"}
              </Button>
            </p>
          )}
        </Panel>
      </div>
      <Panel className="lg:sticky lg:top-24" bodyClassName="space-y-5">
        <div>
          <p className="mb-1.5 text-sm font-medium">Design</p>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Design">
            {CARD_DESIGNS.map((d) => (
              <button key={d.key} type="button" role="radio" aria-checked={design === d.key} onClick={() => setDesign(d.key)} className={cn("overflow-hidden rounded-lg p-1.5 text-xs ring-1 outline-none focus-visible:ring-2 focus-visible:ring-ring", design === d.key ? "bg-accent font-medium text-accent-foreground ring-2 ring-primary" : "ring-border hover:ring-primary/40")}>
                <span className="mb-1 flex justify-center text-[2px]" aria-hidden>
                  {sample && <QrTableCard design={d.key} format="tent" palette={palette} content={content(sample)} />}
                </span>
                {d.name}
              </button>
            ))}
          </div>
        </div>
        <PalettePicker value={palette} onChange={setPalette} />
        <div>
          <p className="mb-1.5 text-sm font-medium">Code style</p>
          <Segmented label="Code style" value={shape} onChange={setShape} options={SHAPES} />
        </div>
        <Field label="Size">
          {(id) => <NativeSelect id={id} value={format} onChange={(e) => setFormat(e.target.value as CardFormat)}>{Object.entries(CARD_FORMATS).map(([key, f]) => <option key={key} value={key}>{f.label}</option>)}</NativeSelect>}
        </Field>
        <Field label="Headline">{(id) => <Input id={id} value={headline} maxLength={32} onChange={(e) => setHeadline(e.target.value)} />}</Field>
        {format === "tent" && <Field label="Line below">{(id) => <Textarea id={id} rows={2} value={note} maxLength={90} onChange={(e) => setNote(e.target.value)} />}</Field>}
        <div className="grid gap-2 border-t pt-5">
          <Button size="lg" disabled={chosen.length === 0} onClick={() => setPrinting(true)}><Printer /> Print {chosen.length} {chosen.length === 1 ? "card" : "cards"}</Button>
          <Button variant="outline" disabled={!sample?.qrToken} onClick={() => qrRef.current && sample && downloadSvg(qrRef.current, `${tableName(sample)} QR.svg`)}><Download /> {sample ? `${tableName(sample)} code as SVG` : "Code as SVG"}</Button>
          <p className="text-xs text-muted-foreground">Prints {perPage} to an A4 sheet at real size. Choose “Save as PDF” to send it to a print shop.</p>
        </div>
      </Panel>
      {sample && <div className="hidden"><StyledQr svgRef={qrRef} value={content(sample).url} shape={shape} color={palette.qr} /></div>}
      {printing && (
        <PrintSheet page="A4 portrait" onDone={() => setPrinting(false)}>
          {pages.map((list, index) => (
            <div key={index} className="print-page" style={{ width: "210mm", height: "296.8mm", display: "grid", gridTemplateColumns: `repeat(2, ${spec.width}mm)`, justifyContent: "center", alignContent: format === "tent" ? "start" : "space-evenly", columnGap: format === "tent" ? 0 : "8mm" }}>
              {list.map((t) => (
                <div key={t.id} style={{ fontSize: `${spec.width / 40}mm`, outline: "0.2mm dashed #bbb" }}>
                  <QrTableCard design={design} format={format} palette={palette} content={content(t)} />
                </div>
              ))}
            </div>
          ))}
        </PrintSheet>
      )}
    </div>
  );
}

function PamphletMaker({ settings }: { settings: Settings }) {
  const { branchId } = useBranch();
  const { has } = useEntitlements();
  const { data: menu } = useMenuItems(branchId);
  const offers = useBranchQuery<{ code: string; type: "PERCENT" | "FLAT"; value: number; isActive: boolean }[]>("offers", "/offers", { enabled: has("offers") });
  const { restaurant, branch } = settings;
  const [design, setDesign] = useState<PamphletDesign>("poster");
  const [size, setSize] = useState<keyof typeof PAMPHLET_SIZES>("A5");
  const [palette, setPalette] = useState(PALETTES[1]);
  const [shape, setShape] = useState<QrShape>("round");
  const [text, setText] = useState({
    headline: "Dinner is better together",
    detail: "Fresh from our kitchen every evening. Bring the family.",
    offer: "",
    code: "",
    link: branch.phone ? whatsappLink(branch.phone, `Hello ${restaurant.name}, I would like to order.`) : "",
    qrLabel: branch.phone ? "Scan to order on WhatsApp" : "Scan to find us",
  });
  const [picked, setPicked] = useState<string[] | null>(null);
  const [printing, setPrinting] = useState(false);
  const active = menu?.filter((i) => i.isActive) ?? [];
  const dishIds = picked ?? active.slice(0, 6).map((i) => i.id);
  const set = (key: keyof typeof text) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setText({ ...text, [key]: e.target.value });

  const content: PamphletContent = {
    restaurant: restaurant.name,
    headline: text.headline,
    detail: text.detail,
    offer: text.offer,
    code: text.code,
    dishes: dishIds.flatMap((id) => {
      const dish = active.find((i) => i.id === id);
      return dish ? [{ name: dish.name, price: money(Number(dish.price)), image: dish.imageUrl || photoUrl(dishPhoto(dish.name)), veg: dish.isVeg }] : [];
    }),
    address: branch.address ?? "",
    phone: branch.phone ?? "",
    url: text.link || window.location.origin,
    qrLabel: text.qrLabel,
    shape,
  };
  const paper = PAMPHLET_SIZES[size];

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_24rem]">
      <div className="flex justify-center overflow-hidden rounded-2xl bg-[#e4e8e1] p-5 ring-1 ring-border sm:p-10 lg:sticky lg:top-24 dark:bg-[#1a2420]">
        <div className="shadow-2xl" style={{ fontSize: "min(8.4px, 1.45vw)" }}><Pamphlet design={design} palette={palette} content={content} /></div>
      </div>
      <Panel bodyClassName="space-y-5">
        <div>
          <p className="mb-1.5 text-sm font-medium">Layout</p>
          <Segmented label="Layout" value={design} onChange={setDesign} options={PAMPHLET_DESIGNS.map((d) => ({ value: d.key, label: d.name }))} />
        </div>
        <PalettePicker value={palette} onChange={setPalette} />
        <Field label="Headline">{(id) => <Input id={id} value={text.headline} maxLength={60} onChange={set("headline")} />}</Field>
        <Field label="Details">{(id) => <Textarea id={id} rows={2} value={text.detail} maxLength={140} onChange={set("detail")} />}</Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Offer">{(id) => <Input id={id} value={text.offer} maxLength={24} placeholder="20% off" onChange={set("offer")} />}</Field>
          <Field label="Code">{(id) => <Input id={id} value={text.code} maxLength={24} placeholder="FEAST20" onChange={set("code")} />}</Field>
          {!!offers.data?.length && (
            <NativeSelect
              aria-label="Fill from an offer"
              className="col-span-2"
              value=""
              onChange={(e) => {
                const offer = offers.data?.find((o) => o.code === e.target.value);
                if (offer) setText({ ...text, code: offer.code, offer: offer.type === "PERCENT" ? `${Number(offer.value)}% off` : `${money(Number(offer.value))} off` });
              }}
            >
              <option value="">Fill in from an offer</option>
              {offers.data.filter((o) => o.isActive).map((o) => <option key={o.code} value={o.code}>{o.code}</option>)}
            </NativeSelect>
          )}
        </div>
        <Field label="Where the code leads" hint="A WhatsApp, map, website or booking link.">{(id) => <Input id={id} type="url" value={text.link} onChange={set("link")} />}</Field>
        <Field label="Text by the code">{(id) => <Input id={id} value={text.qrLabel} maxLength={40} onChange={set("qrLabel")} />}</Field>
        <div>
          <p className="mb-1.5 text-sm font-medium">Code style</p>
          <Segmented label="Code style" value={shape} onChange={setShape} options={SHAPES} />
        </div>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Dishes <span className="font-normal text-muted-foreground">({dishIds.length} of up to 12)</span></legend>
          <div className="scroll-slim max-h-52 overflow-y-auto rounded-lg border">
            {active.map((dish) => {
              const on = dishIds.includes(dish.id);
              return (
                <label key={dish.id} className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-muted">
                  <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={on} disabled={!on && dishIds.length >= 12} onChange={() => setPicked(on ? dishIds.filter((id) => id !== dish.id) : [...dishIds, dish.id])} />
                  <span className="flex-1">{dish.name}</span>
                  <span className="text-muted-foreground tabular-nums">{money(Number(dish.price))}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <div className="flex gap-2 border-t pt-5">
          <Segmented label="Paper" value={size} onChange={setSize} options={[{ value: "A5", label: "A5" }, { value: "A4", label: "A4" }]} />
          <Button className="flex-1" onClick={() => setPrinting(true)}><Printer /> Print or save PDF</Button>
        </div>
      </Panel>
      {printing && (
        <PrintSheet page={`${size} portrait`} onDone={() => setPrinting(false)}>
          <div className="print-page" style={{ width: `${paper.width}mm`, height: `${paper.height - 0.2}mm`, fontSize: `${paper.width / 60}mm` }}><Pamphlet design={design} palette={palette} content={content} /></div>
        </PrintSheet>
      )}
    </div>
  );
}
