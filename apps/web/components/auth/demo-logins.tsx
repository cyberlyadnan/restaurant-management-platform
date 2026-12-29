"use client";

import type { LoginDto } from "@nodedr-restaurant/types";
import { Button } from "@/components/ui/button";

// Sample logins from the seed. Off in production unless the site is a demo.
const SHOWN = process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_DEMO === "1";
const PEOPLE = [["Owner", "owner"], ["Manager", "manager"], ["Cashier", "cashier"], ["Waiter", "waiter"], ["Chef", "chef"], ["Rider", "rider"]];

export function DemoLogins({ busy, onPick }: { busy: boolean; onPick: (dto: LoginDto) => void }) {
  if (!SHOWN) return null;
  return (
    <div className="mt-8">
      <p className="text-sm text-muted-foreground">Or look around the sample restaurant as</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {PEOPLE.map(([label, name]) => <Button key={name} type="button" variant="secondary" className="rounded-full px-4" disabled={busy} onClick={() => onPick({ email: `${name}@demo.local`, password: "Password123!" })}>{label}</Button>)}
      </div>
    </div>
  );
}
