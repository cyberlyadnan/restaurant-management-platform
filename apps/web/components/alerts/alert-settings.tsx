"use client";

import { BRAND } from "@/lib/brand";
import { alertText, type AlertKind, type AlertLang } from "@nodedr-restaurant/types";
import { Play } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Segmented } from "@/components/kit/form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { alertKinds } from "@/hooks/use-alerts";
import { useCurrentUser } from "@/hooks/use-auth";
import { setAlertPrefs, useAlertPrefs } from "@/lib/alert-prefs";
import { pushState, turnPushOff, turnPushOn, type PushState } from "@/lib/push";
import { canSpeak, playTune, speak } from "@/lib/ring";

const KINDS: Record<AlertKind, { label: string; hint: string }> = {
  call: { label: "Guests calling", hint: "Waiter, water, bill or a table to clean" },
  ready: { label: "Food is ready", hint: "When the kitchen marks an order ready" },
  order: { label: "New kitchen orders", hint: "Until someone accepts the ticket" },
  online: { label: "Website orders", hint: "Until someone answers" },
};

const LOCKED: Record<PushState, string> = {
  on: "This device rings again every 15 seconds until someone answers.",
  off: "Guests calling and ready food will reach you in your pocket.",
  blocked: "Notifications are blocked for this site. Allow them in your browser's settings, then come back.",
  insecure: "Works once the site has an https address. Until then, keep this screen open to hear the ring.",
  install: `On an iPhone, tap Share, then Add to Home Screen, and open ${BRAND} from there.`,
  unsupported: "This browser cannot do it. Chrome on Android can.",
};

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4 py-3">
      <div className="min-w-0 flex-1"><p className="font-medium">{label}</p>{hint && <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p>}</div>
      {children}
    </div>
  );
}

export function AlertSettings({ onClose }: { onClose: () => void }) {
  const prefs = useAlertPrefs();
  const { data } = useCurrentUser();
  const [locked, setLocked] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void pushState().then(setLocked);
  }, []);

  const flipLocked = async (on: boolean) => {
    setBusy(true);
    try {
      if (on) setLocked(await turnPushOn(prefs.lang));
      else {
        await turnPushOff();
        setLocked("off");
      }
    } catch {
      toast.error("That did not work. Check your connection and try again.");
    }
    setBusy(false);
  };
  const test = async () => {
    setBusy(true);
    await playTune("ready");
    const lang = canSpeak(prefs.lang) ? prefs.lang : "en";
    if (prefs.voice) await speak(alertText({ kind: "ready", table: "4", ask: null, order: null }, lang), lang);
    setBusy(false);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Sound and ringing</DialogTitle>
          <DialogDescription>For this device only.</DialogDescription>
        </DialogHeader>
        <div className="divide-y border-y">
          <Row label="Ring out loud"><Switch aria-label="Ring out loud" checked={prefs.sound} onCheckedChange={(sound) => setAlertPrefs({ sound })} /></Row>
          <Row label="Say what happened" hint={prefs.lang === "hi" && !canSpeak("hi") ? "This device has no Hindi voice, so it speaks English" : `"${alertText({ kind: "ready", table: "4", ask: null, order: null }, prefs.lang)}"`}>
            <Switch aria-label="Say what happened" checked={prefs.voice} disabled={!prefs.sound} onCheckedChange={(voice) => setAlertPrefs({ voice })} />
          </Row>
          <Row label="Language"><Segmented<AlertLang> label="Language" value={prefs.lang} onChange={(lang) => setAlertPrefs({ lang })} options={[{ value: "en", label: "English" }, { value: "hi", label: "हिन्दी" }]} /></Row>
          <Row label="Ring when the phone is locked" hint={locked ? LOCKED[locked] : undefined}>
            <Switch aria-label="Ring when the phone is locked" checked={locked === "on"} disabled={busy || (locked !== "on" && locked !== "off")} onCheckedChange={(on) => void flipLocked(on)} />
          </Row>
        </div>
        <div>
          <p className="font-medium">Ring for</p>
          <div className="mt-1 divide-y">
            {alertKinds(data?.user.permissions).map((kind) => (
              <Row key={kind} {...KINDS[kind]}>
                <Switch aria-label={KINDS[kind].label} checked={!prefs.off.includes(kind)} onCheckedChange={(on) => setAlertPrefs({ off: on ? prefs.off.filter((k) => k !== kind) : [...prefs.off, kind] })} />
              </Row>
            ))}
          </div>
        </div>
        <Button variant="outline" size="lg" disabled={busy} onClick={() => void test()}><Play /> Play a test ring</Button>
      </DialogContent>
    </Dialog>
  );
}
