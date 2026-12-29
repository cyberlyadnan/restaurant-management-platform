import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/layout/logo";

/** Form on paper, a piece of the product on ink. */
export function AuthFrame({ title, text, children, side, footer }: { title: string; text?: ReactNode; children: ReactNode; side: ReactNode; footer?: ReactNode }) {
  return (
    <main className="grid min-h-dvh bg-background lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <Link href="/" aria-label="RestroPulse home" className="self-start"><Logo /></Link>
        <div className="mx-auto my-auto w-full max-w-md py-10">
          <h1 className="font-heading text-4xl font-semibold tracking-[-0.025em]">{title}</h1>
          {text && <p className="mt-2 text-muted-foreground">{text}</p>}
          <div className="mt-8">{children}</div>
          {footer && <p className="mt-8 text-sm text-muted-foreground">{footer}</p>}
        </div>
      </div>
      <aside className="hidden items-center justify-center overflow-hidden bg-[radial-gradient(120%_45%_at_50%_0%,color-mix(in_oklab,var(--sidebar-primary)_16%,transparent),transparent_70%),linear-gradient(180deg,var(--sidebar)_0%,var(--sidebar-deep)_100%)] p-12 text-sidebar-foreground lg:flex">{side}</aside>
    </main>
  );
}
