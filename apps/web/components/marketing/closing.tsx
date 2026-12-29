import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { Photo } from "@/components/kit/photo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const QUESTIONS = [
  ["Do I have to buy new machines?", "No. It runs in the browser on any computer, tablet or phone. Bills print on network thermal printers, 58 or 80 mm, or on any printer your computer already uses."],
  ["Is GST handled?", "Yes. You set the rate on each dish, every bill shows the tax inside the price, and the GST report downloads as a sheet for your accountant."],
  ["Can I change my plan later?", "Ask for it in Settings. Once the payment is in, the extra screens open up. Your menu, guests and past bills stay as they are."],
  ["What happens after the free days?", "Pick a plan and carry on where you stopped. If you do not, new orders wait, but your reports and past bills stay open to you. Nothing is charged, because we never ask for a card."],
  ["Can we run it on our own server?", "Yes. Any plan can be installed on a server you control, with only that plan's features in it."],
  ["I have more than one outlet.", "The plan table shows how many outlets each plan covers. Enterprise also puts all of them side by side, so you can see which one needs you."],
];

export function Questions() {
  return (
    <section id="questions" className="scroll-mt-16 bg-background">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.6fr] lg:py-28">
        <h2 className="font-heading text-4xl font-semibold tracking-[-0.025em] sm:text-5xl">Before you ask your nephew</h2>
        <div className="divide-y border-y">
          {QUESTIONS.map(([question, answer]) => (
            <details key={question} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">{question}<ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" /></summary>
              <p className="max-w-2xl pb-6 leading-relaxed text-muted-foreground">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function LastCall() {
  return (
    <section className="relative isolate overflow-hidden bg-sidebar text-white">
      <Photo name="marketing/copper-bowl" className="absolute inset-0 -z-20 size-full" />
      <div className="absolute inset-0 -z-10 bg-black/60" />
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-5 py-24 sm:px-8 lg:flex-row lg:items-center lg:py-36">
        <div><h2 className="max-w-2xl font-heading text-4xl font-semibold tracking-[-0.025em] sm:text-5xl">Take your first order tonight</h2><p className="mt-3 text-lg">Add your dishes, set your tables, and start billing.</p></div>
        <Link href="/register" className={cn(buttonVariants({ size: "lg" }), "h-13 bg-sidebar-primary px-8 text-base text-sidebar-primary-foreground hover:opacity-90")}>Start free for 14 days</Link>
      </div>
    </section>
  );
}
