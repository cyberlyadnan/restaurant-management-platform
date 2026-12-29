import { MotionConfig } from "motion/react";
import Link from "next/link";
import { LastCall, Questions } from "@/components/marketing/closing";
import { Evening } from "@/components/marketing/evening";
import { Hero } from "@/components/marketing/hero";
import { Kitchens } from "@/components/marketing/kitchens";
import { LeakCalculator } from "@/components/marketing/leak-calculator";
import { MarketingFooter } from "@/components/marketing/marketing-footer";
import { MarketingNav } from "@/components/marketing/marketing-nav";
import { MenuTaste } from "@/components/marketing/menu-taste";
import { PlanColumns } from "@/components/marketing/plan-columns";
import { QrMaker } from "@/components/marketing/qr-maker";

export default function HomePage() {
  return (
    <MotionConfig reducedMotion="user">
      <MarketingNav />
      <main>
        <Hero />
        <Kitchens />
        <MenuTaste />
        <Evening />
        <LeakCalculator />
        <QrMaker />
        <section id="plans" className="scroll-mt-16 bg-muted">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
            <h2 className="mb-8 text-center font-heading text-4xl font-semibold tracking-[-0.025em] sm:text-5xl">Start small, add as you grow</h2>
            <PlanColumns />
            <p className="mt-12 text-center"><Link href="/pricing" className="font-medium text-primary underline-offset-4 hover:underline">Compare every feature</Link></p>
          </div>
        </section>
        <Questions />
        <LastCall />
      </main>
      <MarketingFooter />
    </MotionConfig>
  );
}
