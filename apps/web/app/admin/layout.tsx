"use client";

import { CalendarClock, CreditCard, History, Layers, LayoutDashboard, LifeBuoy, LogOut, Megaphone, Menu, Palette, Receipt, Store } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/layout/logo";
import { ThemeButton } from "@/components/layout/theme-button";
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
  const pathname = usePathname();
  const { data, isLoading } = usePlatformMe();
  const [open, setOpen] = useState(false);
  const user = data?.user;
  useEffect(() => {
    if (!isLoading && !user) router.replace("/admin/login");
  }, [isLoading, user, router]);
  if (!user) return <div className="min-h-dvh bg-background" />;

  return (
    <div className="flex h-dvh overflow-hidden bg-background print:hidden">
      <aside className="hidden w-60 shrink-0 bg-sidebar lg:block"><AdminNav name={user.name} email={user.email} /></aside>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-64 gap-0 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground [&_[data-slot=sheet-close]]:text-white"><SheetTitle className="sr-only">Menu</SheetTitle><AdminNav name={user.name} email={user.email} onNavigate={() => setOpen(false)} /></SheetContent>
      </Sheet>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-2 border-b bg-card px-3 sm:px-6 lg:px-8">
          <Button variant="ghost" size="icon" aria-label="Open menu" className="lg:hidden" onClick={() => setOpen(true)}><Menu /></Button>
          <Logo size={28} className="lg:hidden" />
          <p className="hidden font-heading font-semibold lg:block">{NAV.find((item) => pathname.startsWith(item.href))?.label}</p>
          <ThemeButton className="ml-auto" />
        </header>
        <main id="main" className="scroll-slim flex-1 overflow-y-auto"><div className="mx-auto max-w-[84rem] px-4 py-6 sm:px-8 sm:py-8">{children}</div></main>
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
      <div className="px-4 pt-5 pb-3"><Logo tone="sidebar" /><p className="mt-1.5 pl-11 text-xs text-sidebar-foreground">Super admin</p></div>
      <nav aria-label="Admin" className="scroll-slim flex-1 overflow-y-auto px-3 pt-2">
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
                  className={cn("relative flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-ring", active ? "bg-sidebar-accent text-white" : "text-sidebar-foreground hover:bg-white/[0.06] hover:text-white")}
                >
                  <item.icon className={cn("size-[1.15rem]", active && "text-sidebar-primary")} strokeWidth={1.9} />
                  <span className="flex-1">{item.label}</span>
                  {waiting > 0 && <span className="rounded-full bg-sidebar-primary px-2 py-0.5 text-xs font-semibold text-sidebar-primary-foreground tabular-nums">{waiting}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="flex items-center gap-2 border-t border-sidebar-border p-4">
        <div className="min-w-0 flex-1 text-xs"><p className="truncate font-medium text-white">{name}</p><p className="truncate text-sidebar-foreground">{email}</p></div>
        <Button variant="ghost" size="icon" aria-label="Sign out" className="text-sidebar-foreground hover:bg-white/10 hover:text-white" onClick={() => logout.mutate(undefined, { onSettled: () => router.replace("/admin/login") })}><LogOut /></Button>
      </div>
    </div>
  );
}
