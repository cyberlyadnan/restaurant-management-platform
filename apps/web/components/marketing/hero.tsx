import Link from "next/link";
import { Photo } from "@/components/kit/photo";
import { SampleBill } from "@/components/kit/sample-bill";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-sidebar text-sidebar-foreground">
      <div className="relative h-64 sm:h-80 lg:absolute lg:inset-y-0 lg:right-0 lg:-z-10 lg:h-auto lg:w-[66%]">
        <Photo name="marketing/feast" alt="A table full of curries, kebabs, momos and naan" eager sizes="(min-width: 1024px) 66vw, 100vw" className="size-full" />
        <div className="absolute -inset-px bg-linear-to-t from-sidebar to-60% lg:bg-linear-to-r lg:from-0% lg:via-sidebar/55 lg:via-25%" />
      </div>
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 sm:px-8 lg:min-h-[41rem] lg:grid-cols-[1.35fr_1fr] lg:py-16">
        <div className="relative -mt-10 lg:mt-0">
          <h1 className="font-heading text-[clamp(2.75rem,6.2vw,4.9rem)] leading-[0.98] font-semibold tracking-[-0.035em] text-white">
            Run a full house. Know the profit by closing.
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-white/90">
            Billing, kitchen, table QR, stock and reports on the tablet, phone or computer you already have. Built for Indian restaurants, cafes and cloud kitchens.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link href="/register" className={cn(buttonVariants({ size: "lg" }), "h-13 bg-sidebar-primary px-8 text-base text-sidebar-primary-foreground hover:opacity-90")}>Start free for 14 days</Link>
            <Link href="#evening" className="font-medium text-white underline decoration-sidebar-primary decoration-2 underline-offset-8 hover:opacity-80">Watch one table&apos;s evening</Link>
          </div>
          <p className="mt-5 text-sm text-white/80">No card needed. Your menu can be in by this evening.</p>
        </div>
        <div className="mx-auto hidden w-68 lg:block" role="img" aria-label="The bill for table 4, printing">
          <div className="relative z-10 h-3.5 rounded-full bg-[#050a08] shadow-xl" />
          <div className="mx-2 -mt-1.5 overflow-hidden pb-8">
            <div className="animate-print-out drop-shadow-2xl"><SampleBill /><div className="h-2 bg-[linear-gradient(135deg,#fff_50%,transparent_50%),linear-gradient(225deg,#fff_50%,transparent_50%)] bg-[length:10px_10px]" /></div>
          </div>
        </div>
      </div>
    </section>
  );
}
