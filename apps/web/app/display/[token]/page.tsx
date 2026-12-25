"use client";

import { useQuery } from "@tanstack/react-query";
import { Volume2, VolumeX } from "lucide-react";
import { use, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { playSuccessChime } from "@/lib/celebrate";
import { cn } from "@/lib/utils";

interface Board { restaurantName: string; branchName: string; preparing: { number: string }[]; ready: { number: string; since: string | null }[] }
const short = (number: string) => String(Number(number.split("-").pop())).padStart(2, "0");

/** Pickup board for a TV: numbers only, readable from across the room. */
export default function DisplayPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const { data, error } = useQuery({ queryKey: ["display", token], queryFn: () => api.get<Board>(`/public/display/${token}`), refetchInterval: 4_000 });
  const [sound, setSound] = useState(false);
  const seen = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!data) return;
    const now = new Set(data.ready.map((o) => o.number));
    if (sound && seen.current && [...now].some((n) => !seen.current!.has(n))) playSuccessChime();
    seen.current = now;
  }, [data, sound]);

  if (error && !data) return <main className="flex min-h-dvh items-center justify-center bg-sidebar p-8 text-center text-xl text-white">This screen link is not valid. Open a new one from the Delivery page.</main>;
  return (
    <main className="flex min-h-dvh flex-col bg-sidebar text-white">
      <header className="flex items-center justify-between px-[3vw] py-[2.4vh]">
        <p className="font-heading text-[clamp(1.25rem,2vw,2.5rem)] font-semibold">{data?.restaurantName}</p>
        <button type="button" aria-pressed={sound} aria-label={sound ? "Turn sound off" : "Turn sound on"} onClick={() => setSound(!sound)} className="rounded-lg p-3 text-sidebar-foreground hover:text-white">{sound ? <Volume2 /> : <VolumeX />}</button>
      </header>
      <div className="grid flex-1 md:grid-cols-[3fr_2fr]">
        <section className="bg-brand-600 p-[3vw]" aria-live="polite">
          <h1 className="font-heading text-[clamp(1.5rem,3vw,3.5rem)] font-semibold">Ready to collect</h1>
          <ul className="mt-[3vh] flex flex-wrap gap-x-[4vw] gap-y-[1vh]">
            {data?.ready.map((o, i) => <li key={o.number} className={cn("font-heading leading-none font-semibold tabular-nums", i === 0 ? "w-full text-[clamp(5rem,15vw,16rem)] text-marigold-300" : "text-[clamp(3rem,7vw,8rem)]")}>{short(o.number)}</li>)}
          </ul>
          {data?.ready.length === 0 && <p className="mt-[3vh] text-[clamp(1rem,1.6vw,2rem)] opacity-80">Your number appears here when your food is ready.</p>}
        </section>
        <section className="p-[3vw]">
          <h2 className="font-heading text-[clamp(1.5rem,3vw,3.5rem)] font-semibold text-sidebar-foreground">Cooking</h2>
          <ul className="mt-[3vh] flex flex-wrap gap-x-[3vw] gap-y-[1.5vh]">{data?.preparing.map((o) => <li key={o.number} className="font-heading text-[clamp(2.5rem,5vw,6rem)] leading-none font-medium tabular-nums">{short(o.number)}</li>)}</ul>
        </section>
      </div>
    </main>
  );
}
