"use client";

import type { SessionUser } from "@nodedr-restaurant/types";
import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useEntitlements } from "@/hooks/use-entitlements";
import { useOnlineOrders } from "./inbox";

/** Website orders nobody has answered yet, visible from every screen. */
export function HeaderOrders({ user }: { user?: SessionUser }) {
  const { has } = useEntitlements();
  const allowed = has("storefront") && !!user?.permissions.includes("orders.create");
  const { data } = useOnlineOrders(allowed);
  const waiting = data?.filter((o) => o.status === "PENDING").length ?? 0;
  if (!allowed || waiting === 0) return null;
  return (
    <Link href="/online" aria-label={`${waiting} ${waiting === 1 ? "website order" : "website orders"} waiting`} className="flex h-9 items-center gap-2 rounded-lg bg-marigold-400 px-3 text-sm font-semibold text-[#1c1203] outline-none hover:bg-marigold-300 focus-visible:ring-2 focus-visible:ring-ring">
      <ShoppingBag className="size-4" />
      <span className="tabular-nums">{waiting}</span>
      <span className="hidden xl:inline">{waiting === 1 ? "website order" : "website orders"}</span>
    </Link>
  );
}
