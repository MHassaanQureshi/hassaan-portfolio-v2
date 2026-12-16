"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motionAllowed } from "@/lib/motion";

let wipeGo: ((href: string) => void) | null = null;

export function triggerWipe(href: string) {
  if (wipeGo && motionAllowed()) {
    wipeGo(href);
  } else if (typeof window !== "undefined") {
    window.location.assign(href);
  }
}

export function TransitionLink({
  href,
  children,
  className,
  onClick,
  ref,
  ...rest
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  ref?: React.Ref<HTMLAnchorElement>;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented) return;
    if (
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      href.startsWith("http") ||
      href.startsWith("mailto:") ||
      href.startsWith("#")
    ) {
      return;
    }

    const [basePath, hash] = href.split("#");
    if (basePath === pathname && hash) {
      return;
    }

    if (!motionAllowed()) {
      return;
    }

    e.preventDefault();
    if (wipeGo) {
      wipeGo(href);
    } else {
      router.push(href);
    }
  };

  return (
    <Link ref={ref} href={href} className={className} onClick={handleClick} {...rest}>
      {children}
    </Link>
  );
}

export default function RouteWipe() {
  const panels = useRef<HTMLDivElement>(null);
  const liveRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const isFirstRender = useRef(true);

  useEffect(() => {
    const isPhone = () => matchMedia("(max-width: 1023px)").matches;
    const win = window as unknown as Record<string, unknown>;

    const revealPanels = () => {
      const el = panels.current;
      if (!el) return;
      const [l, r] = Array.from(el.children) as HTMLElement[];
      if (!l || !r) return;

      if (!motionAllowed()) {
        gsap.set(l, { xPercent: -101 });
        gsap.set(r, { xPercent: 101 });
        return;
      }

      const d = isPhone() ? 0.45 : 0.8;
      gsap.to(l, { xPercent: -101, duration: d, ease: "power3.inOut" });
      gsap.to(r, { xPercent: 101, duration: d, ease: "power3.inOut" });
    };

    win.__rrRevealFailsafe = revealPanels;

    wipeGo = (href: string) => {
      const el = panels.current;
      if (!el || !motionAllowed()) {
        router.push(href);
        return;
      }
      const [l, r] = Array.from(el.children) as HTMLElement[];
      const d = isPhone() ? 0.35 : 0.6;
      gsap.killTweensOf([l, r]);
      gsap.fromTo(l, { xPercent: -101 }, { xPercent: 0, duration: d, ease: "power3.inOut" });
      gsap.fromTo(
        r,
        { xPercent: 101 },
        {
          xPercent: 0,
          duration: d,
          ease: "power3.inOut",
          onComplete: () => router.push(href),
        },
      );
      setTimeout(() => revealPanels(), 2500);
    };

    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const lenis = win.__lenis as
      | { scrollTo: (t: number, opts?: { immediate?: boolean }) => void }
      | undefined;

    ScrollTrigger.clearScrollMemory();

    // Restore return scroll position when coming back to home from a project page
    let targetScrollY = 0;
    if (pathname === "/") {
      const saved = sessionStorage.getItem("hqReturnY");
      if (saved) {
        targetScrollY = Number(saved) || 0;
        sessionStorage.removeItem("hqReturnY");
      } else if (location.hash) {
        const hashEl = document.querySelector<HTMLElement>(location.hash);
        if (hashEl) {
          targetScrollY = hashEl.getBoundingClientRect().top + window.scrollY;
        }
      }
    }

    if (lenis) {
      lenis.scrollTo(targetScrollY, { immediate: true });
    } else {
      window.scrollTo(0, targetScrollY);
    }

    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        ScrollTrigger.refresh();
        const scene = win.__hqScene as { remeasure?: () => void } | undefined;
        scene?.remeasure?.();
        revealPanels();

        const h1 = document.querySelector<HTMLElement>("main h1");
        if (h1) {
          if (!h1.hasAttribute("tabindex")) h1.setAttribute("tabindex", "-1");
          h1.focus({ preventScroll: true });
        }
        if (liveRef.current) {
          liveRef.current.textContent = document.title;
        }
      }),
    );

    return () => {
      wipeGo = null;
    };
  }, [pathname, router]);

  return (
    <>
      <div ref={panels} className="wipe" aria-hidden="true">
        <div className="wipe-l" />
        <div className="wipe-r" />
      </div>
      <div ref={liveRef} className="visually-hidden" aria-live="polite" />
    </>
  );
}
