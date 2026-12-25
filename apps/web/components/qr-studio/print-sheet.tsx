"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";

/** Puts `children` on paper alone, at real size, then closes. */
export function PrintSheet({ page, onDone, children }: { page: string; onDone: () => void; children: React.ReactNode }) {
  useEffect(() => {
    let cancelled = false;
    const images = [...document.querySelectorAll<HTMLImageElement>(".print-sheet img")];
    Promise.all([document.fonts.ready, ...images.map((img) => img.decode().catch(() => undefined))]).then(() => {
      if (cancelled) return;
      window.print();
      onDone();
    });
    return () => {
      cancelled = true;
    };
    // Runs once per print.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return createPortal(
    <div className="print-sheet">
      <style>{`@page { size: ${page}; margin: 0 }`}</style>
      {children}
    </div>,
    document.body,
  );
}
