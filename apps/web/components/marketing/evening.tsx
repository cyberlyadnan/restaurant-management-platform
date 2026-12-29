"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { Photo } from "@/components/kit/photo";
import { cn } from "@/lib/utils";
import { BillScene, CloseScene, KitchenScene, PhoneScene, StockScene } from "./scenes";

const STEPS: { time: string; title: string; text: string; photo: string; /** The photo has a person to see above the scene. */ low?: boolean; scene: React.ReactNode }[] = [
  { time: "8:04", title: "Table 4 orders from a phone", text: "Guests scan the card on the table, pick, add a note and send. They can call a waiter or ask for water the same way. Your staff carry food instead of menus.", photo: "marketing/thali", scene: <PhoneScene /> },
  { time: "8:05", title: "Each kitchen gets its own ticket", text: "Tikka goes to the tandoor, drinks go to the bar. Tickets turn amber, then red, when a dish runs late, so nobody has to shout across the pass.", photo: "marketing/flame", low: true, scene: <KitchenScene /> },
  { time: "8:52", title: "The bill is right the first time", text: "Split it by dish or by person, apply the offer and the guest's points, and take cash, card and UPI on one bill. Print it, or send it on WhatsApp.", photo: "marketing/guests", scene: <BillScene /> },
  { time: "8:53", title: "Stock counts itself down", text: "Every dish carries its recipe. When table 4 pays, the paneer, cream and butter they ate leave your stock, and you hear about it before something runs out.", photo: "places/spices", scene: <StockScene /> },
  { time: "11:30", title: "You lock up knowing", text: "Sales, spending and what is left over, on your phone. Leak Guard lists the discounts, cancelled dishes and cash gaps worth asking about tomorrow.", photo: "places/dining-room", scene: <CloseScene /> },
];

/** One table followed through a night. The clock on the left moves with the reader. */
export function Evening() {
  const [active, setActive] = useState(0);
  return (
    <section id="evening" className="scroll-mt-16 bg-background">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
        <h2 className="max-w-3xl font-heading text-4xl font-semibold tracking-[-0.025em] sm:text-5xl">One table, one evening</h2>
        <div className="mt-12 grid gap-x-16 lg:mt-6 lg:grid-cols-[19rem_1fr]">
          <div className="hidden lg:block" aria-hidden>
            <div className="sticky top-[30vh]">
              <p className="font-heading text-8xl leading-none font-semibold tracking-[-0.05em] tabular-nums">{STEPS[active].time}</p>
              <ol className="mt-8 space-y-2.5 border-l pl-5">
                {STEPS.map((step, index) => <li key={step.time} className={cn("relative text-sm", index === active ? "font-medium text-foreground" : "text-muted-foreground")}>{index === active && <span className="absolute top-0.5 -left-[1.4rem] h-4 w-[3px] rounded-full bg-primary" />}{step.title}</li>)}
              </ol>
            </div>
          </div>
          <ol className="space-y-20 lg:space-y-0">
            {STEPS.map((step, index) => (
              <motion.li key={step.time} onViewportEnter={() => setActive(index)} viewport={{ margin: "-45% 0px -45% 0px" }} className="lg:flex lg:min-h-[78vh] lg:flex-col lg:justify-center">
                <div className={cn("relative isolate flex min-h-96 justify-center overflow-hidden rounded-3xl bg-sidebar p-5 sm:p-8", step.low ? "items-end pt-44 lg:pt-56" : "items-center")}>
                  <Photo name={step.photo} sizes="(min-width: 1024px) 720px, 100vw" className={cn("absolute inset-x-0 top-0 -z-20 w-full", step.low ? "h-64 object-[35%_50%] lg:h-full lg:object-center" : "h-full")} />
                  <div className="absolute inset-0 -z-10 bg-black/15" />
                  {step.scene}
                </div>
                <p className="mt-6 font-heading text-lg font-semibold text-primary tabular-nums lg:hidden">{step.time} pm</p>
                <h3 className="mt-1 font-heading text-2xl font-semibold tracking-tight lg:mt-7 sm:text-3xl">{step.title}</h3>
                <p className="mt-3 max-w-xl text-lg leading-relaxed text-muted-foreground">{step.text}</p>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
