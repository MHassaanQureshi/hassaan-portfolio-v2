"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { BEATS, zoneAt } from "@/lib/rail";

export default function Wayfinder() {
  const pathname = usePathname();
  const [label, setLabel] = useState("Plaza 000 / 100");
  const [debugEnabled, setDebugEnabled] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(location.search).get("debug") !== "scroll") return;
    setDebugEnabled(true);

    const win = window as unknown as Record<string, unknown>;
    const lastIndex = Math.max(1, BEATS.length - 1);

    win.__hqWayfinder = (travel: number) => {
      const walked = Math.min(1, Math.max(0, travel / lastIndex));
      document.documentElement.style.setProperty("--walked", walked.toFixed(4));
      const pct = String(Math.round(walked * 100)).padStart(3, "0");
      const zone = zoneAt(travel);
      setLabel(`${zone} ${pct} / 100`);
    };

    return () => {
      delete win.__hqWayfinder;
    };
  }, []);

  if (pathname !== "/" || !debugEnabled) return null;

  return (
    <aside className="wayfinder" aria-hidden="true">
      <div className="wayfinder__label">{label}</div>
      <div className="wayfinder__rail">
        <div className="wayfinder__dot" />
      </div>
    </aside>
  );
}
