"use client";

import { BRAND } from "@/lib/brand";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Logo } from "@/components/layout/logo";
import { buttonVariants } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/use-auth";

const LINKS = [
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/#qr", label: "QR cards" },
  { href: "/#questions", label: "Questions" },
];

/** Always on ink, so it runs into the dark top of every public page. */
export function MarketingNav() {
  const [open, setOpen] = useState(false);
  const signedIn = !!useCurrentUser().data?.user;
  const actions = signedIn ? (
    <Link href="/dashboard" className={buttonVariants({ className: "bg-sidebar-primary text-sidebar-primary-foreground hover:opacity-90" })}>Open your dashboard</Link>
  ) : (
    <>
      <Link href="/login" className="rounded-lg px-3 py-2 text-sm font-medium text-white outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-sidebar-ring">Sign in</Link>
      <Link href="/register" className={buttonVariants({ className: "bg-sidebar-primary text-sidebar-primary-foreground hover:opacity-90" })}>Start free</Link>
    </>
  );
  return (
    <header className="sticky top-0 z-40 border-b border-sidebar-border/80 bg-sidebar text-sidebar-foreground">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5 sm:px-8">
        <Link href="/" aria-label={`${BRAND} home`} className="flex items-center"><Logo tone="light" size={32} /></Link>
        <nav aria-label="Site" className="hidden items-center gap-7 md:flex">
          {LINKS.map((l) => <Link key={l.href} href={l.href} className="text-sm font-medium hover:text-white">{l.label}</Link>)}
        </nav>
        <div className="hidden items-center gap-2 md:flex">{actions}</div>
        <button type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)} className="inline-flex size-10 items-center justify-center rounded-lg text-white md:hidden">{open ? <X /> : <Menu />}</button>
      </div>
      {open && (
        <div className="border-t border-sidebar-border px-5 pt-3 pb-5 md:hidden">
          <nav aria-label="Site" className="flex flex-col gap-2">
            {LINKS.map((l) => <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="flex items-center py-1 text-base font-medium text-white">{l.label}</Link>)}
          </nav>
          <div className="mt-3 flex gap-3">{actions}</div>
        </div>
      )}
    </header>
  );
}
