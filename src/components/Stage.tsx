"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { site } from "@/config/site";
import { hasWebGL2, pickQualityTier } from "@/lib/quality";
import type { SceneAPI } from "@/lib/scene/loop";

export default function Stage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pathname = usePathname();
  const [posterMode, setPosterMode] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const win = window as unknown as Record<string, unknown>;

    const tier = pickQualityTier();
    let cancelled = false;
    let sceneApi: SceneAPI | null = null;

    const showPoster = () => {
      document.documentElement.classList.add("poster-mode");
      setPosterMode(true);
      document.getElementById("hq-poster")?.classList.remove("is-hidden");
      win.__hqSceneFailed = true;
    };

    if (!hasWebGL2()) {
      showPoster();
      return;
    }

    const boot = async () => {
      try {
        const mod = await import("@/lib/scene/loop");
        if (cancelled) return;
        win.__hqSceneModuleLoaded = true;

        sceneApi = await mod.startScene(
          canvas,
          tier,
          (p) => {
            win.__hqSceneBuild = p;
          },
        );

        if (cancelled) {
          sceneApi.dispose();
          return;
        }
        win.__hqSceneBuild = 1;
        win.__hqSceneReady = true;
        document.getElementById("hq-poster")?.classList.add("is-hidden");
      } catch (err) {
        console.error("[hq] 3D scene failed to start", err);
        win.__hqSceneFailed = true;
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      console.error("[hq] WebGL context lost; waiting for restoration.");
      sceneApi?.dispose();
      sceneApi = null;
      win.__hqSceneReady = false;
    };
    const onContextRestored = () => {
      win.__hqSceneFailed = false;
      void boot();
    };

    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    const hasIdle = typeof requestIdleCallback === "function";
    const idle = hasIdle
      ? requestIdleCallback(() => void boot(), { timeout: 400 })
      : window.setTimeout(() => void boot(), 30);

    return () => {
      cancelled = true;
      if (hasIdle && typeof cancelIdleCallback === "function") {
        cancelIdleCallback(idle);
      } else {
        clearTimeout(idle);
      }
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
    };
  }, []);

  useEffect(() => {
    const win = window as unknown as Record<string, unknown>;
    const api = win.__hqScene as SceneAPI | undefined;
    if (!api) return;

    if (pathname === "/") {
      api.jumpTo("home");
    } else if (pathname.startsWith("/work/")) {
      const slug = pathname.slice("/work/".length).split("/")[0];
      const idx = site.projects.findIndex((p) => p.slug === slug);
      api.jumpTo(idx >= 0 ? `plate-${idx + 1}` : "404");
    } else {
      api.jumpTo("404");
    }
  }, [pathname]);

  if (posterMode) return null;

  return <canvas ref={canvasRef} className="stage" aria-hidden="true" />;
}
