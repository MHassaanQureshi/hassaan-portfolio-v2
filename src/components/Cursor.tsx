"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { motionAllowed } from "@/lib/motion";

export default function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState("");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!motionAllowed() || !matchMedia("(pointer: fine)").matches) {
      el.style.display = "none";
      return;
    }

    const xTo = gsap.quickTo(el, "x", { duration: 0.22, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.22, ease: "power3.out" });
    let plateHovered = false;

    const updateMode = (target: EventTarget | null) => {
      const node = target instanceof HTMLElement ? target : null;
      const isText = node?.matches("input, textarea, [contenteditable]");
      const cursorEl = node?.closest<HTMLElement>("[data-cursor]");
      const interactive = node?.closest("a, button, [role='button'], [data-cursor]");

      el.classList.toggle("is-caret", Boolean(isText));
      if (isText) {
        el.classList.remove("is-ring", "is-view");
        setLabel("");
        return;
      }

      const customLabel = cursorEl?.dataset.cursor;
      if (customLabel === "View" || (!interactive && plateHovered)) {
        el.classList.add("is-ring", "is-view");
        setLabel("View");
      } else if (interactive) {
        el.classList.add("is-ring");
        el.classList.remove("is-view");
        setLabel("");
      } else {
        el.classList.remove("is-ring", "is-view");
        setLabel("");
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      el.classList.add("is-visible");
      xTo(e.clientX);
      yTo(e.clientY);
      updateMode(e.target);
    };

    const onPlateHover = (e: Event) => {
      const detail = (e as CustomEvent<{ hovered: boolean }>).detail;
      plateHovered = Boolean(detail?.hovered);
      if (plateHovered) {
        el.classList.add("is-ring", "is-view");
        setLabel("View");
      } else {
        el.classList.remove("is-ring", "is-view");
        setLabel("");
      }
    };

    const onDown = () => el.classList.add("is-pressed");
    const onUp = () => el.classList.remove("is-pressed");
    const onLeave = () => el.classList.remove("is-visible");

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    window.addEventListener("hq:plate-hover", onPlateHover);

    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("hq:plate-hover", onPlateHover);
    };
  }, []);

  return (
    <div ref={ref} className="dot-cursor" aria-hidden="true">
      <span className="dot-cursor__label">{label}</span>
    </div>
  );
}
