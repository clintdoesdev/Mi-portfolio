"use client";

import { site } from "@/lib/data";
import { seasons } from "@/lib/seasons";
import { useSeason } from "@/lib/useSeason";

// What the hero's speech bubble says: hello, or the season's greeting.
export function Greeting() {
  const id = useSeason();
  const season = id ? seasons[id] : null;

  return (
    <>
      {season && `${season.greeting} `}
      {/* Kept together, so a long greeting wraps before the name and not inside it. */}
      <span className="inline-block whitespace-nowrap">
        {season ? `I'm ${site.name}` : `Hi, I'm ${site.name}!`}{" "}
        <span className="inline-block origin-[70%_70%] animate-wave motion-reduce:animate-none">
          {season?.emoji ?? "👋"}
        </span>
      </span>
    </>
  );
}
