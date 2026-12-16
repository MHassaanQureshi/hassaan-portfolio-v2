"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { copy, navItems, site } from "@/config/site";
import { scrollToTarget } from "@/lib/motion";
import MenuSheet from "./MenuSheet";
import { TransitionLink } from "./RouteWipe";

export default function NavPills() {
  const pathname = usePathname();
  const [activeId, setActiveId] = useState<string>("home");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => {
      if (pathname !== "/") {
        if (pathname.startsWith("/work/")) setActiveId("projects");
        return;
      }

      const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-section]"));
      const probe = window.scrollY + window.innerHeight * 0.55;
      let current = "home";

      for (const section of sections) {
        const top = section.getBoundingClientRect().top + window.scrollY;
        if (top <= probe) {
          const name = section.dataset.section;
          if (name === "experience") current = "about";
          else if (name) current = name;
        }
      }
      setActiveId(current);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  const handleAnchor = (event: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    if (pathname === "/") {
      event.preventDefault();
      scrollToTarget(`#${id}`);
    }
  };
  const activeIndex = Math.max(0, navItems.findIndex((item) => item.id === activeId));

  return (
    <>
      <header className="site-header">
        <div className="header-left">
          <TransitionLink
            href={pathname === "/" ? "#home" : "/"}
            className="brand-pill"
            onClick={(event) => handleAnchor(event, "home")}
            aria-label={site.name}
          >
            <span className="brand-pill__full visually-hidden">{site.name}</span>
            <span className="brand-pill__short" aria-hidden="true">{site.short}</span>
          </TransitionLink>
          <TransitionLink
            href={pathname === "/" ? "#contact" : "/#contact"}
            className="pill-btn pill-btn--accent header-say-hi"
            onClick={(event) => handleAnchor(event, "contact")}
          >
            <span>Say hi</span>
          </TransitionLink>
        </div>

        <nav className="nav-desktop" aria-label="Primary">
          <div
            className="nav-pills"
            style={{ "--active-offset": `${activeIndex * 100}%` } as React.CSSProperties}
          >
            {navItems.map((item) => {
              const isActive = activeId === item.id;
              return (
                <TransitionLink
                  key={item.id}
                  href={pathname === "/" ? `#${item.id}` : `/#${item.id}`}
                  className={`nav-pill ${isActive ? "is-active" : ""}`}
                  aria-label={`${item.number} ${item.pillLabel}`}
                  aria-current={isActive ? "page" : undefined}
                  onClick={(event) => handleAnchor(event, item.id)}
                >
                  <span className="nav-pill__number">{item.number}</span>
                  <span className="nav-pill__label">{item.pillLabel}</span>
                </TransitionLink>
              );
            })}
          </div>
        </nav>

        <div className="header-right">
          {site.cv && (
            <a href={site.cv} download className="pill-btn header-desktop-only">
              <span>{copy.downloadCv}</span>
            </a>
          )}
          <button
            ref={menuTriggerRef}
            type="button"
            className="pill-btn nav-menu-trigger"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu-sheet"
            onClick={() => setMenuOpen(true)}
          >
            <span>{copy.menuOpen}</span>
          </button>
        </div>
      </header>

      <MenuSheet
        open={menuOpen}
        activeId={activeId}
        onClose={() => setMenuOpen(false)}
        triggerRef={menuTriggerRef}
      />
    </>
  );
}
