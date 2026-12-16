"use client";

import { useRef } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { copy } from "@/config/site";
import { motionAllowed, registerMotion } from "@/lib/motion";

function splitWords(text: string, bold = false) {
  return text.split(" ").map((word, idx, arr) => (
    <span key={`${word}-${idx}`} className="about-word" data-word>
      {bold ? <strong>{word}</strong> : word}
      {idx < arr.length - 1 ? " " : ""}
    </span>
  ));
}

export default function AboutWords() {
  const ref = useRef<HTMLParagraphElement>(null);
  const pathname = usePathname();

  useGSAP(
    () => {
      registerMotion();
      if (!motionAllowed() || !ref.current) return;
      const words = Array.from(ref.current.querySelectorAll<HTMLElement>("[data-word]"));
      if (!words.length) return;

      gsap.fromTo(
        words,
        { opacity: 0.18 },
        {
          opacity: 1,
          stagger: 0.04,
          ease: "none",
          scrollTrigger: {
            trigger: ref.current,
            start: "top 80%",
            end: "top 35%",
            scrub: true,
          },
        },
      );
    },
    { scope: ref, dependencies: [pathname], revertOnUpdate: true },
  );

  return (
    <p ref={ref}>
      {splitWords(copy.about.introBeforeName.trimEnd())}
      {" "}
      {splitWords(copy.about.introName, true)}
      {splitWords(copy.about.introAfterName)}
    </p>
  );
}
