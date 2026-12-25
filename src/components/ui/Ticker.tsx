"use client";

import { site, tickerItems } from "@/lib/data";
import { seasons } from "@/lib/seasons";
import { useSeason } from "@/lib/useSeason";

export function Ticker() {
  const season = useSeason();
  const items = season ? [`${seasons[season].greeting.replace(/!$/, "")} from ${site.name}`, ...tickerItems] : tickerItems;
  const ticker = [...items, ...items, ...items, ...items];

  return (
    <div className="flex w-max animate-marquee gap-8 motion-reduce:animate-none">
      {ticker.map((item, i) => (
        <span
          key={i}
          aria-hidden={i >= items.length}
          className="flex shrink-0 items-center gap-8 whitespace-nowrap font-mono text-sm uppercase tracking-[0.12em] text-muted"
        >
          {item}
          <span aria-hidden className="text-accent">
            ✦
          </span>
        </span>
      ))}
    </div>
  );
}
