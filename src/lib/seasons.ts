// Seasonal looks. Everything about a season except its artwork lives here: when it
// runs, its colours and its words. The artwork is in src/components/season.

export type SeasonId = "christmas" | "newyear" | "valentine" | "easter" | "eid";

type Palette = {
  background: string;
  accent: string;
  /** Hologram, lights and particles: four colours that read on this background. */
  glow: [string, string, string, string];
};

export type Season = {
  name: string;
  greeting: string;
  emoji: string;
  /** Printed on the hero keyboard's little screen. */
  messages: string[];
  /** Text on top of the accent colour. */
  ink: string;
  /** Lit edge and shaded skirt of accent keycaps and buttons. */
  accentHi: string;
  accentDeep: string;
  light: Palette;
  dark: Palette;
};

export const seasons: Record<SeasonId, Season> = {
  christmas: {
    name: "Christmas",
    greeting: "Merry Christmas!",
    emoji: "🎄",
    messages: ["merry christmas", "npm run sleigh", "git push north-pole main"],
    ink: "#ffffff",
    accentHi: "#ff5266",
    accentDeep: "#8a0c1f",
    light: { background: "#e9f1f4", accent: "#d9142f", glow: ["#d9142f", "#0a8a5f", "#5fa3bd", "#c98a12"] },
    dark: { background: "#050c12", accent: "#e8203b", glow: ["#ff4058", "#1fe3a0", "#a9e6ff", "#ffd36b"] },
  },
  newyear: {
    name: "New Year",
    greeting: "Happy New Year!",
    emoji: "🎆",
    messages: ["happy new year", "git checkout -b new-year", "npm version major"],
    ink: "#ffffff",
    accentHi: "#7f86ff",
    accentDeep: "#2a2a9c",
    light: { background: "#eeeef6", accent: "#4a4be0", glow: ["#4a4be0", "#d23a8a", "#1a92b8", "#c48a10"] },
    dark: { background: "#07071a", accent: "#5a5cf0", glow: ["#8f92ff", "#ff6bb5", "#6fe3ff", "#ffd977"] },
  },
  valentine: {
    name: "Valentine's Day",
    greeting: "Happy Valentine's!",
    emoji: "💘",
    messages: ["happy valentine's day", "code with love", "git commit --forever"],
    ink: "#ffffff",
    accentHi: "#ff6f9f",
    accentDeep: "#8d1040",
    light: { background: "#fbeaef", accent: "#d61f5c", glow: ["#d61f5c", "#f0719c", "#9c2f7a", "#e0562f"] },
    dark: { background: "#17060e", accent: "#e02965", glow: ["#ff4f8b", "#ffa3c2", "#c974ff", "#ffb48a"] },
  },
  eid: {
    name: "Eid",
    greeting: "Eid Mubarak!",
    emoji: "🌙",
    messages: ["eid mubarak", "ship --with-gratitude", "sharing the good code"],
    ink: "#fff4d2",
    accentHi: "#2aa37b",
    accentDeep: "#053d2c",
    light: { background: "#eef3ea", accent: "#0c6b4d", glow: ["#0c6b4d", "#b1810f", "#2f9a86", "#c0780a"] },
    dark: { background: "#04130f", accent: "#0f7c59", glow: ["#38d9a5", "#ffcf66", "#8fe9da", "#fff0c2"] },
  },
  easter: {
    name: "Easter",
    greeting: "Happy Easter!",
    emoji: "🐣",
    messages: ["happy easter", "hunting easter eggs", "hatching new builds"],
    ink: "#221446",
    accentHi: "#d2c0ff",
    accentDeep: "#7a5cc4",
    light: { background: "#f3f0fb", accent: "#b89cff", glow: ["#8562e0", "#d9912a", "#2f9e78", "#dd5a90"] },
    dark: { background: "#0e0b18", accent: "#b89cff", glow: ["#c0a8ff", "#ffdd78", "#86efc0", "#ff9cc4"] },
  },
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

/* ---- Applying a season ------------------------------------------------------- */

export const SEASON_OFF_KEY = "season-off";

// Colour tokens per season, as a stylesheet. globals.css derives the rest of the
// interface (surfaces, borders, keycaps…) from these.
export const seasonStyles = Object.entries(seasons)
  .map(([id, s]) => {
    const vars = (p: Palette) =>
      `--background:${p.background};--accent:${p.accent};${p.glow.map((c, i) => `--glow-${i}:${c}`).join(";")}`;
    return (
      `html[data-season="${id}"]{--ink:${s.ink};--accent-hi:${s.accentHi};--accent-deep:${s.accentDeep};${vars(s.light)}}` +
      `html[data-season="${id}"][data-theme="dark"]{${vars(s.dark)}}`
    );
  })
  .join("");

// Runs in <head> before first paint, on the visitor's own date. `data-season-now` is
// the season on the calendar; `data-season` is the one showing, which is missing when
// the visitor has switched it off. `?season=easter` previews any season.
export const seasonInitScript = `(function(){var d=document.documentElement,c=${JSON.stringify(calendar)},ids=${JSON.stringify(Object.keys(seasons))},t=new Date(),p=function(n){return(n<10?"0":"")+n},md=p(t.getMonth()+1)+"-"+p(t.getDate()),day=t.getFullYear()+"-"+md,now=null,i,w,v;for(i=0;i<c.length;i++){w=c[i];v=w[1].length===5?md:day;if(v>=w[1]&&v<=w[2]){now=w[0];break}}var q=new URLSearchParams(location.search).get("season"),off=null;if(ids.indexOf(q)>=0)now=q;else{try{off=localStorage.getItem("${SEASON_OFF_KEY}")}catch(e){}}if(q==="off")off=now;if(now){d.setAttribute("data-season-now",now);if(off!==now)d.setAttribute("data-season",now)}})()`;
