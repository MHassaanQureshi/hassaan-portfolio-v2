import { smoothstep } from "@/lib/spring";

export interface Beat {
  beat: string;
  at: number;
  pos: [number, number, number];
  look: [number, number, number];
}

export const BANNER_START_Z = -104;
export const BANNER_SPACING = 18;
export const BANNER_VIEW_DISTANCE = 9;
export const BANNER_WIDTH = 7.8;
export const BANNER_HEIGHT = 3.4;
export const BANNER_TOP = 7.45;

export function projectBannerZ(index: number): number {
  return BANNER_START_Z - BANNER_SPACING * index;
}

const plate = (k: number): Beat => {
  const z = projectBannerZ(k);
  return {
    beat: `plate-${k + 1}`,
    at: 0.5,
    pos: [0, 2.4, z + BANNER_VIEW_DISTANCE],
    look: [0, 4.6, z],
  };
};

// Beats with a street board (scene/boards.ts) are re-aimed at it for the
// current screen shape by the render loop; the values here are only a start.
export const BEATS: Beat[] = [
  { beat: "home", at: 0.5, pos: [0, 2.2, 36], look: [0, 4.6, 0] },
  { beat: "approach", at: 0.18, pos: [0, 2.0, 22], look: [0, 3.6, -6] },
  { beat: "approach", at: 0.62, pos: [0, 1.8, 6], look: [0, 2.6, -20] },
  { beat: "a-hole", at: 0.5, pos: [0, 2.45, 1.3], look: [0, 2.45, -16] },
  { beat: "a-hole", at: 0.5, pos: [0, 2.45, -1.3], look: [0, 2.45, -18] },
  { beat: "hello", at: 0.5, pos: [-0.6, 1.8, -25], look: [-1.6, 1.8, -30] },
  { beat: "about", at: 0.5, pos: [-1.4, 1.75, -46], look: [1.2, 1.7, -52] },
  { beat: "exp-1", at: 0.5, pos: [0.4, 1.7, -60], look: [-2.6, 2.0, -66] },
  { beat: "exp-2", at: 0.5, pos: [-0.4, 1.7, -70], look: [2.6, 2.0, -76] },
  { beat: "exp-3", at: 0.5, pos: [0.4, 1.7, -80], look: [-2.6, 2.0, -86] },
  { beat: "projects", at: 0.3, pos: [0, 1.9, -88], look: [0, 4.4, -104] },
  ...Array.from({ length: 11 }, (_, k) => plate(k)),
  { beat: "skills", at: 0.08, pos: [0, 1.8, -306], look: [0, 3.0, -330] },
  { beat: "skills", at: 0.5, pos: [0, 2.2, -317], look: [0, 2.9, -330] },
  { beat: "skills", at: 0.95, pos: [0, 2.4, -337], look: [0, 2.6, -354] },
  { beat: "edu-1", at: 0.5, pos: [0.4, 1.7, -362], look: [-2.6, 2.0, -368] },
  { beat: "edu-2", at: 0.5, pos: [-0.4, 1.7, -378], look: [2.6, 2.0, -384] },
  { beat: "contact", at: 0.02, pos: [0, 2.0, -386], look: [0, 3.0, -404] },
  { beat: "contact", at: 0.55, pos: [0, 2.1, -412], look: [0, 4.4, -428] },
];

const projectsStart = BEATS.findIndex((b) => b.beat === "projects");
const skillsStart = BEATS.findIndex((b) => b.beat === "skills");
const educationStart = BEATS.findIndex((b) => b.beat === "edu-1");

export function sceneMixAt(travel: number): { night: number; morning: number } {
  const projectNight =
    smoothstep(projectsStart - 0.65, projectsStart + 0.1, travel) *
    (1 - smoothstep(skillsStart - 0.3, skillsStart, travel));
  const skillMorning =
    smoothstep(skillsStart - 0.3, skillsStart, travel) *
    (1 - smoothstep(educationStart - 0.3, educationStart, travel));
  const educationNight = smoothstep(educationStart - 0.3, educationStart, travel);

  return {
    night: Math.max(projectNight, educationNight),
    morning: skillMorning,
  };
}

export function nightMixAt(travel: number): number {
  return sceneMixAt(travel).night;
}

const beatIndex = (name: string) => BEATS.findIndex((b) => b.beat === name);

export function zoneAt(travel: number): string {
  if (travel < 0.5) return "Plaza";
  if (travel < beatIndex("about") - 0.5) return "Arches";
  if (travel < beatIndex("exp-1") - 0.5) return "Hall";
  if (travel < beatIndex("projects") - 0.5) return "Corridor";
  if (travel < beatIndex("skills") - 0.5) return "Gallery";
  if (travel < beatIndex("edu-1") - 0.5) return "Skills hall";
  if (travel < beatIndex("contact") - 0.5) return "Education";
  return "Terrace";
}

export function measure(beats: Beat[] = BEATS): number[] {
  if (typeof window === "undefined") return beats.map((_, i) => i * 500);
  const y0 = window.scrollY;
  let last = -Infinity;
  const counts = new Map<string, number>();

  return beats.map((b) => {
    const idx = counts.get(b.beat) ?? 0;
    counts.set(b.beat, idx + 1);
    const matches = document.querySelectorAll<HTMLElement>(`[data-beat="${b.beat}"]`);
    const el = matches[idx] ?? matches[0] ?? null;

    let y: number;
    if (!el) {
      y = last + 1;
    } else {
      const boxEl = el.parentElement?.classList.contains("pin-spacer") ? el.parentElement : el;
      const r = boxEl.getBoundingClientRect();
      y = r.top + y0 + r.height * b.at;
    }
    last = Math.max(last + 1, y);
    return last;
  });
}

export function locate(probe: number, ys: number[]): number {
  const n = ys.length - 1;
  if (n <= 0) return 0;
  if (probe <= ys[0]) return 0;
  if (probe >= ys[n]) return n;
  let i = 0;
  while (i < n - 1 && probe >= ys[i + 1]) i++;
  return i + (probe - ys[i]) / Math.max(1, ys[i + 1] - ys[i]);
}
