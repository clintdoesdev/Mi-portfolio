"use client";

import { useSyncExternalStore } from "react";

// Five holidays get two small touches on the everyday look: the greeting in the hero's
// speech bubble and a slim string of lights behind the nav (components/Garland.tsx).

export type SeasonId = "christmas" | "newyear" | "valentine" | "easter" | "eid";

export type Season = {
  greeting: string;
  emoji: string;
  /** Lights on the string, in order. They need to read on both themes. */
  lights: [string, string, string];
};

export const seasons: Record<SeasonId, Season> = {
  christmas: { greeting: "Merry Christmas!", emoji: "🎄", lights: ["#e5324a", "#f0b429", "#1fa672"] },
  newyear: { greeting: "Happy New Year!", emoji: "🎆", lights: ["#f0b429", "#6d70f0", "#e0559c"] },
  valentine: { greeting: "Happy Valentine's!", emoji: "💘", lights: ["#e93a70", "#f58aae", "#f0b429"] },
  easter: { greeting: "Happy Easter!", emoji: "🐣", lights: ["#a184f0", "#f0b429", "#4bb98d"] },
  eid: { greeting: "Eid Mubarak!", emoji: "🌙", lights: ["#e0a82e", "#1f9c74", "#e0a82e"] },
};

/* ---- Calendar -------------------------------------------------------------- */

// Holidays that move: Eid (al-Fitr and al-Adha) from the Umm al-Qura calendar, Easter
// from the Gregorian computus. Eid is confirmed by moon sighting and can land a day
// either side, so its window is wider than the day itself. Extend these after 2036.
const eid = [
  "2027-03-09", "2027-05-16", "2028-02-26", "2028-05-05", "2029-02-14", "2029-04-24",
  "2030-02-04", "2030-04-13", "2031-01-24", "2031-04-02", "2032-01-14", "2032-03-22",
  "2033-01-03", "2033-03-12", "2033-12-23", "2034-03-01", "2034-12-12", "2035-02-19",
  "2035-12-01", "2036-02-08", "2036-11-19",
];
const easter = [
  "2027-03-28", "2028-04-16", "2029-04-01", "2030-04-21", "2031-04-13",
  "2032-03-28", "2033-04-17", "2034-04-09", "2035-03-25", "2036-04-13",
];

type Window = [season: SeasonId, from: string, to: string];

function around(season: SeasonId, days: string[], before: number, after: number): Window[] {
  const shift = (day: string, by: number) => {
    const date = new Date(`${day}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + by);
    return date.toISOString().slice(0, 10);
  };
  return days.map((day) => [season, shift(day, -before), shift(day, after)]);
}

// First match wins. "MM-DD" windows repeat every year. The days themselves come
// first, then short moving holidays, then the long run-ups they can overlap.
const calendar: Window[] = [
  ["christmas", "12-24", "12-26"],
  ["newyear", "12-31", "12-31"],
  ["newyear", "01-01", "01-01"],
  ["valentine", "02-14", "02-14"],
  ...around("eid", eid, 1, 3),
  ...around("easter", easter, 2, 1),
  ["valentine", "02-10", "02-14"],
  ["christmas", "12-01", "12-26"],
  ["newyear", "12-27", "12-31"],
  ["newyear", "01-01", "01-05"],
];

/* ---- Reading it ------------------------------------------------------------- */

let current: SeasonId | null | undefined;

// On the visitor's own date. `?season=easter` previews any season, `?season=off` none.
function readSeason() {
  if (current !== undefined) return current;
  const preview = new URLSearchParams(window.location.search).get("season");
  if (preview === "off") return (current = null);
  if (preview && Object.hasOwn(seasons, preview)) return (current = preview as SeasonId);
  const now = new Date();
  const monthDay = `${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const day = `${now.getFullYear()}-${monthDay}`;
  const match = calendar.find(([, from, to]) => {
    const date = from.length === 5 ? monthDay : day;
    return date >= from && date <= to;
  });
  return (current = match?.[0] ?? null);
}

const never = () => () => {};
const none = () => null;

/** The holiday on right now, or null. Always null in the server-rendered page. */
export function useSeason() {
  return useSyncExternalStore(never, readSeason, none);
}
