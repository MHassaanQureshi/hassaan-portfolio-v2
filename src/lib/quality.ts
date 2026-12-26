export type TierName = "high" | "balanced" | "mobile" | "lite" | "poster";

export interface QualityTier {
  name: TierName;
  dpr: number;
  msaa: number;
  shadows: number;
  reflections: boolean;
  specks: number;
  bloom: boolean;
}

const TIER_MAP: Record<TierName, QualityTier> = {
  high: {
    name: "high",
    dpr: 1.75,
    msaa: 4,
    shadows: 2048,
    reflections: true,
    specks: 600,
    bloom: true,
  },
  balanced: {
    name: "balanced",
    dpr: 1.25,
    msaa: 2,
    shadows: 1024,
    reflections: false,
    specks: 300,
    bloom: true,
  },
  mobile: {
    name: "mobile",
    dpr: 1.75,
    msaa: 2,
    shadows: 1024,
    reflections: false,
    specks: 200,
    bloom: false,
  },
  lite: {
    name: "lite",
    dpr: 1.25,
    msaa: 0,
    shadows: 0,
    reflections: false,
    specks: 100,
    bloom: false,
  },
  poster: {
    name: "poster",
    dpr: 1,
    msaa: 0,
    shadows: 0,
    reflections: false,
    specks: 0,
    bloom: false,
  },
};

export function getTierPreset(name: TierName): QualityTier {
  const base = { ...TIER_MAP[name] };
  if (typeof window !== "undefined") {
    const pixels = Math.max(1, window.innerWidth * window.innerHeight);
    if (name === "mobile") {
      base.dpr = Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(3.0e6 / pixels));
    } else if (name === "lite") {
      base.dpr = Math.min(window.devicePixelRatio || 1, 1.25, Math.sqrt(1.6e6 / pixels));
    } else {
      base.dpr = Math.min(window.devicePixelRatio || 1, base.dpr);
    }
    base.dpr = Math.max(0.75, base.dpr);
  }
  return base;
}

function detectSoftwareRenderer(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "");
    return /swiftshader|llvmpipe|software|basic render/i.test(renderer);
  } catch {
    return true;
  }
}

export function hasWebGL2(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return !!canvas.getContext("webgl2");
  } catch {
    return false;
  }
}

export function pickQualityTier(): QualityTier {
  if (typeof window === "undefined") return TIER_MAP.poster;

  const params = new URLSearchParams(location.search);
  const override = params.get("tier") as TierName | null;
  if (override && override in TIER_MAP) {
    return getTierPreset(override);
  }

  const reduced =
    matchMedia("(prefers-reduced-motion: reduce)").matches &&
    params.get("motion") !== "on";
  const conn = (navigator as unknown as {
    connection?: { saveData?: boolean; effectiveType?: string };
  }).connection;
  const slowNet = Boolean(
    conn?.saveData || /(^|-)2g|3g/.test(conn?.effectiveType || ""),
  );

  if (!hasWebGL2()) {
    return getTierPreset("poster");
  }
  if (reduced || slowNet) return getTierPreset("lite");

  const touch = matchMedia("(pointer: coarse)").matches || Math.min(innerWidth, innerHeight) < 700;
  const software = detectSoftwareRenderer();
  if (software) return getTierPreset("lite");

  const threads = navigator.hardwareConcurrency || 4;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory || 4;

  if (touch) {
    return getTierPreset(mem <= 3 ? "lite" : "mobile");
  }
  if (threads >= 8 && mem >= 8) {
    return getTierPreset("high");
  }
  if (threads >= 4 || mem >= 4) {
    return getTierPreset("balanced");
  }
  return getTierPreset("lite");
}
