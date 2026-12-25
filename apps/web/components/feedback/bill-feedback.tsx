"use client";

import { useMutation } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

function StarInput({ label, value, onChange, large = false }: { label: string; value: number; onChange: (n: number) => void; large?: boolean }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} of 5`} onClick={() => onChange(n)} className="rounded-md p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Star className={cn(large ? "size-9" : "size-6", n <= value ? "fill-marigold-400 text-marigold-400" : "text-border")} />
        </button>
      ))}
    </div>
  );
}

const PARTS = [["food", "Food"], ["service", "Service"], ["ambience", "Place"]] as const;

/** Rating form under the digital bill. */
export function BillFeedback({ token, given, googleReviewUrl }: { token: string; given: boolean; googleReviewUrl: string | null }) {
  const [scores, setScores] = useState<Record<string, number>>({});
  const [text, setText] = useState({ comment: "", guestName: "", guestPhone: "" });
  const send = useMutation({
    mutationFn: () => api.post(`/public/bills/${token}/feedback`, { ...scores, ...Object.fromEntries(Object.entries(text).filter(([, v]) => v.trim())) }),
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not send it. Please try again."),
  });
  const box = "rounded-2xl bg-card p-6 text-center shadow-card ring-1 ring-border print:hidden";

  if (given || send.isSuccess) {
    return (
      <section className={box}>
        <p className="font-heading text-lg font-semibold">Thank you for telling us</p>
        <p className="mt-1 text-sm text-muted-foreground">The team reads every note.</p>
        {googleReviewUrl && <a href={googleReviewUrl} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline", className: "mt-4" })}>Review us on Google too</a>}
      </section>
    );
  }
  return (
    <section className={box}>
      <p className="font-heading text-lg font-semibold">How was it?</p>
      <div className="mt-3 flex justify-center"><StarInput large label="Overall rating" value={scores.rating ?? 0} onChange={(rating) => setScores({ ...scores, rating })} /></div>
      {scores.rating && (
        <form className="mt-5 space-y-4 border-t pt-5 text-left" onSubmit={(e) => { e.preventDefault(); send.mutate(); }}>
          {PARTS.map(([key, label]) => (
            <div key={key} className="flex items-center justify-between"><span className="text-sm">{label}</span><StarInput label={label} value={scores[key] ?? 0} onChange={(n) => setScores({ ...scores, [key]: n })} /></div>
          ))}
          <Textarea aria-label="Anything to add?" placeholder={scores.rating <= 3 ? "What went wrong? We would like to fix it." : "What did you enjoy?"} rows={3} maxLength={1000} value={text.comment} onChange={(e) => setText({ ...text, comment: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input aria-label="Name" placeholder="Name (optional)" maxLength={60} value={text.guestName} onChange={(e) => setText({ ...text, guestName: e.target.value })} />
            <Input aria-label="Phone" type="tel" placeholder="Phone (optional)" maxLength={20} value={text.guestPhone} onChange={(e) => setText({ ...text, guestPhone: e.target.value })} />
          </div>
          <Button type="submit" size="lg" className="w-full" disabled={send.isPending}>{send.isPending ? "Sending…" : "Send"}</Button>
        </form>
      )}
    </section>
  );
}
