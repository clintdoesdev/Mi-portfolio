"use client";

import { useSyncExternalStore } from "react";
import { syncBrowserColor } from "@/lib/theme";
import { SEASON_OFF_KEY, type SeasonId } from "@/lib/seasons";

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-season", "data-season-now"],
  });
  return () => observer.disconnect();
}

const read = (attribute: string) => () =>
  document.documentElement.getAttribute(attribute) as SeasonId | null;
const readShown = read("data-season");
const readScheduled = read("data-season-now");
const none = () => null;

/** The season showing right now, or null for the everyday look. */
export function useSeason() {
  return useSyncExternalStore(subscribe, readShown, none);
}

/** The season on the calendar, even if the visitor switched its look off. */
export function useScheduledSeason() {
  return useSyncExternalStore(subscribe, readScheduled, none);
}

// Switching off is remembered per season, so the next holiday still gets its turn.
export function showSeason(season: SeasonId, show: boolean) {
  const root = document.documentElement;
  if (show) root.setAttribute("data-season", season);
  else root.removeAttribute("data-season");
  syncBrowserColor();
  try {
    if (show) localStorage.removeItem(SEASON_OFF_KEY);
    else localStorage.setItem(SEASON_OFF_KEY, season);
  } catch {
    // Storage can be unavailable (private mode); the switch still works for this visit.
  }
}
