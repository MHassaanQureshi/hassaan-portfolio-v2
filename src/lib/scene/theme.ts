import gsap from "gsap";
import * as THREE from "three";

export interface ThemeTargets {
  skyUniforms: {
    uTop: { value: THREE.Color };
    uHorizon: { value: THREE.Color };
    uBottom: { value: THREE.Color };
  };
  fog: THREE.FogExp2;
  floorMat: THREE.MeshStandardMaterial;
  roadMat: THREE.MeshStandardMaterial;
  pavementMat: THREE.MeshStandardMaterial;
  gridMat: THREE.LineBasicMaterial;
  ambient: THREE.HemisphereLight;
  sun: THREE.DirectionalLight;
  specksMat: THREE.PointsMaterial;
  starsMat: THREE.PointsMaterial;
}

const NIGHT = {
  skyTop: new THREE.Color("#071A24"),
  skyHorizon: new THREE.Color("#0E2C38"),
  skyBottom: new THREE.Color("#143A47"),
  fog: new THREE.Color("#0E2C38"),
  floor: new THREE.Color("#143A47"),
  road: new THREE.Color("#1E2730"),
  pavement: new THREE.Color("#143A47"),
  grid: new THREE.Color("#FFC857"),
  ambSky: new THREE.Color("#2E4A5A"),
  ambGround: new THREE.Color("#0E2C38"),
  ambInt: 0.8,
  sunColor: new THREE.Color("#E8956F"),
  sunInt: 0.75,
  specks: new THREE.Color("#FFC857"),
};

const SUNSET = {
  skyTop: new THREE.Color("#4FB3AE"),
  skyHorizon: new THREE.Color("#E2574A"),
  skyBottom: new THREE.Color("#F6B58A"),
  fog: new THREE.Color("#E9A678"),
  floor: new THREE.Color("#3A4450"),
  road: new THREE.Color("#3A4450"),
  pavement: new THREE.Color("#E9A678"),
  grid: new THREE.Color("#F2B632"),
  ambSky: new THREE.Color("#8FD2C8"),
  ambGround: new THREE.Color("#C98A6A"),
  ambInt: 1.4,
  sunColor: new THREE.Color("#FFB27A"),
  sunInt: 1.65,
  specks: new THREE.Color("#323741"),
};

const MORNING = {
  skyTop: new THREE.Color("#85C6E8"),
  skyHorizon: new THREE.Color("#F5C99B"),
  skyBottom: new THREE.Color("#EAF3E8"),
  fog: new THREE.Color("#C8D9D5"),
  floor: new THREE.Color("#66777A"),
  road: new THREE.Color("#5F7077"),
  pavement: new THREE.Color("#D8C1A1"),
  grid: new THREE.Color("#B98B55"),
  ambSky: new THREE.Color("#B8D7E4"),
  ambGround: new THREE.Color("#D8BD9B"),
  ambInt: 1.6,
  sunColor: new THREE.Color("#FFE0A6"),
  sunInt: 1.8,
  specks: new THREE.Color("#667985"),
};

function blendColor(
  target: THREE.Color,
  sunset: THREE.Color,
  night: THREE.Color,
  morning: THREE.Color,
  nightMix: number,
  morningMix: number,
) {
  const sunsetMix = 1 - nightMix - morningMix;
  target.setRGB(
    sunset.r * sunsetMix + night.r * nightMix + morning.r * morningMix,
    sunset.g * sunsetMix + night.g * nightMix + morning.g * morningMix,
    sunset.b * sunsetMix + night.b * nightMix + morning.b * morningMix,
  );
}

function tweenColor(target: THREE.Color, to: THREE.Color, immediate: boolean) {
  if (immediate) {
    target.copy(to);
    return;
  }
  gsap.to(target, {
    r: to.r,
    g: to.g,
    b: to.b,
    duration: 0.9,
    ease: "power2.inOut",
    overwrite: "auto",
  });
}

export function createThemeController(targets: ThemeTargets) {
  let current: "day" | "night" | "" = "";

  const setNightMix = (nightValue: number, morningValue = 0) => {
    let nightMix = THREE.MathUtils.clamp(nightValue, 0, 1);
    let morningMix = THREE.MathUtils.clamp(morningValue, 0, 1);
    const total = nightMix + morningMix;
    if (total > 1) {
      nightMix /= total;
      morningMix /= total;
    }

    const color = (
      target: THREE.Color,
      sunset: THREE.Color,
      night: THREE.Color,
      morning: THREE.Color,
    ) => blendColor(target, sunset, night, morning, nightMix, morningMix);

    color(targets.skyUniforms.uTop.value, SUNSET.skyTop, NIGHT.skyTop, MORNING.skyTop);
    color(targets.skyUniforms.uHorizon.value, SUNSET.skyHorizon, NIGHT.skyHorizon, MORNING.skyHorizon);
    color(targets.skyUniforms.uBottom.value, SUNSET.skyBottom, NIGHT.skyBottom, MORNING.skyBottom);
    color(targets.fog.color, SUNSET.fog, NIGHT.fog, MORNING.fog);
    color(targets.floorMat.color, SUNSET.floor, NIGHT.floor, MORNING.floor);
    color(targets.roadMat.color, SUNSET.road, NIGHT.road, MORNING.road);
    color(targets.pavementMat.color, SUNSET.pavement, NIGHT.pavement, MORNING.pavement);
    color(targets.gridMat.color, SUNSET.grid, NIGHT.grid, MORNING.grid);
    color(targets.ambient.color, SUNSET.ambSky, NIGHT.ambSky, MORNING.ambSky);
    color(targets.ambient.groundColor, SUNSET.ambGround, NIGHT.ambGround, MORNING.ambGround);
    color(targets.sun.color, SUNSET.sunColor, NIGHT.sunColor, MORNING.sunColor);
    color(targets.specksMat.color, SUNSET.specks, NIGHT.specks, MORNING.specks);
    targets.ambient.intensity =
      SUNSET.ambInt * (1 - nightMix - morningMix) +
      NIGHT.ambInt * nightMix +
      MORNING.ambInt * morningMix;
    targets.sun.intensity =
      SUNSET.sunInt * (1 - nightMix - morningMix) +
      NIGHT.sunInt * nightMix +
      MORNING.sunInt * morningMix;
    targets.starsMat.opacity = nightMix * 0.78;

    const next = nightMix >= 0.5 ? "night" : "day";
    if (current !== next) {
      current = next;
      document.documentElement.setAttribute("data-theme", next);
    }
  };

  const apply = (next: "day" | "night", immediate = false) => {
    if (current === next) return;
    current = next;
    document.documentElement.setAttribute("data-theme", next);

    const p = next === "day" ? SUNSET : NIGHT;
    tweenColor(targets.skyUniforms.uTop.value, p.skyTop, immediate);
    tweenColor(targets.skyUniforms.uHorizon.value, p.skyHorizon, immediate);
    tweenColor(targets.skyUniforms.uBottom.value, p.skyBottom, immediate);
    tweenColor(targets.fog.color, p.fog, immediate);
    tweenColor(targets.floorMat.color, p.floor, immediate);
    tweenColor(targets.roadMat.color, p.road, immediate);
    tweenColor(targets.pavementMat.color, p.pavement, immediate);
    tweenColor(targets.gridMat.color, p.grid, immediate);
    tweenColor(targets.ambient.color, p.ambSky, immediate);
    tweenColor(targets.ambient.groundColor, p.ambGround, immediate);
    tweenColor(targets.sun.color, p.sunColor, immediate);
    tweenColor(targets.specksMat.color, p.specks, immediate);

    if (immediate) {
      targets.ambient.intensity = p.ambInt;
      targets.sun.intensity = p.sunInt;
      targets.starsMat.opacity = next === "night" ? 0.78 : 0.0;
    } else {
      gsap.to(targets.ambient, { intensity: p.ambInt, duration: 0.9, ease: "power2.inOut", overwrite: "auto" });
      gsap.to(targets.sun, { intensity: p.sunInt, duration: 0.9, ease: "power2.inOut", overwrite: "auto" });
      gsap.to(targets.starsMat, {
        opacity: next === "night" ? 0.78 : 0.0,
        duration: 0.9,
        ease: "power2.inOut",
        overwrite: "auto",
      });
    }
  };

  return {
    apply,
    setNightMix,
    get current() {
      return current || "night";
    },
  };
}
