"use client";

import type { SessionUser } from "@nodedr-restaurant/types";
import { Lock, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useEntitlements } from "@/hooks/use-entitlements";
import { cn } from "@/lib/utils";
import { visibleNav } from "./sidebar-nav";

/** ⌘K: jump to any screen this person can open. */
export function GlobalSearch({ user }: { user?: SessionUser }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const router = useRouter();
  const listRef = useRef<HTMLUListElement>(null);
  const { data: entitlements } = useEntitlements();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((was) => !was);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const results = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return visibleNav(user).filter((item) => {
      const text = `${item.label} ${item.hint} ${item.keywords ?? ""}`.toLowerCase();
      return words.every((word) => text.includes(word));
    });
  }, [query, user]);

  const go = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  };
  const move = (step: number) => {
    const next = Math.min(Math.max(selected + step, 0), results.length - 1);
    setSelected(next);
    listRef.current?.children[next]?.scrollIntoView({ block: "nearest" });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-10 w-full items-center gap-2.5 rounded-xl border bg-background px-3 text-left text-sm text-muted-foreground outline-none transition-colors hover:border-input hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Search className="size-4 shrink-0" />
        <span className="flex-1 truncate">Jump to…</span>
        <kbd className="hidden rounded-md border bg-card px-1.5 py-0.5 font-sans text-xs sm:inline">⌘K</kbd>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent showCloseButton={false} className="top-[12vh] translate-y-0 gap-0 overflow-hidden p-0 max-sm:inset-x-3 max-sm:top-3 max-sm:bottom-auto max-sm:w-auto max-sm:rounded-3xl max-sm:pb-0 sm:max-w-lg">
          <DialogTitle className="sr-only">Jump to a screen</DialogTitle>
          <div className="flex items-center gap-3 border-b px-4">
            <Search className="size-4 text-muted-foreground" />
            <input
              autoFocus
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setSelected(0);
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") (event.preventDefault(), move(1));
                if (event.key === "ArrowUp") (event.preventDefault(), move(-1));
                if (event.key === "Enter" && results[selected]) go(results[selected].href);
              }}
              placeholder="Try “refund”, “GST” or “printer”"
              aria-label="Search screens"
              className="h-13 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
            />
          </div>
          <ul ref={listRef} className="scroll-slim max-h-[55vh] overflow-y-auto p-2">
            {results.map((item, index) => {
              const locked = !!item.feature && !!entitlements && !entitlements.features.includes(item.feature);
              return (
                <li key={item.href}>
                  <button
                    type="button"
                    onMouseMove={() => setSelected(index)}
                    onClick={() => go(item.href)}
                    className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left", index === selected && "bg-muted")}
                  >
                    <item.icon className="size-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{item.label}</span>
                      <span className="block truncate text-xs text-muted-foreground">{item.hint}</span>
                    </span>
                    {locked && <Lock className="size-3.5 text-muted-foreground" aria-label="Not in your plan" />}
                  </button>
                </li>
              );
            })}
            {results.length === 0 && (
              <li className="px-3 py-10 text-center text-sm text-muted-foreground">Nothing called “{query}”.</li>
            )}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
