"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useServerTheme } from "@/components/providers/theme-sync";
import { Button } from "@/components/ui/button";

export function useModeSwitch() {
  const { resolvedTheme } = useTheme();
  const { chooseMode } = useServerTheme();
  return () => chooseMode(resolvedTheme === "dark" ? "light" : "dark");
}

/** Light or dark for this device. CSS picks the icon, so it is right before React wakes up. */
export function ThemeButton({ className }: { className?: string }) {
  const flip = useModeSwitch();
  return (
    <Button type="button" variant="ghost" size="icon" className={className} onClick={flip} aria-label="Switch between light and dark">
      <Moon className="dark:hidden" />
      <Sun className="hidden dark:block" />
    </Button>
  );
}
