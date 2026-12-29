import Link from "next/link";
import type { ReactNode } from "react";
import { MadeBy } from "@/components/kit/made-by";
import { Photo } from "@/components/kit/photo";
import { Logo } from "@/components/layout/logo";
import { BRAND } from "@/lib/brand";
import { AuthScenes } from "./auth-scenes";

/** The form stands on the page itself, a tall photo beside it. On a phone the photo opens the page and fades into the form. */
export function AuthFrame({ title, text, children, side, footer }: { title: string; text?: ReactNode; children: ReactNode; /** Stands on the photo in place of the three scenes. */ side?: ReactNode; footer?: ReactNode }) {
  return (
    <main className="relative grid min-h-dvh bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className="absolute inset-x-0 top-0 h-72 lg:hidden" aria-hidden>
        <Photo name="places/flame" eager className="size-full object-[50%_30%]" />
        <div className="absolute inset-0 bg-linear-to-b from-black/55 via-transparent via-35% to-background to-92%" />
      </div>
      <div className="relative flex min-w-0 flex-col px-6 pt-6 pb-8 sm:px-12 lg:px-14 lg:pt-9 xl:px-20">
        <Link href="/" aria-label={`${BRAND} home`} className="self-start">
          <Logo tone="light" className="lg:hidden" />
          <Logo className="hidden lg:inline-flex" />
        </Link>
        <div className="mx-auto w-full max-w-[26rem] pt-44 pb-10 lg:my-auto lg:pt-10">
          <h1 className="font-heading text-[2.6rem] leading-[1.02] font-semibold tracking-[-0.035em] text-balance sm:text-5xl">{title}</h1>
          {text && <p className="mt-3 text-lg text-muted-foreground">{text}</p>}
          <div className="mt-9">{children}</div>
          {footer && <p className="mt-8 text-muted-foreground">{footer}</p>}
        </div>
        <p className="text-sm text-muted-foreground"><MadeBy /></p>
      </div>
      <aside className="hidden p-3 pl-0 lg:block">
        <div className="sticky top-3 isolate flex h-[calc(100dvh-1.5rem)] min-h-[38rem] overflow-hidden rounded-[2rem] bg-sidebar text-white">
          {side ? (
            <>
              <Photo name="places/dining-room" eager sizes="55vw" className="absolute inset-0 -z-20 size-full" />
              <div className="absolute inset-0 -z-10 bg-black/60" />
              <div className="scroll-slim m-auto max-h-full overflow-y-auto p-10">{side}</div>
            </>
          ) : (
            <AuthScenes />
          )}
        </div>
      </aside>
    </main>
  );
}
