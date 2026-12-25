"use client";

import { seasons } from "@/lib/seasons";
import { showSeason, useScheduledSeason, useSeason } from "@/lib/useSeason";

// Lets visitors turn the seasonal look off (or back on). Only there in season.
export function SeasonSwitch() {
  const scheduled = useScheduledSeason();
  const on = useSeason() !== null;
  if (!scheduled) return null;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => showSeason(scheduled, !on)}
      className="flex cursor-pointer items-center gap-2.5 text-left text-foreground"
    >
      <span className={`flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${on ? "bg-accent" : "bg-faint"}`}>
        <span className={`h-4 w-4 rounded-full bg-white transition-transform ${on ? "translate-x-4" : ""}`} />
      </span>
      {seasons[scheduled].name} look
    </button>
  );
}
