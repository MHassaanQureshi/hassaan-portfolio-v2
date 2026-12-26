"use client";

import { copy } from "@/config/site";
import { motionAllowed } from "@/lib/motion";

export default function BackToTop() {
  const onClick = () => {
    const win = window as unknown as {
      __lenis?: { scrollTo: (t: number, opts?: { duration?: number }) => void };
    };
    if (win.__lenis && motionAllowed()) {
      win.__lenis.scrollTo(0, { duration: 2.4 });
    } else {
      window.scrollTo({ top: 0, behavior: motionAllowed() ? "smooth" : "auto" });
    }
  };

  return (
    <button type="button" className="back-to-top" onClick={onClick}>
      <span>{copy.footer.backToTop}</span>
    </button>
  );
}
