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
  BANNER_VIEW_DISTANCE,
  BANNER_WIDTH,
  locate,
  measure,
  sceneMixAt,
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
  // The canvas is sized in CSS to the largest viewport, so a phone's collapsing
  // address bar never forces the drawing buffer to be rebuilt mid-scroll.
  let viewWidth = canvas.clientWidth || window.innerWidth;
  let viewHeight = canvas.clientHeight || window.innerHeight;
  renderer.setSize(viewWidth, viewHeight, false);
  report(0.1);

  const world = await buildWorld(renderer, tier, (sub) => {
    report(0.1 + sub * 0.9);
  });

  world.resize(viewWidth, viewHeight);
  const phoneQuery = matchMedia("(max-width: 760px)");

  const routeBeats = BEATS.map((beat) =>
    beat.beat === "a-hole"
      ? {
          ...beat,
          pos: [world.aHole.x, world.aHole.y, beat.pos[2]] as [number, number, number],
          look: [world.aHole.x, world.aHole.y, beat.look[2]] as [number, number, number],
        }
      : { ...beat },
  );
  let eyeCurve: THREE.CatmullRomCurve3;
  let aimCurve: THREE.CatmullRomCurve3;
  let boardBeats = new Set<number>();
  const fovFor = (aspect: number) => lerp(64, 46, smoothstep(0.6, 1.5, aspect));

  // Stops the camera square to each board, close enough to fill this screen.
  const layoutRoute = () => {
    world.boards.setPortrait(phoneQuery.matches);
    const aspect = viewWidth / Math.max(1, viewHeight);
    const halfTan = Math.tan(THREE.MathUtils.degToRad(fovFor(aspect) / 2));
    boardBeats = new Set();
    const frames = world.boards.frames();
    for (const frame of world.hostFrame ? [world.hostFrame, ...frames] : frames) {
      const candidates = routeBeats
        .map((beat, index) => ({ beat, index }))
        .filter(({ beat }) => beat.beat === frame.beat);
      const target = candidates.find(({ beat }) => beat.at === 0.5);
      if (!target) continue;
      const distance = Math.max(
        frame.height / (2 * halfTan * 0.82),
        frame.width / (2 * halfTan * aspect * 0.94),
      );
      const eye = frame.center.clone().addScaledVector(frame.normal, distance);
      target.beat.pos = [eye.x, eye.y, eye.z];
      // Equal look distances turn the camera evenly from one stop to the next
      const look = eye.clone().addScaledVector(frame.normal, -18);
      target.beat.look = [look.x, look.y, look.z];
      boardBeats.add(target.index);
    }
    const curve = (points: Array<[number, number, number]>) =>
      new THREE.CatmullRomCurve3(
        points.map((point) => new THREE.Vector3(...point)),
        false,
        "centripetal",
      );
    eyeCurve = curve(routeBeats.map((beat) => beat.pos));
    aimCurve = curve(routeBeats.map((beat) => beat.look));
  };
  layoutRoute();

  // Lingers at boards so there is time to read before the camera moves on.
  const dwellAtBoards = (value: number) => {
    const index = Math.floor(value);
    if (!boardBeats.has(index) && !boardBeats.has(index + 1)) return value;
    return index + smoothstep(0.12, 0.88, value - index);
  };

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
  const contactFocusEye = new THREE.Vector3(0, 2.5, -402);
  const contactFocusAim = new THREE.Vector3(0, 1.2, -420);
  const reducedMotion = !motionAllowed();
  let hoveredSlug: string | null = null;
  let activeProjectIndex = -1;
  let endingWasActive = false;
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
  let warmupUntil = Infinity;
  const minDpr = window.devicePixelRatio >= 2 ? 1 : 0.75;

  const watchFrameTime = (dt: number) => {
    // Shader compilation and the intro always stutter; don't judge the device on them.
    if (win.__hqRevealed && warmupUntil === Infinity) warmupUntil = performance.now() + 4000;
    if (performance.now() < warmupUntil) return;
    frameCount += 1;
    frameAccum += dt * 1000;
    if (frameCount < 60) return;
    const avg = frameAccum / frameCount;
    frameCount = 0;
    frameAccum = 0;

    if (avg > 27) {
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
          world.setAccentLights(false);
        } else if (tier.dpr > minDpr) {
          tier.dpr = Math.max(minDpr, tier.dpr - 0.25);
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
      -(clientY / Math.max(1, viewHeight)) * 2 + 1,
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
    const aspect = viewWidth / Math.max(1, viewHeight);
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

    const baseFov = fovFor(aspect);
    const holeFocus =
      smoothstep(aHoleStartBeat - 0.65, aHoleStartBeat, currentTravel) *
      (1 - smoothstep(aHoleStartBeat + 1, aHoleStartBeat + 1.65, currentTravel));
    const fov = baseFov - 14 * holeFocus;
    if (Math.abs(world.camera.fov - fov) > 0.05) {
      world.camera.fov = fov;
      world.camera.updateProjectionMatrix();
    }

    const u = Math.min(1, Math.max(0, dwellAtBoards(currentTravel) / Math.max(1, routeBeats.length - 1)));
    eyeCurve.getPoint(u, world.eye);
    aimCurve.getPoint(u, world.aim);

    const isPhone = phoneQuery.matches;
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
        (BANNER_WIDTH * 1.05) /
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

    if (!parkedBeat && currentTravel < 1.5) {
      const k = 1 - (1 - introState.intro) ** 3;
      world.eye.z += (1 - k) * 14;
      world.eye.y += (1 - k) * 1.8;
    }

    const contactFocus = smoothstep(0.12, 0.58, endingProgress);
    world.eye.lerp(contactFocusEye, contactFocus);
    world.aim.lerp(contactFocusAim, contactFocus);
    // One extra event after leaving lets the ending reset itself.
    if (contactState.active || endingWasActive) {
      window.dispatchEvent(
        new CustomEvent("hq:ending-progress", {
          detail: {
            progress: endingProgress,
            active: contactState.active,
            reversing: endingReversing,
          },
        }),
      );
    }
    endingWasActive = contactState.active;

    px += (pointerTargetX - px) * (1 - Math.exp(-3 * dt));
    py += (pointerTargetY - py) * (1 - Math.exp(-3 * dt));

    world.camera.position.copy(world.eye);
    world.camera.lookAt(world.aim);
    world.camera.rotateY(-px * 0.06);
    world.camera.rotateX(py * 0.035);
    world.camera.updateMatrixWorld();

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
    scalePetToFrame();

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
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    if (width === viewWidth && height === viewHeight) return;
    viewWidth = width;
    viewHeight = height;
    world.resize(width, height);
    layoutRoute();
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
      // On the 404 page he would stand half hidden behind the message
      world.setHostVisible(target !== "404");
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
      window.removeEventListener("pagehide", onPageHide);
      // Without the scene driving them, every card must stay readable.
      document.documentElement.classList.remove("scene-on");
      window.dispatchEvent(
        new CustomEvent("hq:ending-progress", { detail: { progress: 1, active: true } }),
      );
      world.dispose();
      renderer.dispose();
      delete win.__hqScene;
    },
  };

  // Keep the scene when the browser caches the page, so Back returns to a live one.
  function onPageHide(event: PageTransitionEvent) {
    if (!event.persisted) api.dispose();
  }
  window.addEventListener("pagehide", onPageHide);
  document.documentElement.classList.add("scene-on");
  // That class changes section heights, so the stops have moved
  ys = measure(routeBeats);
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
