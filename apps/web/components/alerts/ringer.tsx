"use client";

import { alertText, type AlertKind, type SessionUser, type StaffAlert } from "@nodedr-restaurant/types";
import { BellOff, BellRing, ChefHat, ConciergeBell, Globe, HandPlatter, type LucideIcon, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { alertKinds, useAlerts, useTakeAlert } from "@/hooks/use-alerts";
import { alertPrefs, useAlertPrefs } from "@/lib/alert-prefs";
import { timeAgo } from "@/lib/format";
import { notificationTarget } from "@/lib/notification-target";
import { pushState, refreshPush, turnPushOn } from "@/lib/push";
import { canSpeak, hush, listenForFirstTap, playTune, speak, useSoundReady } from "@/lib/ring";
import { cn } from "@/lib/utils";

const ICON: Record<AlertKind, LucideIcon> = { call: HandPlatter, ready: ConciergeBell, order: ChefHat, online: Globe };
// With the time, so a guest who calls again rings again on a silenced device.
const keyOf = (alert: StaffAlert) => `${alert.kind}:${alert.id}:${alert.since}`;

const NOTIFICATION: Record<AlertKind, string> = { call: "service.requested", ready: "order.ready", order: "order.new", online: "online-order.created" };

/** Rings and speaks until someone takes the alert, like an incoming call. On every staff screen. */
export function Ringer({ user }: { user: SessionUser }) {
  const pathname = usePathname();
  const prefs = useAlertPrefs();
  const { data } = useAlerts();
  const take = useTakeAlert();
  const heard = useSoundReady();
  const [silenced, setSilenced] = useState<ReadonlySet<string>>(new Set());

  useEffect(listenForFirstTap, []);

  const ringing = (data ?? []).filter((a) => !prefs.off.includes(a.kind) && !silenced.has(keyOf(a))).sort((a, b) => a.since.localeCompare(b.since));
  const latest = useRef(ringing);
  useEffect(() => {
    latest.current = ringing;
  });

  const loud = prefs.sound && ringing.length > 0;
  useEffect(() => {
    if (!loud) return;
    const stop = new AbortController();
    const go = async () => {
      for (let turn = 0; !stop.signal.aborted && latest.current.length > 0; turn++) {
        const alert = latest.current[turn % latest.current.length];
        await playTune(alert.kind);
        const { voice, lang } = alertPrefs();
        if (voice && !stop.signal.aborted) {
          const spoken = canSpeak(lang) ? lang : "en";
          await speak(alertText(alert, spoken), spoken);
        }
        await new Promise((next) => setTimeout(next, 1200));
      }
    };
    // Two tabs on one computer take turns instead of ringing over each other.
    if (navigator.locks) navigator.locks.request("restropulse-ring", { signal: stop.signal }, go).catch(() => undefined);
    else void go();
    return () => {
      stop.abort();
      hush();
    };
  }, [loud]);

  // The kitchen screen already shows new tickets with their own Accept button.
  const cards = ringing.filter((a) => !(a.kind === "order" && pathname?.startsWith("/kds")));
  const silence = (alert: StaffAlert) => setSilenced(new Set([...silenced, keyOf(alert)]));

  return (
    <>
      <PhoneRingOffer user={user} />
      {cards.length > 0 && (
        <section aria-label="Needs someone now" aria-live="assertive" className="pointer-events-none fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-60 flex flex-col gap-2.5 sm:inset-x-auto sm:top-20 sm:right-5 sm:bottom-auto sm:w-96 print:hidden">
          {cards.slice(0, 3).map((alert, i) => {
            const Icon = ICON[alert.kind];
            return (
              <article key={keyOf(alert)} className={cn("pointer-events-auto animate-in rounded-3xl border bg-popover p-4 text-popover-foreground shadow-2xl duration-300 fade-in slide-in-from-bottom-6 motion-reduce:animate-none sm:slide-in-from-right-6 sm:slide-in-from-bottom-0", i > 0 && "max-sm:hidden")}>
                <Link href={notificationTarget({ type: NOTIFICATION[alert.kind], entityId: alert.entityId }, user.permissions)} className="flex items-start gap-3.5 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="relative flex size-12 shrink-0 items-center justify-center rounded-full bg-marigold-400 text-[#1c1203]">
                    <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-marigold-400/45 motion-reduce:hidden" />
                    <Icon className="relative size-6" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-heading text-lg leading-tight font-semibold">{alertText(alert, prefs.lang)}</p>
                    {alert.detail && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{alert.detail}</p>}
                    <p className="mt-1 text-xs text-muted-foreground">{timeAgo(alert.since)}</p>
                  </div>
                </Link>
                <div className="mt-3.5 flex gap-2">
                  {alert.kind === "online" ? (
                    <Link href="/online" onClick={() => silence(alert)} className={cn(buttonVariants(), "h-12 flex-1 rounded-2xl text-base")}>See the order</Link>
                  ) : (
                    <Button className="h-12 flex-1 rounded-2xl text-base" disabled={take.isPending} onClick={() => take.mutate(alert)}>
                      {alert.kind === "order" ? "Accept" : prefs.lang === "hi" ? "आ रहा हूँ" : "I'm coming"}
                    </Button>
                  )}
                  <Button variant="outline" className="size-12 shrink-0 rounded-2xl px-0" aria-label="Stop ringing on this device" onClick={() => silence(alert)}><BellOff /></Button>
                </div>
              </article>
            );
          })}
          {prefs.sound && !heard ? (
            <More>Tap anywhere to hear the ring</More>
          ) : (
            <>
              {cards.length > 1 && <More className="sm:hidden">{cards.length - 1} more waiting</More>}
              {cards.length > 3 && <More className="max-sm:hidden">{cards.length - 3} more waiting</More>}
            </>
          )}
        </section>
      )}
    </>
  );
}

function More({ className, children }: { className?: string; children: React.ReactNode }) {
  return <p className={cn("pointer-events-auto rounded-2xl bg-foreground px-4 py-2.5 text-center text-sm font-medium text-background shadow-xl", className)}>{children}</p>;
}

const ASKED = "restropulse_push_asked";

/** Asks once, on phones, whether to ring while the screen is off. */
function PhoneRingOffer({ user }: { user: SessionUser }) {
  const { lang } = useAlertPrefs();
  const [show, setShow] = useState(false);
  const wanted = alertKinds(user.permissions).length > 0;

  useEffect(() => {
    void refreshPush(lang).catch(() => undefined);
  }, [lang, user.id]);
  useEffect(() => {
    if (!wanted || localStorage.getItem(ASKED) || !window.matchMedia("(pointer: coarse)").matches) return;
    let gone = false;
    void pushState().then((state) => !gone && setShow(state === "off"));
    return () => {
      gone = true;
    };
  }, [wanted]);

  if (!show) return null;
  const done = () => {
    localStorage.setItem(ASKED, "1");
    setShow(false);
  };
  return (
    <aside className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 flex items-center gap-3 rounded-3xl border bg-popover p-4 text-popover-foreground shadow-2xl sm:right-5 sm:left-auto sm:w-96 print:hidden">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground"><BellRing className="size-5" /></span>
      <p className="min-w-0 flex-1 text-sm"><span className="block font-semibold">Ring this phone when it is locked?</span>For guests calling and orders that are ready.</p>
      <Button onClick={() => void turnPushOn(lang).then((state) => { done(); if (state === "on") toast.success("This phone will ring"); }, () => toast.error("That did not work. Try again from the bell menu."))}>Turn on</Button>
      <Button variant="ghost" size="icon" aria-label="Not now" onClick={done}><X /></Button>
    </aside>
  );
}
