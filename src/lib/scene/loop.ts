import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import * as THREE from "three";
import { site } from "@/config/site";
import { triggerWipe } from "@/components/RouteWipe";
import { gait } from "@/lib/pet/gait";
import { updatePet } from "@/lib/pet/moods";
import { getTierPreset, type QualityTier } from "@/lib/quality";
import {
  BEATS,
  BANNER_HEIGHT,
  BANNER_TOP,
  BANNER_VIEW_DISTANCE,
  BANNER_WIDTH,
  locate,
  measure,
  sceneMixAt,
  projectBannerZ,
} from "@/lib/rail";
import { lerp, smoothDamp, smoothstep } from "@/lib/spring";
import { motionAllowed } from "@/lib/motion";
import { buildWorld } from "./world";

export interface SceneAPI {
  remeasure: () => void;
  jumpTo: (target: "home" | "404" | string) => void;
  dispose: () => void;
}

export async function startScene(
  canvas: HTMLCanvasElement,
  initialTier: QualityTier,
  report: (p: number) => void,
): Promise<SceneAPI> {
  const win = window as unknown as Record<string, unknown>;
  if (win.__hqScene) return win.__hqScene as SceneAPI;

  let tier = { ...initialTier };
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: tier.msaa > 0,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(tier.dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  report(0.1);

  const world = await buildWorld(renderer, tier, (sub) => {
    report(0.1 + sub * 0.9);
  });

  const routeBeats = BEATS.map((beat) =>
    beat.beat === "a-hole"
      ? {
          ...beat,
          pos: [world.aHole.x, world.aHole.y, beat.pos[2]] as [number, number, number],
          look: [world.aHole.x, world.aHole.y, beat.look[2]] as [number, number, number],
        }
      : beat,
  );
  const eyeCurve = new THREE.CatmullRomCurve3(
    routeBeats.map((b) => new THREE.Vector3(...b.pos)),
    false,
    "centripetal",
  );
  const aimCurve = new THREE.CatmullRomCurve3(
    routeBeats.map((b) => new THREE.Vector3(...b.look)),
    false,
    "centripetal",
  );
  const petViewOffset = new THREE.Vector3();
  const cameraForward = new THREE.Vector3();
  const scalePetToFrame = (screenFraction = 0.16) => {
    world.camera.getWorldDirection(cameraForward);
    petViewOffset.copy(world.pet.rig.root.position).sub(world.camera.position);
    const viewDistance = Math.max(4.5, cameraForward.dot(petViewOffset));
    const viewHeight = 2 * viewDistance * Math.tan(THREE.MathUtils.degToRad(world.camera.fov / 2));
    const scale = (viewHeight * screenFraction) / world.petModelHeight;
    world.pet.rig.root.scale.setScalar(Math.min(7, Math.max(0.65, scale)));
  };
  const firstBannerBeat = routeBeats.findIndex((beat) => beat.beat === "plate-1");
  const lastBannerBeat = firstBannerBeat + site.projects.length - 1;
  const aHoleStartBeat = routeBeats.findIndex((beat) => beat.beat === "a-hole");
  let ys = measure(routeBeats);
  let travel = -1;
  let tv = 0;
  let previousEndingProgress = 0;
  let px = 0;
  let py = 0;
  let pointerTargetX = 0;
  let pointerTargetY = 0;
  let parkedBeat: string | null = null;
  let disposed = false;
  const raycaster = new THREE.Raycaster();
  raycaster.layers.enable(1);
  const pointerNdc = new THREE.Vector2();
  const mobileBannerTop = new THREE.Vector3();
  const mobileBannerBottom = new THREE.Vector3();
  const aboutFocusEye = new THREE.Vector3(0, 2.1, -43);
  const aboutFocusAim = new THREE.Vector3(0, 1.1, -52);
  const contactFocusEye = new THREE.Vector3(0, 2.5, -402);
  const contactFocusAim = new THREE.Vector3(0, 1.2, -420);
  const reducedMotion = !motionAllowed();
  let hoveredSlug: string | null = null;
  let activeProjectIndex = -1;

  const sectionProgress = (id: string) => {
    const section = document.getElementById(id);
    if (!section) return { progress: 0, active: false };
    const rect = section.getBoundingClientRect();
    const active = rect.top < window.innerHeight && rect.bottom > 0;
    return {
      progress: active
        ? Math.max(0, Math.min(1, (window.innerHeight - rect.top) / section.offsetHeight))
        : 0,
      active,
    };
  };

  const introState = { intro: 0 };

  const startIntro = (immediate = false) => {
    if (immediate) {
      introState.intro = 1;
      world.revealLanding(true);
      return;
    }
    gsap.to(introState, {
      intro: 1,
      duration: 3.2,
      ease: "power2.out",
    });
    world.revealLanding(false);
  };

  if (win.__hqRevealed) {
    startIntro(true);
  } else {
    win.__hqOnReveal = () => startIntro(false);
  }

  win.__hqCelebrateSend = () => {
    world.pulseTerraceLamps();
    world.pet.celebrated = false;
    world.pet.calm = 1;
  };

  // Auto step-down (section 12.2)
  let frameCount = 0;
  let frameAccum = 0;
  let slowWindows = 0;

  const watchFrameTime = (dt: number) => {
    frameCount += 1;
    frameAccum += dt * 1000;
    if (frameCount < 60) return;
    const avg = frameAccum / frameCount;
    frameCount = 0;
    frameAccum = 0;

    if (avg > 20) {
      slowWindows += 1;
      if (slowWindows >= 2) {
        slowWindows = 0;
        if (tier.name !== "lite") {
          const liteTier = getTierPreset("lite");
          tier = {
            ...liteTier,
            dpr: Math.min(tier.dpr, liteTier.dpr),
            shadows: 0,
            bloom: false,
          };
          renderer.setPixelRatio(tier.dpr);
          world.setShadows(false);
          world.setBloom(false);
        } else if (tier.dpr > 0.75) {
          tier.dpr = Math.max(0.75, tier.dpr - 0.25);
          renderer.setPixelRatio(tier.dpr);
        }
      }
    } else {
      slowWindows = 0;
    }
  };

  const getProjectAt = (clientX: number, clientY: number) => {
    pointerNdc.set(
      (clientX / Math.max(1, window.innerWidth)) * 2 - 1,
      -(clientY / Math.max(1, window.innerHeight)) * 2 + 1,
    );
    raycaster.setFromCamera(pointerNdc, world.camera);
    const hit = raycaster.intersectObjects(world.raycastTargets, false)[0];
    return typeof hit?.object.userData.slug === "string" ? hit.object.userData.slug : null;
  };

  const setHoveredProject = (slug: string | null) => {
    if (slug === hoveredSlug) return;
    hoveredSlug = slug;
    window.dispatchEvent(
      new CustomEvent("hq:plate-hover", { detail: { hovered: Boolean(slug) } }),
    );
  };

  const setActiveProject = (index: number | null) => {
    const nextIndex = index ?? -1;
    if (nextIndex === activeProjectIndex) return;
    activeProjectIndex = nextIndex;
    window.dispatchEvent(
      new CustomEvent("hq:project-active", {
        detail: { index },
      }),
    );
  };

  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    pointerTargetX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    pointerTargetY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;

    const targetEl = e.target as HTMLElement | null;
    if (parkedBeat || targetEl?.closest(".glass, header, .menu-sheet, .project-info-card, a, button")) {
      setHoveredProject(null);
      return;
    }

    setHoveredProject(getProjectAt(e.clientX, e.clientY));
  };

  window.addEventListener("pointermove", onPointerMove, { passive: true });

  const onPointerClick = (e: MouseEvent) => {
    if (parkedBeat) return;
    const targetEl = e.target as HTMLElement | null;
    if (targetEl?.closest(".glass, header, .menu-sheet, .project-info-card, a, button, input, textarea")) return;

    const slug = getProjectAt(e.clientX, e.clientY);
    if (!slug) return;

    sessionStorage.setItem("hqReturnY", String(window.scrollY));
    triggerWipe(`/work/${slug}`);
  };

  window.addEventListener("click", onPointerClick);

  const tick = (_t: number, dtMs: number) => {
    if (disposed) return;
    const dt = Math.min(Math.max(dtMs / 1000, 0.001), 0.1);
    const nowSec = performance.now() / 1000;

    // Responsive FOV: lerp(64, 46, smoothstep(aspect, 0.6, 1.5))
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    if (parkedBeat === "404") {
      setActiveProject(null);
      world.eye.set(0, 1.85, -18);
      world.aim.set(0, 1.85, -36);
      world.camera.position.copy(world.eye);
      world.camera.lookAt(world.aim);
      world.setTheme("night", true);
      world.update(2, world.eye.z, dt);

      // Pet sitting alone in arches looking left/right every 1.6s
      world.pet.rig.root.position.set(0, 0, -25);
      world.pet.rig.root.rotation.y = 0;
      const lookYaw = Math.sin(nowSec * ((Math.PI * 2) / 3.2)) * 0.65;
      gait(world.pet.rig, world.pet.g, 0, nowSec, dt, {
        isWaiting: true,
        isSitting: true,
        lookYaw,
      });
      scalePetToFrame();
      world.render();
      return;
    }

    let currentTravel = travel;
    if (parkedBeat && parkedBeat.startsWith("plate-")) {
      const idx = routeBeats.findIndex((b) => b.beat === parkedBeat);
      currentTravel = idx >= 0 ? idx : 7;
      travel = currentTravel;
    } else {
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const probe =
        window.scrollY >= maxScroll - 2
          ? ys[ys.length - 1]
          : window.scrollY + window.innerHeight / 2;
      const target = locate(probe, ys);
      if (travel < 0) {
        travel = target;
      } else {
        [travel, tv] = smoothDamp(travel, target, tv, 0.28, dt);
      }
      currentTravel = travel;
    }

    const projectIndex =
      currentTravel >= firstBannerBeat - 0.45 && currentTravel <= lastBannerBeat + 0.45
        ? Math.min(
            site.projects.length - 1,
            Math.max(0, Math.round(currentTravel - firstBannerBeat)),
          )
        : null;
    setActiveProject(projectIndex);

    const baseFov = lerp(64, 46, smoothstep(0.6, 1.5, aspect));
    const holeFocus =
      smoothstep(aHoleStartBeat - 0.65, aHoleStartBeat, currentTravel) *
      (1 - smoothstep(aHoleStartBeat + 1, aHoleStartBeat + 1.65, currentTravel));
    const fov = baseFov - 14 * holeFocus;
    if (Math.abs(world.camera.fov - fov) > 0.05) {
      world.camera.fov = fov;
      world.camera.updateProjectionMatrix();
    }

    const u = Math.min(1, Math.max(0, currentTravel / Math.max(1, routeBeats.length - 1)));
    eyeCurve.getPoint(u, world.eye);
    aimCurve.getPoint(u, world.aim);

    const isPhone = matchMedia("(max-width: 760px)").matches;
    const aboutState = isPhone ? sectionProgress("about") : { progress: 0, active: false };
    let aboutCharacterFocus = 0;
    const contactState = sectionProgress("contact");
    const endingProgress =
      reducedMotion && contactState.active ? 1 : contactState.progress;
    const endingReversing =
      contactState.active && endingProgress < previousEndingProgress - 0.0005;
    previousEndingProgress = contactState.active ? endingProgress : 0;
    const isOnProjectBanner =
      currentTravel >= firstBannerBeat - 0.5 && currentTravel <= lastBannerBeat + 0.5;

    if (isOnProjectBanner) {
      const desiredDistance =
        BANNER_WIDTH /
        (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * aspect);
      world.eye.z += Math.max(0, desiredDistance - BANNER_VIEW_DISTANCE);
    }

    if (isPhone && currentTravel < 1.5) {
      const heroFitProgress = 1 - smoothstep(0.6, 1.5, currentTravel);
      const viewWidthPerUnit = 2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * aspect;
      const fitDistance = (world.heroWordWidth + 4) / viewWidthPerUnit;
      const currentDistance = world.eye.distanceTo(world.aim);
      world.eye.z += Math.max(0, fitDistance - currentDistance) * heroFitProgress;
    }

    if (
      isPhone &&
      currentTravel >= 2.2 &&
      !isOnProjectBanner &&
      !aboutState.active
    ) {
      world.aim.y -= 1.65;
    }

    if (!parkedBeat && currentTravel < 1.5) {
      const k = 1 - (1 - introState.intro) ** 3;
      world.eye.z += (1 - k) * 14;
      world.eye.y += (1 - k) * 1.8;
    }

    if (aboutState.active) {
      aboutCharacterFocus =
        smoothstep(0.02, 0.18, aboutState.progress) *
        (1 - smoothstep(0.34, 0.62, aboutState.progress));
      world.eye.lerp(aboutFocusEye, aboutCharacterFocus);
      world.aim.lerp(aboutFocusAim, aboutCharacterFocus);
      const card = document.querySelector<HTMLElement>("#about .about-card");
      if (card) {
        const reveal = smoothstep(0.42, 0.64, aboutState.progress);
        card.style.opacity = String(reveal);
        card.style.transform = `translateY(${(1 - reveal) * 18}px)`;
        card.style.visibility = reveal > 0.001 ? "visible" : "hidden";
        card.style.pointerEvents = reveal >= 0.98 ? "auto" : "none";
      }
      document.getElementById("about")?.setAttribute(
        "data-about-stage",
        aboutState.progress >= 0.42 ? "card" : "character",
      );
    } else if (isPhone) {
      const card = document.querySelector<HTMLElement>("#about .about-card");
      if (card) {
        card.style.opacity = "0";
        card.style.transform = "translateY(18px)";
        card.style.visibility = "hidden";
        card.style.pointerEvents = "none";
      }
    }

    const contactFocus = smoothstep(0.12, 0.58, endingProgress);
    world.eye.lerp(contactFocusEye, contactFocus);
    world.aim.lerp(contactFocusAim, contactFocus);
    window.dispatchEvent(
      new CustomEvent("hq:ending-progress", {
        detail: {
          progress: endingProgress,
          active: contactState.active,
          reversing: endingReversing,
        },
      }),
    );

    px += (pointerTargetX - px) * (1 - Math.exp(-3 * dt));
    py += (pointerTargetY - py) * (1 - Math.exp(-3 * dt));

    world.camera.position.copy(world.eye);
    world.camera.lookAt(world.aim);
    world.camera.rotateY(-px * 0.06);
    world.camera.rotateX(py * 0.035);
    world.camera.updateMatrixWorld();

    const mobileVisit = document.querySelector<HTMLElement>(".project-visit-mobile");
    if (isPhone && isOnProjectBanner && activeProjectIndex >= 0 && mobileVisit) {
      const bannerZ = projectBannerZ(activeProjectIndex);
      mobileBannerTop.set(0, BANNER_TOP, bannerZ).project(world.camera);
      mobileBannerBottom.set(0, BANNER_TOP - BANNER_HEIGHT, bannerZ).project(world.camera);
      const bannerTopPx = (1 - mobileBannerTop.y) * window.innerHeight * 0.5;
      const bannerBottomPx = (1 - mobileBannerBottom.y) * window.innerHeight * 0.5;
      const buttonHeight = mobileVisit.offsetHeight || 44;
      const safeTop = 68;
      const safeBottom = 16;
      const aboveTop = bannerTopPx - buttonHeight - 8;
      const buttonTop = Math.min(
        window.innerHeight - buttonHeight - safeBottom,
        Math.max(safeTop, aboveTop >= safeTop ? aboveTop : bannerBottomPx + 8),
      );
      mobileVisit.style.left = `${(mobileBannerTop.x + 1) * window.innerWidth * 0.5}px`;
      mobileVisit.style.top = `${buttonTop}px`;
      mobileVisit.style.visibility = "visible";
    } else if (mobileVisit) {
      mobileVisit.style.visibility = "hidden";
    }

    const { night, morning } = sceneMixAt(currentTravel);
    world.setNightMix(night, morning);

    const chipPassed = world.update(
      currentTravel,
      world.eye.z,
      dt,
      endingProgress,
      endingReversing,
    );
    const petPose = updatePet(world.pet, world.eye.x, world.eye.z, currentTravel, chipPassed, dt);
    const petSettle =
      contactState.active ? smoothstep(0.25, 0.55, endingProgress) : 0;
    if (petSettle > 0) {
      world.pet.x = lerp(world.pet.x, 0, petSettle);
      world.pet.z = lerp(world.pet.z, -420, petSettle);
      world.pet.vel = 0;
      world.pet.rig.root.position.set(world.pet.x, 0, world.pet.z);
      world.pet.rig.root.rotation.y = 0;
      gait(world.pet.rig, world.pet.g, 0, nowSec, dt, { isWaiting: true });
    } else {
      gait(world.pet.rig, world.pet.g, Math.abs(world.pet.vel), nowSec, dt, {
        startleElapsed: world.pet.startleElapsed,
        celebrateElapsed: world.pet.celebrateElapsed,
        playHopElapsed: world.pet.playHopElapsed,
        ...petPose,
      });
    }
    scalePetToFrame(lerp(0.16, 0.27, aboutCharacterFocus));

    const wf = win.__hqWayfinder as ((t: number) => void) | undefined;
    wf?.(currentTravel);

    watchFrameTime(dt);
    world.render();
  };

  gsap.ticker.add(tick);

  const onVis = () => {
    if (document.hidden) gsap.ticker.remove(tick);
    else if (!disposed) gsap.ticker.add(tick);
  };
  const onResize = () => {
    ys = measure(routeBeats);
    world.resize();
  };
  const onRefresh = () => {
    ys = measure(routeBeats);
  };
  const onPageShow = () => {
    ys = measure(routeBeats);
    travel = locate(window.scrollY + window.innerHeight / 2, ys);
    tv = 0;
  };

  document.addEventListener("visibilitychange", onVis);
  window.addEventListener("resize", onResize);
  ScrollTrigger.addEventListener("refresh", onRefresh);
  window.addEventListener("pageshow", onPageShow);

  const api: SceneAPI = {
    remeasure: () => {
      ys = measure(routeBeats);
    },
    jumpTo: (target: string) => {
      if (target === "home") {
        parkedBeat = null;
        canvas.classList.remove("is-dimmed");
        ys = measure(routeBeats);
        travel = locate(window.scrollY + window.innerHeight / 2, ys);
        tv = 0;
        const { night, morning } = sceneMixAt(travel);
        world.setNightMix(night, morning);
      } else if (target === "404") {
        parkedBeat = "404";
        canvas.classList.add("is-dimmed");
      } else if (target.startsWith("plate-")) {
        parkedBeat = target;
        canvas.classList.add("is-dimmed");
        world.setTheme("day", true);
      }
    },
    dispose: () => {
      if (disposed) return;
      disposed = true;
      gsap.ticker.remove(tick);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", onResize);
      ScrollTrigger.removeEventListener("refresh", onRefresh);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("click", onPointerClick);
      world.dispose();
      renderer.dispose();
      delete win.__hqScene;
    },
  };

  window.addEventListener("pagehide", api.dispose, { once: true });
  win.__hqScene = api;
  report(1);

  // Sync route pose on initial mount if loaded directly on /work/[slug]
  const path = location.pathname;
  if (path.startsWith("/work/")) {
    const slug = path.slice("/work/".length).split("/")[0];
    const idx = site.projects.findIndex((p) => p.slug === slug);
    if (idx >= 0) api.jumpTo(`plate-${idx + 1}`);
  } else if (path !== "/") {
    api.jumpTo("404");
  }

  return api;
}
