"use client";

import { useEffect, useState } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motionAllowed, registerMotion } from "@/lib/motion";

interface DebugState {
  scrollY: number;
  triggers: number;
  active: number;
  lenisOn: boolean;
  reduced: boolean;
  viewport: string;
  motionFailed: boolean;
}

export default function MotionProvider({ children }: { children: React.ReactNode }) {
  const [debugInfo, setDebugInfo] = useState<DebugState | null>(null);

  useEffect(() => {
    registerMotion();
    const html = document.documentElement;
    const win = window as unknown as Record<string, unknown>;
    const isDebug = Boolean(win.__rrDebug);

    const updateProgress = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / max));
      html.style.setProperty("--progress", p.toFixed(3));
    };

    const allowed = motionAllowed();
    if (!allowed) {
      html.classList.add("motion-off");
      win.__hqReady = true;
      window.addEventListener("scroll", updateProgress, { passive: true });
      updateProgress();

      if (isDebug) {
        console.warn("[hq] Motion is OFF (reduced motion, save-data or slow network)");
        setDebugInfo({
          scrollY: Math.round(window.scrollY),
          triggers: 0,
          active: 0,
          lenisOn: false,
          reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
          viewport: `${window.innerWidth}x${window.innerHeight}`,
          motionFailed: html.classList.contains("motion-failed"),
        });
      }

      return () => {
        window.removeEventListener("scroll", updateProgress);
      };
    }

    const lenis = new Lenis({
      lerp: 0.085,
      wheelMultiplier: 0.9,
      autoRaf: false,
      syncTouch: false,
    });

    win.__lenis = lenis;
    lenis.on("scroll", () => {
      ScrollTrigger.update();
      updateProgress();
    });

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const refresh = () => {
      ScrollTrigger.refresh();
      const scene = win.__hqScene as { remeasure?: () => void } | undefined;
      scene?.remeasure?.();
    };

    document.fonts?.ready.then(refresh);
    window.addEventListener("load", refresh);

    const onMedia = (e: Event) => {
      const el = e.target as HTMLElement | null;
      if (el?.matches?.("img, video")) refresh();
    };
    document.addEventListener("load", onMedia, true);
    document.addEventListener("loadedmetadata", onMedia, true);

    let roTimer: ReturnType<typeof setTimeout> | null = null;
    const ro = new ResizeObserver(() => {
      if (roTimer) clearTimeout(roTimer);
      roTimer = setTimeout(() => {
        const scene = win.__hqScene as { remeasure?: () => void } | undefined;
        scene?.remeasure?.();
      }, 100);
    });
    const mainEl = document.querySelector("main");
    if (mainEl) ro.observe(mainEl);

    const onPageShow = () => {
      updateProgress();
      refresh();
    };
    window.addEventListener("pageshow", onPageShow);

    win.__hqReady = true;
    html.classList.add("is-ready");
    updateProgress();

    let debugTimer: ReturnType<typeof setInterval> | null = null;
    if (isDebug) {
      const updateDebug = () => {
        const all = ScrollTrigger.getAll();
        setDebugInfo({
          scrollY: Math.round(window.scrollY),
          triggers: all.length,
          active: all.filter((t) => t.isActive).length,
          lenisOn: true,
          reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
          viewport: `${window.innerWidth}x${window.innerHeight}`,
          motionFailed: html.classList.contains("motion-failed"),
        });
      };
      updateDebug();
      debugTimer = setInterval(updateDebug, 200);
    }

    return () => {
      if (roTimer) clearTimeout(roTimer);
      if (debugTimer) clearInterval(debugTimer);
      ro.disconnect();
      window.removeEventListener("load", refresh);
      window.removeEventListener("pageshow", onPageShow);
      document.removeEventListener("load", onMedia, true);
      document.removeEventListener("loadedmetadata", onMedia, true);
      gsap.ticker.remove(tick);
      lenis.destroy();
      delete win.__lenis;
      ScrollTrigger.getAll().forEach((t) => t.kill());
      html.classList.remove("is-ready");
    };
  }, []);

  return (
    <>
      {children}
      {debugInfo && (
        <aside className="debug-panel" aria-hidden="true">
          <div>scrollY: {debugInfo.scrollY}</div>
          <div>
            triggers: {debugInfo.triggers} (active: {debugInfo.active})
          </div>
          <div>Lenis: {debugInfo.lenisOn ? "ON" : "OFF"}</div>
          <div className={debugInfo.reduced ? "debug-panel__warn" : ""}>
            Reduced motion: {debugInfo.reduced ? "ON" : "OFF"}
          </div>
          <div>viewport: {debugInfo.viewport}</div>
          <div>motion-failed: {debugInfo.motionFailed ? "yes" : "no"}</div>
        </aside>
      )}
    </>
  );
}
