"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { motionAllowed } from "@/lib/motion";

export default function Reveal() {
  const pathname = usePathname();

  useEffect(() => {
    // The loader reveals the hero once; coming back from a project mounts a new one.
    if ((window as unknown as { __hqRevealed?: boolean }).__hqRevealed) {
      document.querySelector(".hero")?.classList.add("is-in");
    }

    const targets = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (!targets.length) return;

    if (!motionAllowed()) {
      targets.forEach((el) => el.classList.add("is-in"));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );

    targets.forEach((el) => io.observe(el));

    // Gentle pointer tilt on glass cards (mouse only, max 3 deg)
    const cleanups: Array<() => void> = [];
    if (matchMedia("(pointer: fine)").matches) {
      const cards = Array.from(document.querySelectorAll<HTMLElement>("[data-tilt]"));
      for (const card of cards) {
        const rx = gsap.quickTo(card, "rotationX", { duration: 0.4, ease: "power3.out" });
        const ry = gsap.quickTo(card, "rotationY", { duration: 0.4, ease: "power3.out" });

        const onMove = (e: PointerEvent) => {
          if (e.pointerType !== "mouse") return;
          const r = card.getBoundingClientRect();
          const nx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
          const ny = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
          rx(-ny * 3);
          ry(nx * 3);
        };
        const onLeave = () => {
          rx(0);
          ry(0);
        };

        card.addEventListener("pointermove", onMove, { passive: true });
        card.addEventListener("pointerleave", onLeave);
        cleanups.push(() => {
          card.removeEventListener("pointermove", onMove);
          card.removeEventListener("pointerleave", onLeave);
          gsap.set(card, { clearProps: "rotationX,rotationY" });
        });
      }
    }

    return () => {
      io.disconnect();
      cleanups.forEach((fn) => fn());
    };
  }, [pathname]);

  return null;
}
