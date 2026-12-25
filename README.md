# clintdoesdev.site

Clinton's portfolio — a single-page Next.js site built with TypeScript, Tailwind CSS, and Framer Motion.

## Stack

- [Next.js](https://nextjs.org) (App Router)
- TypeScript
- Tailwind CSS v4
- Framer Motion for reveals, the swinging dev pass, and scroll-linked text

## Structure

All content lives in one route (`src/app/page.tsx`) composed from section components in `src/components/`:

- `Nav` — logo, section links, and the keycap light/dark `ThemeToggle`
- `Hero` — letter-drop headline over an interactive `Keyboard` (hover/tap the keys, or type on your own keyboard)
- `WhatIDo` — highlighter-on-scroll paragraph and app-icon skill tiles
- `Work` — project rows with a live preview of each deployed site (`ui/LivePreview.tsx`) or an illustrated mockup (`ui/ProjectMockups.tsx`), plus live-site and GitHub links
- `About` — swinging dev pass, promise checklist, stats, and the social cards (Instagram, X, TikTok)
- `Process` — the "understand, build, ship" steps
- `Contact` + `Footer` — typewriter call to action, terminal status, socials, ticker, and wordmark

Editable copy — bio, stats, skills, keyboard keys, projects (with optional `live` and `repo` links), process steps, contact links — lives in `src/lib/data.ts`. The theme follows the visitor's device unless they use the toggle; it is applied before first paint by the inline script in `src/lib/theme-script.ts`.

## Seasonal looks

The site dresses up for five events, on the visitor's own date, and goes back to its everyday look in between:

| Look | Shows | Preview |
| --- | --- | --- |
| Christmas | 1–26 December | `/?season=christmas` |
| New Year | 27 December – 5 January | `/?season=newyear` |
| Valentine's | 10–14 February | `/?season=valentine` |
| Easter | Good Friday – Easter Monday | `/?season=easter` |
| Eid (al-Fitr and al-Adha) | the day before – 3 days after | `/?season=eid` |

- Colours, greetings, keyboard messages and dates are all in `src/lib/seasons.ts`. Easter and Eid move every year; their dates are listed there up to 2036.
- The sculpture above the keyboard, the falling particles and the string of lights are in `src/components/season/`.
- Visitors can switch a look off in the footer. `/?season=off` shows the everyday site.
- Devices that can't keep up drop the particles automatically, and reduced-motion settings get a still picture.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Build

```bash
npm run build
npm run start
```
