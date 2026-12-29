"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, MessageSquareHeart, Star } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import type { CheckedInGuest } from "@/lib/guest-menu";
import { cn } from "@/lib/utils";

function StarPicker({
  label,
  value,
  onChange,
  large = false,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  large?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} of 5`}
          onClick={() => onChange(n)}
          className="rounded-md p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Star
            className={cn(
              large ? "size-9" : "size-5",
              n <= value ? "fill-marigold-400 text-marigold-400" : "text-border",
            )}
          />
        </button>
      ))}
    </div>
  );
}

const ASPECTS = [
  ["food", "Food quality"],
  ["service", "Service & hospitality"],
  ["ambience", "Ambience & cleanliness"],
] as const;

export function GuestReviewSheet({
  qrToken,
  restaurantName,
  given,
  googleReviewUrl,
  guest,
}: {
  qrToken: string;
  restaurantName: string;
  given: boolean;
  googleReviewUrl: string | null;
  guest: CheckedInGuest | null;
}) {
  const queryClient = useQueryClient();
  const [scores, setScores] = useState<Record<string, number>>({});
  const [comment, setComment] = useState("");

  const submit = useMutation({
    mutationFn: () =>
      api.post<{ ok: boolean; googleReviewUrl: string | null }>(
        `/public/menu/${qrToken}/feedback`,
        {
          ...scores,
          ...(comment.trim() ? { comment: comment.trim() } : {}),
          ...(guest ? { guestSessionToken: guest.guestSessionToken } : {}),
        },
      ),
    onSuccess: () => {
      toast.success("Thank you for sharing your feedback!");
      queryClient.invalidateQueries({ queryKey: ["guest-status", qrToken] });
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "Could not send review"),
  });

  return (
    <div className="space-y-5 py-2">
      {googleReviewUrl && (
        <div className="rounded-2xl border border-primary/25 bg-accent/50 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-heading text-base font-semibold">
                Enjoying {restaurantName}?
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Share your experience publicly on Google Maps — it takes 30 seconds and helps us a lot.
              </p>
            </div>
            <Star className="size-5 shrink-0 fill-marigold-400 text-marigold-400" />
          </div>
          <a
            href={googleReviewUrl}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ size: "lg", className: "mt-3 h-11 w-full" })}
          >
            <ExternalLink className="size-4" /> Write a Google Review
          </a>
        </div>
      )}

      {given || submit.isSuccess ? (
        <div className="rounded-2xl border border-border bg-card p-6 text-center">
          <MessageSquareHeart className="mx-auto size-10 text-primary" />
          <p className="mt-3 font-heading text-lg font-semibold">
            Thank you for your feedback!
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Our restaurant team reads every rating and note.
          </p>
        </div>
      ) : (
        <form
          className="space-y-4 rounded-2xl border border-border bg-card p-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!scores.rating) return;
            submit.mutate();
          }}
        >
          <div className="text-center">
            <p className="font-heading text-base font-semibold">Rate your experience</p>
            <div className="mt-2 flex justify-center">
              <StarPicker
                large
                label="Overall rating"
                value={scores.rating ?? 0}
                onChange={(rating) => setScores({ ...scores, rating })}
              />
            </div>
          </div>

          {scores.rating ? (
            <div className="space-y-3 border-t border-border pt-3">
              {ASPECTS.map(([key, label]) => (
                <div key={key} className="flex items-center justify-between gap-2">
                  <span className="text-sm">{label}</span>
                  <StarPicker
                    label={label}
                    value={scores[key] ?? 0}
                    onChange={(n) => setScores({ ...scores, [key]: n })}
                  />
                </div>
              ))}
              <Textarea
                aria-label="Comments"
                placeholder={
                  scores.rating <= 3
                    ? "What could we improve? Let us make it right."
                    : "Tell us what you loved!"
                }
                rows={3}
                maxLength={1000}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
              <Button
                type="submit"
                size="lg"
                className="h-11 w-full"
                disabled={submit.isPending}
              >
                {submit.isPending ? "Submitting…" : "Submit feedback"}
              </Button>
            </div>
          ) : (
            <p className="text-center text-xs text-muted-foreground">
              Tap a star above to rate food, service & ambience.
            </p>
          )}
        </form>
      )}
    </div>
  );
}
