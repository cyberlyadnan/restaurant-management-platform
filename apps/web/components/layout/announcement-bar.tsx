"use client";

import { useQuery } from "@tanstack/react-query";
import { Megaphone, X } from "lucide-react";
import { useState } from "react";
import { api } from "@/lib/api";

const KEY = "restropulse_dismissed_announcements";

function readDismissed(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

/** Latest message from the platform team, until this browser dismisses it. */
export function AnnouncementBar() {
  const { data } = useQuery({
    queryKey: ["announcements"],
    queryFn: () => api.get<{ id: string; title: string; body: string }[]>("/support/announcements"),
    staleTime: 5 * 60_000,
    retry: false,
  });
  const [dismissed, setDismissed] = useState<string[]>(() => (typeof window === "undefined" ? [] : readDismissed()));
  const current = data?.find((a) => !dismissed.includes(a.id));
  if (!current) return null;

  const dismiss = () => {
    const next = [...dismissed, current.id].slice(-50);
    localStorage.setItem(KEY, JSON.stringify(next));
    setDismissed(next);
  };

  return (
    <div className="flex items-center gap-3 border-b bg-accent px-4 py-2 text-sm text-accent-foreground sm:px-6 print:hidden">
      <Megaphone className="size-4 shrink-0" />
      <p className="min-w-0 flex-1">
        <span className="font-medium">{current.title}</span> <span className="opacity-85">{current.body}</span>
      </p>
      <button type="button" onClick={dismiss} aria-label="Dismiss announcement" className="rounded-md p-1.5 hover:bg-foreground/10">
        <X className="size-4" />
      </button>
    </div>
  );
}
