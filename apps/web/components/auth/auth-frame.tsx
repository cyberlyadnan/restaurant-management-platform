import Link from "next/link";
import type { ReactNode } from "react";
import { MadeBy } from "@/components/kit/made-by";
import { Photo } from "@/components/kit/photo";
import { Logo } from "@/components/layout/logo";

/** The form on a card, a piece of the product beside it. On a phone the colour becomes a band on top. */
export function AuthFrame({ title, text, children, side, footer }: { title: string; text?: ReactNode; children: ReactNode; side: ReactNode; footer?: ReactNode }) {
  return (
    <main className="grid min-h-dvh bg-background lg:grid-cols-[1fr_1.05fr]">
      <div className="flex min-w-0 flex-col">
        <div className="bg-sidebar px-5 pt-6 pb-24 sm:px-10 lg:bg-transparent lg:pb-6">
          <Link href="/" aria-label="RestroPulse home" className="inline-flex items-center lg:hidden"><Logo tone="light" /></Link>
          <Link href="/" aria-label="RestroPulse home" className="hidden items-center lg:inline-flex"><Logo /></Link>
        </div>
        <div className="mx-auto -mt-16 w-full max-w-lg px-4 pb-10 lg:my-auto">
          <div className="rounded-3xl border bg-card p-6 shadow-card sm:p-9">
            <h1 className="font-heading text-3xl font-semibold tracking-[-0.025em]">{title}</h1>
            {text && <p className="mt-1.5 text-muted-foreground">{text}</p>}
            <div className="mt-7">{children}</div>
          </div>
          {footer && <p className="mt-6 text-center text-sm text-muted-foreground">{footer}</p>}
          <p className="mt-4 text-center text-xs text-muted-foreground"><MadeBy /></p>
        </div>
      </div>
      <aside className="relative isolate hidden items-center justify-center overflow-hidden bg-sidebar p-12 text-white lg:flex">
        <Photo name="places/dining-room" eager sizes="50vw" className="absolute inset-0 -z-20 size-full" />
        <div className="absolute inset-0 -z-10 bg-sidebar/45" />
        {side}
      </aside>
    </main>
  );
}
