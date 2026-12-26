import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CustomEase } from "gsap/CustomEase";

let registered = false;
let lockCount = 0;

export function registerMotion() {
  if (registered || typeof window === "undefined") return;
  gsap.registerPlugin(ScrollTrigger, CustomEase);
  CustomEase.create("rr", "0.16,1,0.3,1");
  CustomEase.create("rr-inout", "0.65,0,0.35,1");
  CustomEase.create("rr-expo", "0.87,0,0.13,1");
  ScrollTrigger.config({ ignoreMobileResize: true });

  const debug = new URLSearchParams(location.search).get("debug") === "scroll";
  ScrollTrigger.defaults({ markers: debug });

  const win = window as unknown as Record<string, unknown>;
  win.__rrDebug = debug;
  if (debug) {
    win.gsap = gsap;
    win.ScrollTrigger = ScrollTrigger;
  }
  registered = true;
}

export function motionAllowed(): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(location.search);
  if (params.get("motion") === "on") return true;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const conn = (navigator as unknown as {
    connection?: { saveData?: boolean; effectiveType?: string };
  }).connection;
  if (conn?.saveData || /(^|-)2g|3g/.test(conn?.effectiveType || "")) {
    return false;
  }
  return true;
}

export function lockScroll() {
  if (typeof document === "undefined") return;
  lockCount += 1;
  document.documentElement.classList.add("is-locked");
  const page = document.getElementById("page");
  if (page) page.setAttribute("inert", "");
  const lenis = (window as unknown as { __lenis?: { stop: () => void } }).__lenis;
  lenis?.stop();
}

export function unlockScroll() {
  if (typeof document === "undefined") return;
  lockCount = Math.max(0, lockCount - 1);
  if (lockCount === 0) {
    document.documentElement.classList.remove("is-locked");
    const page = document.getElementById("page");
    if (page) page.removeAttribute("inert");
    const lenis = (window as unknown as { __lenis?: { start: () => void } }).__lenis;
    lenis?.start();
  }
}

/** Where the scene shows a section's content, which is rarely its top edge. */
export function sectionScrollY(hash: string): number | null {
  const el = document.querySelector<HTMLElement>(hash);
  if (!el) return null;
  if (hash === "#contact") {
    return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }
  // The camera reaches these sections' content at the middle of the beat.
  const midBeat = ["#about", "#skills", "#education"].includes(hash);
  const box = (hash === "#education" ? el.querySelector<HTMLElement>("[data-beat]") : el) ?? el;
  const rect = box.getBoundingClientRect();
  const top = rect.top + window.scrollY;
  return midBeat && document.documentElement.classList.contains("scene-on")
    ? top + (rect.height - window.innerHeight) / 2
    : top;
}

export function scrollToTarget(destination: string | number, immediate = false) {
  if (typeof window === "undefined") return;
  const target =
    typeof destination === "string" ? (sectionScrollY(destination) ?? destination) : destination;
  const lenis = (window as unknown as {
    __lenis?: {
      resize: () => void;
      scrollTo: (
        t: string | number | HTMLElement,
        opts?: { duration?: number; easing?: (x: number) => number; immediate?: boolean },
      ) => void;
    };
  }).__lenis;

  if (lenis && motionAllowed()) {
    lenis.resize();
    lenis.scrollTo(target, {
      immediate,
      duration: immediate ? 0 : 1.4,
      easing: (t) => 1 - (1 - t) ** 4,
    });
    return;
  }

  if (typeof target === "number") {
    window.scrollTo({ top: target, behavior: immediate ? "auto" : "smooth" });
  } else {
    const el = document.querySelector(target);
    el?.scrollIntoView({ behavior: immediate ? "auto" : "smooth" });
  }
}
