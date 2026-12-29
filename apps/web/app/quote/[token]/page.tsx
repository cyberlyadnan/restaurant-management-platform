"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Check, FileX2, MapPin, Phone, Users } from "lucide-react";
import { use } from "react";
import { toast } from "sonner";
import { eventDay, eventTime, QuoteTable, type QuoteData } from "@/components/events/quotation";
import { EmptyState } from "@/components/kit/page";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Quote extends QuoteData {
  title: string; status: string; hostName: string; eventDate: string; startTime: string | null; endTime: string | null; venue: string | null; terms: string | null; acceptedAt: string | null;
  restaurantName: string; branchName: string; address: string | null; phone: string | null; gstNumber: string | null;
}

/** What the host opens from the link in their message. */
export default function QuotePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const queryClient = useQueryClient();
  const { data, error } = useQuery({ queryKey: ["quote", token], queryFn: () => api.get<Quote>(`/public/quotes/${token}`), retry: false });
  const accept = useMutation({
    mutationFn: (total: number) => api.post(`/public/quotes/${token}/accept`, { total }),
    onError: (e) => toast.error(e.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["quote", token] }),
  });
  if (error && !data) return <main className="flex min-h-dvh items-center justify-center bg-background"><EmptyState icon={FileX2} title="This quotation is not available">Ask the restaurant to send you a new link.</EmptyState></main>;
  if (!data) return <main className="mx-auto w-full max-w-2xl space-y-4 p-5"><Skeleton className="h-44 rounded-2xl" /><Skeleton className="h-80 rounded-2xl" /></main>;
  const facts = [
    { icon: CalendarDays, text: [eventDay(data.eventDate), eventTime(data)].filter(Boolean).join(", ") },
    { icon: Users, text: `${data.guests} guests` },
    { icon: MapPin, text: data.venue ?? [data.branchName, data.address].filter(Boolean).join(", ") },
  ];
  const settled = !!data.acceptedAt || data.status === "COMPLETED";
  return (
    <div className="min-h-dvh bg-background pb-28 text-foreground sm:pb-12">
      <header className="bg-sidebar px-5 pt-10 pb-12 text-sidebar-foreground">
        <div className="mx-auto max-w-2xl">
          <p>{data.restaurantName}</p>
          <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight text-white sm:text-4xl">{data.title}</h1>
          <ul className="mt-5 space-y-2 text-sm sm:text-base">{facts.map(({ icon: Icon, text }) => <li key={text} className="flex items-start gap-2.5"><Icon className="mt-0.5 size-4 shrink-0 text-sidebar-primary" />{text}</li>)}</ul>
        </div>
      </header>
      <main className="mx-auto max-w-2xl space-y-4 px-5 py-6">
        <section className="rounded-2xl bg-card p-5 shadow-card ring-1 ring-border sm:p-7">
          <h2 className="mb-2 font-heading text-lg font-semibold">Quotation for {data.hostName}</h2>
          <QuoteTable quote={data} />
        </section>
        {data.terms && <section className="rounded-2xl bg-card p-5 text-sm shadow-card ring-1 ring-border sm:p-7"><h2 className="mb-2 font-heading text-lg font-semibold">Terms</h2><p className="whitespace-pre-line text-muted-foreground">{data.terms}</p></section>}
        <div className="fixed inset-x-0 bottom-0 flex gap-2 border-t bg-card p-4 sm:static sm:border-0 sm:bg-transparent sm:p-0">
          {settled ? (
            <p role="status" className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-accent font-medium text-accent-foreground"><Check className="size-5" /> You accepted this quotation</p>
          ) : (
            <Button className="h-12 flex-1 text-base" disabled={accept.isPending} onClick={() => accept.mutate(data.total)}>Accept {formatCurrency(data.total)}</Button>
          )}
          {data.phone && <a href={`tel:${data.phone}`} aria-label="Call the restaurant" className={cn(buttonVariants({ variant: "outline" }), "h-12 w-12 sm:w-auto sm:px-5")}><Phone /><span className="hidden sm:inline">Call</span></a>}
        </div>
        {data.gstNumber && <p className="text-center text-xs text-muted-foreground">{data.restaurantName}, GSTIN {data.gstNumber}</p>}
      </main>
    </div>
  );
}
