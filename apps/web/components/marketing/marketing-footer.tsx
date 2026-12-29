import Link from "next/link";
import { MadeBy } from "@/components/kit/made-by";
import { Logo } from "@/components/layout/logo";
import { downloadHref } from "@/lib/downloads";

const COLUMNS = [
  { title: "Product", links: [["/features", "Features"], ["/pricing", "Pricing"], ["/register", "Start free"], ["/login", "Sign in"]] },
  { title: "More", links: [["/docs/api", "API and AI assistants"], ["/docs/compliance-india", "GST and India notes"], ["/docs/accessibility", "Accessibility"], [downloadHref("github"), "Source code"]] },
] as const;

export function MarketingFooter() {
  return (
    <footer className="bg-sidebar text-sidebar-foreground">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:grid-cols-[2fr_1fr_1fr] sm:px-8">
        <div><Logo tone="light" /><p className="mt-4 max-w-xs text-sm leading-relaxed">Billing, kitchen, stock and guests for restaurants, cafes and cloud kitchens.</p></div>
        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <p className="font-medium text-white">{column.title}</p>
            <ul className="mt-3 space-y-2 text-sm">{column.links.map(([href, label]) => <li key={href}><Link href={href} prefetch={false} className="hover:text-white">{label}</Link></li>)}</ul>
          </nav>
        ))}
      </div>
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-sidebar-border py-6">
          <p className="text-xs">© {new Date().getFullYear()} Nodedr Infotech Private Limited. Open source under AGPL-3.0. Made in India.</p>
          <MadeBy className="text-sm [&_a]:text-white" />
        </div>
      </div>
    </footer>
  );
}
