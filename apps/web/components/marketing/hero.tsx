import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SampleBill } from "@/components/kit/sample-bill";

const HOURS = [["12", 38], ["1", 62], ["2", 44], ["3", 14], ["4", 10], ["5", 18], ["6", 34], ["7", 70], ["8", 96]] as const;
const TABLES = [["1", "paid"], ["2", "on"], ["3", "on"], ["4", "bill"], ["5", "free"], ["6", "on"], ["7", "on"], ["8", "free"], ["9", "on"], ["10", "held"]] as const;
const TABLE_STYLE = { on: "bg-primary text-primary-foreground", bill: "bg-marigold-400 text-[#1c1203]", held: "ring-1 ring-inset ring-primary text-primary", free: "bg-muted text-muted-foreground", paid: "bg-muted text-muted-foreground" };

export function Hero() {
  return (
    <section className="overflow-hidden border-b border-border bg-background text-muted-foreground">
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pt-14 pb-20 sm:px-8 lg:grid-cols-[1.08fr_1fr] lg:gap-10 lg:pt-20 lg:pb-28">
        <div>
          <h1 className="font-heading text-[clamp(2.75rem,6.4vw,5rem)] leading-[0.98] font-semibold tracking-[-0.035em] text-foreground">
            Run a full house. Know the profit by closing.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed">
            Billing, kitchen, table QR, stock and reports on the tablet, phone or computer you already have. Built for Indian restaurants, cafes and cloud kitchens.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link href="/register" className={cn(buttonVariants({ size: "lg" }), "h-12 px-7 text-base")}>Start free for 14 days</Link>
            <Link href="#evening" className="font-medium text-foreground underline decoration-primary decoration-2 underline-offset-8 hover:opacity-80">Watch one table&apos;s evening</Link>
          </div>
          <p className="mt-5 text-sm">No card needed. Your menu can be in by this evening.</p>
        </div>

        <div className="relative mx-auto w-full max-w-lg pb-10 lg:max-w-none" role="img" aria-label="Tonight's sales and tables on a screen, with a bill for table 4 printing in front">
          <div className="rounded-2xl bg-card p-5 shadow-card ring-1 ring-border sm:p-6">
            <div className="flex items-baseline justify-between"><p className="text-sm">Friday, so far</p><p className="text-sm font-medium text-success">18% up on last Friday</p></div>
            <p className="mt-1 font-heading text-4xl font-semibold tracking-tight text-foreground">₹84,260</p>
            <div className="mt-6 flex h-28 items-end gap-1.5 sm:pr-[13.5rem] lg:pr-[14rem]">
              {HOURS.map(([hour, value], index) => (
                <div key={hour} className="flex h-full flex-1 flex-col justify-end gap-1.5 text-center text-[0.65rem]">
                  <div className={index === HOURS.length - 1 ? "rounded-t bg-marigold-400" : "rounded-t bg-primary"} style={{ height: `${value}%` }} />{hour}
                </div>
              ))}
            </div>
            <div className="mt-6 grid grid-cols-5 gap-2 sm:w-[calc(100%-13.5rem)] lg:w-[calc(100%-14rem)]">
              {TABLES.map(([n, state]) => <span key={n} className={`flex aspect-square items-center justify-center rounded-lg font-heading text-sm font-semibold ${TABLE_STYLE[state]}`}>{n}</span>)}
            </div>
            <p className="mt-3 text-xs">5 tables eating, 1 asking for the bill</p>
          </div>
          <div className="relative mx-auto mt-6 w-60 sm:absolute sm:top-20 sm:-right-2 sm:mt-0 lg:-right-4">
            <div className="relative z-10 h-3 rounded-full bg-foreground/90 ring-1 ring-border" />
            <div className="mx-2 -mt-1.5 overflow-hidden pb-6">
              <div className="animate-print-out"><SampleBill /><div className="h-2 bg-[linear-gradient(135deg,#fff_50%,transparent_50%),linear-gradient(225deg,#fff_50%,transparent_50%)] bg-[length:10px_10px]" /></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
