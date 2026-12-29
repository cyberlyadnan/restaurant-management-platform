"use client";

import { useQuery } from "@tanstack/react-query";
import { Check, PackageSearch, Phone } from "lucide-react";
import Link from "next/link";
import { use } from "react";
import { EmptyState } from "@/components/kit/page";
import { PageTheme } from "@/components/storefront/theme";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { formatTime, money } from "@/lib/format";
import { upiLink } from "@/lib/upi";
import { cn } from "@/lib/utils";

type Stage = "WAITING" | "COOKING" | "READY" | "ON_THE_WAY" | "DONE" | "DECLINED";
interface Tracking {
  stage: Stage; isDelivery: boolean; orderNumber: string | null; contactName: string; summary: { name: string; quantity: number; lineTotal: number }[]; total: number; paid: boolean;
  readyAt: string | null; rejectReason: string | null; createdAt: string; restaurantName: string; branchName: string; address: string | null; phone: string | null; upiVpa: string | null; slug: string | null; theme: string;
}

export default function TrackPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const { data, error } = useQuery({
    queryKey: ["track", token],
    queryFn: () => api.get<Tracking>(`/public/online-orders/${token}`),
    refetchInterval: (q) => (q.state.data?.stage === "DONE" || q.state.data?.stage === "DECLINED" ? false : 6_000),
    retry: false,
  });
  if (error && !data) return <main className="flex min-h-dvh items-center justify-center bg-background"><EmptyState icon={PackageSearch} title="We cannot find that order">Check the link, or call the restaurant.</EmptyState></main>;
  if (!data) return <main className="mx-auto w-full max-w-lg space-y-4 p-5"><Skeleton className="h-40 rounded-2xl" /><Skeleton className="h-64 rounded-2xl" /></main>;

  const steps: { stage: Stage; label: string }[] = [
    { stage: "WAITING", label: "Sent to the restaurant" },
    { stage: "COOKING", label: "Accepted, being cooked" },
    { stage: "READY", label: data.isDelivery ? "Packed" : "Ready to collect" },
    ...(data.isDelivery ? [{ stage: "ON_THE_WAY" as const, label: "On the way" }] : []),
    { stage: "DONE", label: data.isDelivery ? "Delivered" : "Collected" },
  ];
  const at = steps.findIndex((s) => s.stage === data.stage);
  const title = { WAITING: "Waiting for the restaurant to accept", COOKING: "Your food is being cooked", READY: data.isDelivery ? "Packed and waiting for the rider" : "Ready. Come and collect it.", ON_THE_WAY: "Your food is on its way", DONE: "Enjoy your meal", DECLINED: "The restaurant could not take this order" }[data.stage];

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <PageTheme theme={data.theme} />
      <header className="bg-sidebar px-5 pt-8 pb-10 text-sidebar-foreground">
        <div className="mx-auto max-w-lg">
          <p className="text-sm">{data.restaurantName}, {data.branchName}</p>
          <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-white" aria-live="polite">{title}</h1>
          {data.stage === "COOKING" && data.readyAt && <p className="mt-2">Should be ready around <span className="font-semibold text-sidebar-primary">{formatTime(data.readyAt)}</span>.</p>}
          {data.stage === "DECLINED" && <p className="mt-2">{(data.rejectReason ?? "The order was cancelled").replace(/[.!?\s]*$/, ".")} You have not been charged.</p>}
          {data.orderNumber && <p className="mt-2 text-sm">Order number {Number(data.orderNumber.split("-").pop())}</p>}
        </div>
      </header>
      <main className="mx-auto max-w-lg space-y-4 px-5 py-6">
        {data.stage !== "DECLINED" && (
          <ol className="rounded-2xl bg-card p-5 shadow-card ring-1 ring-border">
            {steps.map((step, i) => {
              const done = i < at || data.stage === "DONE";
              const now = i === at && data.stage !== "DONE";
              return (
                <li key={step.stage} aria-current={now ? "step" : undefined} className="relative flex gap-3 pb-6 last:pb-0">
                  {i < steps.length - 1 && <span className={cn("absolute top-6 bottom-0 left-[0.7rem] w-0.5", done ? "bg-primary" : "bg-border")} />}
                  <span className={cn("z-10 flex size-6 shrink-0 items-center justify-center rounded-full", done ? "bg-primary text-primary-foreground" : now ? "bg-card ring-2 ring-primary" : "bg-muted ring-1 ring-border")}>
                    {done ? <Check className="size-3.5" strokeWidth={3} /> : now && <span className="size-2.5 rounded-full bg-primary motion-safe:animate-pulse" />}
                  </span>
                  <span className={cn(now ? "font-semibold" : !done && "text-muted-foreground")}>{step.label}</span>
                </li>
              );
            })}
          </ol>
        )}
        <section className="rounded-2xl bg-card p-5 shadow-card ring-1 ring-border">
          <h2 className="font-heading font-semibold">What you ordered</h2>
          <ul className="mt-2 divide-y text-sm">
            {data.summary.map((line, i) => <li key={i} className="flex gap-3 py-2.5"><span className="w-6 text-muted-foreground tabular-nums">{line.quantity}×</span><span className="flex-1">{line.name}</span><span className="tabular-nums">{money(line.lineTotal)}</span></li>)}
          </ul>
          <p className="flex justify-between border-t pt-3 font-semibold"><span>{data.paid ? "Paid" : "To pay, tax included"}</span><span className="tabular-nums">{money(data.total)}</span></p>
          {!data.paid && data.upiVpa && data.orderNumber && data.stage !== "DECLINED" && (
            <a href={upiLink({ vpa: data.upiVpa, name: data.restaurantName, amount: data.total, note: `Order ${data.orderNumber}` })} className={cn(buttonVariants({ size: "lg" }), "mt-4 h-12 w-full text-base sm:hidden")}>Pay {money(data.total)} by UPI</a>
          )}
        </section>
        <div className="flex flex-wrap gap-2">
          {data.phone && <a href={`tel:${data.phone}`} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "flex-1")}><Phone /> Call the restaurant</a>}
          {data.slug && <Link href={`/site/${data.slug}`} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "flex-1")}>Back to the menu</Link>}
        </div>
      </main>
    </div>
  );
}
