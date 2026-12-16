"use client";

import { useRef, useState } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { copy, site } from "@/config/site";
import { motionAllowed, registerMotion } from "@/lib/motion";

export default function SkillsPin() {
  const rootRef = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const [mode, setMode] = useState<"skills" | "tools">("skills");
  const [litIndex, setLitIndex] = useState<number>(-1);

  useGSAP(
    () => {
      registerMotion();
      if (!motionAllowed() || !rootRef.current) return;

      const win = window as unknown as Record<string, unknown>;
      const mm = gsap.matchMedia();

      mm.add("(min-width: 1024px) and (min-height: 600px)", () => {
        ScrollTrigger.create({
          trigger: rootRef.current,
          start: "top top",
          end: "+=180%",
          pin: true,
          scrub: true,
          invalidateOnRefresh: true,
          anticipatePin: 1,
          onUpdate: (self) => {
            const p = self.progress;
            const nextMode = p < 0.55 ? "skills" : "tools";
            setMode(nextMode);

            if (nextMode === "skills") {
              const local = Math.min(1, p / 0.55);
              setLitIndex(Math.floor(local * site.skills.length));
            } else {
              const local = Math.min(1, (p - 0.55) / 0.45);
              setLitIndex(Math.floor(local * site.tools.length));
            }
          },
          onRefresh: () => {
            const scene = win.__hqScene as { remeasure?: () => void } | undefined;
            scene?.remeasure?.();
          },
        });
      });

      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          ScrollTrigger.refresh();
          const scene = win.__hqScene as { remeasure?: () => void } | undefined;
          scene?.remeasure?.();
        }),
      );
    },
    { scope: rootRef, dependencies: [pathname], revertOnUpdate: true },
  );

  const activeList = mode === "skills" ? site.skills : site.tools;

  return (
    <section
      id="skills"
      ref={rootRef}
      data-section="skills"
      data-beat="skills"
      className="skills-section"
      aria-labelledby="skills-heading"
    >
      <span id="Skills" className="visually-hidden" aria-hidden="true" />
      <div className="stop__row stop__row--left">
        <div className="glass stop__card card-reveal" data-reveal data-tilt>
          <h2 id="skills-heading" className="h2">
            {mode === "skills" ? (
              <>
                {copy.skillsSection.skillsFirst}{" "}
                <span className="dim">{copy.skillsSection.skillsMuted}</span>
              </>
            ) : (
              <>
                {copy.skillsSection.toolsFirst}{" "}
                <span className="dim">{copy.skillsSection.toolsMuted}</span>
              </>
            )}
          </h2>

          <ul className="skills-pills" aria-label="Skills and technologies">
            {activeList.map((name, i) => (
              <li key={name} className={`skill-pill ${i <= litIndex ? "is-lit" : ""}`}>
                {name}
              </li>
            ))}
          </ul>

          {/* On phones, reduced motion, or no JS, both lists stay visible together */}
          <div className="skills-mobile-tools">
            <h3 className="h3">
              {copy.skillsSection.toolsFirst}{" "}
              <span className="dim">{copy.skillsSection.toolsMuted}</span>
            </h3>
            <ul className="skills-pills" aria-label="Tools I use">
              {site.tools.map((tool) => (
                <li key={tool} className="skill-pill">
                  {tool}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
