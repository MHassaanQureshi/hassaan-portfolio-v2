"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { copy, navItems, site } from "@/config/site";
import { lockScroll, scrollToTarget, unlockScroll } from "@/lib/motion";
import { TransitionLink } from "./RouteWipe";

interface MenuSheetProps {
  open: boolean;
  activeId: string;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}

export default function MenuSheet({ open, activeId, onClose, triggerRef }: MenuSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      lockScroll();
      const firstLink = sheetRef.current?.querySelector<HTMLElement>(".menu-sheet__link");
      setTimeout(() => firstLink?.focus(), 60);
    } else if (wasOpen.current) {
      wasOpen.current = false;
      unlockScroll();
      triggerRef.current?.focus();
    }
  }, [open, triggerRef]);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && sheetRef.current) {
        const focusables = Array.from(
          sheetRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    onClose();
    if (pathname === "/") {
      e.preventDefault();
      // Closing unlocks scrolling in an effect; a scroll started before that is dropped.
      setTimeout(() => scrollToTarget(`#${id}`), 0);
    }
  };

  return (
    <div
      id="mobile-menu-sheet"
      ref={sheetRef}
      className={`menu-sheet ${open ? "is-open" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="Navigation menu"
      aria-hidden={!open}
    >
      <div className="menu-sheet__close-bar">
        <button
          ref={closeBtnRef}
          type="button"
          className="pill-btn"
          onClick={onClose}
          aria-label={copy.menuClose}
        >
          <span>{copy.menuClose} ✕</span>
        </button>
      </div>

      <nav aria-label="Primary mobile">
        <ul className="menu-sheet__list">
          {navItems.map((item, i) => {
            const isActive = activeId === item.id;
            return (
              <li
                key={item.id}
                className="menu-sheet__item"
                style={{ "--i": i } as React.CSSProperties}
              >
                <TransitionLink
                  href={pathname === "/" ? `#${item.id}` : `/#${item.id}`}
                  className={`menu-sheet__link ${isActive ? "is-active" : ""}`}
                  aria-current={isActive ? "page" : undefined}
                  onClick={(e) => handleNavClick(e, item.id)}
                  tabIndex={open ? 0 : -1}
                >
                  <span className="menu-sheet__number">{item.number}</span>
                  <span>{item.pillLabel}</span>
                </TransitionLink>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="menu-sheet__footer">
        {site.email && (
          <a
            href={`mailto:${site.email}`}
            className="pill-btn"
            tabIndex={open ? 0 : -1}
          >
            <span>{site.email}</span>
          </a>
        )}
        {site.cv && (
          <a
            href={site.cv}
            download
            className="pill-btn"
            tabIndex={open ? 0 : -1}
          >
            <span>{copy.downloadCv}</span>
          </a>
        )}
      </div>
    </div>
  );
}
