"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { site } from "@/config/site";
import { lockScroll, motionAllowed, unlockScroll } from "@/lib/motion";
import { pickQualityTier } from "@/lib/quality";

export default function Loader() {
  const ref = useRef<HTMLDivElement>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const html = document.documentElement;
    const win = window as unknown as Record<string, unknown>;
    const mountedAt = performance.now();

    const triggerReveal = () => {
      const hero = document.querySelector<HTMLElement>(".hero");
      hero?.classList.add("is-in");
      const onReveal = win.__hqOnReveal as (() => void) | undefined;
      onReveal?.();
      win.__hqRevealed = true;
    };

    if (
      !motionAllowed() ||
      html.classList.contains("loader-skip") ||
      html.classList.contains("motion-off") ||
      html.classList.contains("motion-failed") ||
      location.pathname !== "/"
    ) {
      setDismissed(true);
      triggerReveal();
      return;
    }

    const countEl = el.querySelector<HTMLElement>(".loader__percent");
    const statusEl = el.querySelector<HTMLElement>(".loader__status");
    const coreEl = el.querySelector<HTMLElement>(".loader__core");
    const world = document.getElementById("page");

    if (!countEl || !statusEl || !coreEl) {
      el.remove();
      triggerReveal();
      return;
    }

    const tier = pickQualityTier();
    const isPoster = tier.name === "poster";
    let fontsReady = false;
    let cur = 0;
    let done = false;
    let forced = false;
    let rafId = 0;

    Promise.all([
      document.fonts.load("800 1em Bricolage Grotesque"),
      document.fonts.load("400 1em Instrument Sans"),
      document.fonts.load("400 italic 1em Fraunces"),
    ])
      .catch(() => undefined)
      .finally(() => {
        fontsReady = true;
      });

    const maxWait = matchMedia("(max-width: 1023px)").matches ? 4000 : 6000;
    const timer = setTimeout(() => {
      forced = true;
    }, maxWait);

    lockScroll();

    const getProgress = () => {
      if (isPoster) return fontsReady ? 1 : 0.2;
      const mod = Boolean(win.__hqSceneModuleLoaded);
      const build = Number(win.__hqSceneBuild ?? 0);
      return (fontsReady ? 0.25 : 0) + (mod ? 0.15 : 0) + build * 0.6;
    };

    const isReady = () => {
      if (isPoster) return fontsReady;
      const sceneDone = Boolean(win.__hqSceneReady) || Boolean(win.__hqSceneFailed);
      return fontsReady && sceneDone;
    };

    const exit = () => {
      clearTimeout(timer);
      const minimum = matchMedia("(max-width: 1023px)").matches ? 800 : 1400;
      const remaining = Math.max(0, minimum - (performance.now() - mountedAt));
      gsap
        .timeline({
          delay: remaining / 1000,
          onComplete: () => {
            setDismissed(true);
            if (site.loaderRepeat === "skip") {
              try {
                sessionStorage.setItem("hqSeen", "1");
              } catch {
                // ignore storage issues
              }
            }
            unlockScroll();
          },
        })
        .to(coreEl, { opacity: 0, duration: matchMedia("(max-width: 1023px)").matches ? 0.25 : 0.35, ease: "power2.in" })
        .add(triggerReveal)
        .fromTo(
          world ?? el,
          { clipPath: "circle(0px at 50% 55%)" },
          { clipPath: "circle(150vmax at 50% 55%)", duration: matchMedia("(max-width: 1023px)").matches ? 0.7 : 0.95, ease: "power3.inOut" },
          "-=0.1",
        )
        .set(world ?? el, { clearProps: "clipPath" });
    };

    const frame = () => {
      const target = isReady() || forced ? 1 : Math.min(getProgress(), 0.99);
      cur += (target - cur) * 0.2;
      if (target - cur < 0.004) cur = target;
      cur = Math.min(1, Math.max(0, cur));

      countEl.textContent = String(Math.round(cur * 100)).padStart(3, "0");
      el.style.setProperty("--loaded", cur.toFixed(4));
      statusEl.textContent =
        cur >= 0.85 ? "Pixel is ready" : cur >= 0.30 ? "Warming up the chai" : "Lighting the street lamps";
      el.querySelectorAll<HTMLElement>(".loader__letter").forEach((letter, i) => {
        letter.classList.toggle("is-on", cur >= (i + 1) / 7);
      });
      el.querySelectorAll<HTMLElement>(".loader__lamp").forEach((lamp, i) => {
        const threshold = [0.25, 0.55, 0.85][i];
        lamp.classList.toggle("is-on", cur >= threshold);
      });

      if (cur >= 1 && !done) {
        done = true;
        exit();
      } else if (!done) {
        rafId = requestAnimationFrame(frame);
      }
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(rafId);
      unlockScroll();
    };
  }, []);

  if (dismissed) return null;

  return (
    <div id="hq-loader" ref={ref} className="loader">
      <div className="loader__lanterns" aria-hidden="true">
        {[0, 1, 2].map((lamp) => (
          <span key={lamp} className="loader__lamp" />
        ))}
      </div>
      <div className="loader__core">
        <div className="loader__top" aria-hidden="true">
          <p className="loader__status" role="status" aria-live="polite">Lighting the street lamps</p>
          <span className="loader__percent">0%</span>
        </div>
        <div className="loader__word" aria-hidden="true">
          {"HASSAAN".split("").map((letter, i) => (
            <span key={`${letter}-${i}`} className={`loader__letter ${i === 4 ? "is-first-a" : ""}`}>{letter}</span>
          ))}
        </div>
        <div className="loader__road" aria-hidden="true">
          <span className="loader__edge" />
          <span className="loader__line" />
          <span className="loader__pixel">P</span>
        </div>
      </div>
    </div>
  );
}
