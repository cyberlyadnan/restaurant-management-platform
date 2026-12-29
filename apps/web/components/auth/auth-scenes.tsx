"use client";

import { useEffect, useState } from "react";
import { Photo } from "@/components/kit/photo";
import { cn } from "@/lib/utils";

const SCENES = [
  { photo: "places/flame", title: "Every ticket finds the right stove", text: "Orders reach the kitchen the moment a table sends them." },
  { photo: "places/dining-room", title: "The whole room at a glance", text: "Who is eating, who is waiting, who wants the bill." },
  { photo: "places/spices", title: "Know what is left on the shelf", text: "Stock comes down with every dish you sell." },
];
const HOLD = 7000;

/** Three rooms of a restaurant, one after the other. Stands still for people who ask for less motion. */
export function AuthScenes() {
  const [at, setAt] = useState(0);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const read = () => setMoving(!calm.matches);
    read();
    calm.addEventListener("change", read);
    return () => calm.removeEventListener("change", read);
  }, []);
  useEffect(() => {
    if (!moving) return;
    const timer = setTimeout(() => setAt((now) => (now + 1) % SCENES.length), HOLD);
    return () => clearTimeout(timer);
  }, [at, moving]);

  return (
    <>
      {SCENES.map((scene, i) => (
        <Photo key={scene.photo} name={scene.photo} eager={i === 0} sizes="55vw" className={cn("absolute inset-0 -z-20 size-full transition-[opacity,scale] duration-[1400ms,9000ms] ease-out motion-reduce:transition-none", i === at ? "scale-105 opacity-100 motion-reduce:scale-100" : "scale-100 opacity-0")} />
      ))}
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/85 via-black/15 via-55% to-black/10" />
      <div className="mt-auto w-full p-10 xl:p-14">
        <div className="grid">
          {SCENES.map((scene, i) => (
            <div key={scene.title} aria-hidden={i !== at} className={cn("col-start-1 row-start-1 self-end transition-opacity duration-700", i === at ? "opacity-100" : "opacity-0")}>
              <p className="max-w-lg font-heading text-4xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance xl:text-5xl">{scene.title}</p>
              <p className="mt-4 max-w-md text-lg text-white/85">{scene.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 flex gap-2">
          {SCENES.map((scene, i) => (
            <button key={scene.title} type="button" aria-label={`Show: ${scene.title}`} aria-current={i === at} onClick={() => setAt(i)} className="group w-14 rounded-full py-2.5 outline-none focus-visible:ring-2 focus-visible:ring-white">
              <span className={cn("block h-1 rounded-full transition-colors", i === at ? "bg-marigold-400" : "bg-white/35 group-hover:bg-white/60")} />
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
