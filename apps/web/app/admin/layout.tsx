"use client";

import { CalendarClock, CreditCard, History, Layers, LayoutDashboard, LifeBuoy, LogOut, Megaphone, Menu, Palette, Receipt, Store } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { usePlatformDashboard, usePlatformLogout, usePlatformMe } from "@/hooks/use-platform";
import { cn } from "@/lib/utils";

const NAV = [
  { label: "Overview", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Restaurants", href: "/admin/restaurants", icon: Store },
  { label: "Subscriptions", href: "/admin/subscriptions", icon: CalendarClock, badge: "pendingUpgrades" },
  { label: "Payments", href: "/admin/payments", icon: CreditCard },
  { label: "Invoices", href: "/admin/invoices", icon: Receipt },
  { label: "Plans", href: "/admin/plans", icon: Layers },
  { label: "Support", href: "/admin/support", icon: LifeBuoy, badge: "openTickets" },
  { label: "Announcements", href: "/admin/announcements", icon: Megaphone },
  { label: "Appearance", href: "/admin/appearance", icon: Palette },
  { label: "Activity", href: "/admin/audit", icon: History },
] as const;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return usePathname() === "/admin/login" ? children : <AdminShell>{children}</AdminShell>;
}

function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { data, isLoading } = usePlatformMe();
  const [open, setOpen] = useState(false);
  const user = data?.user;
  useEffect(() => {
    if (!isLoading && !user) router.replace("/admin/login");
  }, [isLoading, user, router]);
  if (!user) return <div className="min-h-dvh bg-background" />;

  return (
    <div className="flex h-dvh overflow-hidden bg-background print:hidden">
      <aside className="hidden w-60 shrink-0 border-r border-sidebar-border bg-[radial-gradient(120%_42%_at_0%_0%,color-mix(in_oklab,var(--sidebar-primary)_18%,transparent),transparent_70%),linear-gradient(180deg,var(--sidebar)_0%,var(--sidebar-deep)_100%)] shadow-[4px_0_24px_-14px_rgba(0,0,0,0.45)] lg:block"><AdminNav name={user.name} email={user.email} /></aside>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-64 gap-0 border-sidebar-border bg-[radial-gradient(120%_42%_at_0%_0%,color-mix(in_oklab,var(--sidebar-primary)_18%,transparent),transparent_70%),linear-gradient(180deg,var(--sidebar)_0%,var(--sidebar-deep)_100%)] p-0 text-sidebar-foreground [&_[data-slot=sheet-close]]:text-white"><SheetTitle className="sr-only">Menu</SheetTitle><AdminNav name={user.name} email={user.email} onNavigate={() => setOpen(false)} /></SheetContent>
      </Sheet>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b bg-card px-4 shadow-xs lg:hidden">
          <Button variant="ghost" size="icon" aria-label="Open menu" onClick={() => setOpen(true)}><Menu /></Button><Logo size={28} />
        </header>
        <main id="main" className="scroll-slim flex-1 overflow-y-auto bg-[radial-gradient(960px_280px_at_50%_-120px,color-mix(in_oklab,var(--primary)_7%,transparent),transparent)]"><div className="mx-auto max-w-[84rem] px-4 py-6 sm:px-8 sm:py-8">{children}</div></main>
      </div>
    </div>
  );
}

function AdminNav({ name, email, onNavigate }: { name: string; email: string; onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: stats } = usePlatformDashboard();
  const logout = usePlatformLogout();
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-sidebar-border/70 px-4 pt-5 pb-4"><Logo tone="sidebar" /><p className="mt-1.5 pl-11 text-xs text-sidebar-foreground/80">Super admin</p></div>
      <nav aria-label="Admin" className="scroll-slim flex-1 overflow-y-auto px-3 pt-4">
        <ul className="space-y-0.5">
          {NAV.map((item) => {
            const active = pathname.startsWith(item.href);
            const waiting = "badge" in item ? (stats?.[item.badge] ?? 0) : 0;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn("relative flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[0.84rem] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-ring", active ? "bg-sidebar-accent text-white shadow-xs ring-1 ring-white/10" : "text-sidebar-foreground hover:bg-white/[0.06] hover:text-white")}
                >
                  {active && <span className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-sidebar-primary" />}
                  <item.icon className={cn("size-[1.05rem]", active && "text-sidebar-primary")} strokeWidth={1.9} />
                  <span className="flex-1">{item.label}</span>
                  {waiting > 0 && <span className="rounded-full bg-sidebar-primary px-2 py-0.5 text-xs font-semibold text-sidebar-primary-foreground tabular-nums">{waiting}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="flex items-center gap-2 border-t border-sidebar-border/80 p-4">
        <div className="min-w-0 flex-1 text-xs"><p className="truncate font-medium text-white">{name}</p><p className="truncate text-sidebar-foreground/80">{email}</p></div>
        <Button variant="ghost" size="icon" aria-label="Sign out" className="text-sidebar-foreground hover:bg-white/10 hover:text-white" onClick={() => logout.mutate(undefined, { onSettled: () => router.replace("/admin/login") })}><LogOut /></Button>
      </div>
    </div>
  );
}
