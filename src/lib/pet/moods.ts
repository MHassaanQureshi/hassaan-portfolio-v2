import { site } from "@/config/site";
import { BEATS, projectBannerZ } from "@/lib/rail";
import { clamp, lerpAngle } from "@/lib/spring";
import type { GaitState } from "./gait";
import type { PetRig } from "./pet";

export type PetMood = "wait" | "lead" | "startle" | "run" | "follow" | "celebrate";

export interface PetState {
  rig: PetRig;
  g: GaitState;
  aHoleX: number;
  mood: PetMood;
  x: number;
  z: number;
  yaw: number;
  vel: number;
  camX: number;
  camV: number;
  lastEyeZ: number;
  still: number;
  calm: number;
  timer: number;
  celebrated: boolean;
  startleElapsed: number;
  celebrateElapsed: number;
  playHopElapsed: number;
  lastPlayBurst: number;
  lookTimer: number;
  lastStopId: string;
}

const STOPS: ReadonlyArray<{ id: string; z: number; anchorX: number; lookX: number; lookZ: number }> = [
  { id: "a-hole", z: 2.8, anchorX: 0, lookX: 0, lookZ: 0 },
  { id: "hello", z: -33, anchorX: 0.3, lookX: -1.6, lookZ: -30 },
  { id: "about", z: -58, anchorX: -0.4, lookX: 3.4, lookZ: -57 },
  { id: "exp-1", z: -65, anchorX: -1.1, lookX: -2.6, lookZ: -66 },
  { id: "exp-2", z: -75, anchorX: 1.1, lookX: 2.6, lookZ: -76 },
  { id: "exp-3", z: -85, anchorX: -1.1, lookX: -2.6, lookZ: -86 },
  ...site.projects.map((_, k) => {
    const z = projectBannerZ(k);
    return {
      id: `plate-${k + 1}`,
      z: z + 1.2,
      anchorX: -2,
      lookX: -2,
      lookZ: z,
    };
  }),
  { id: "edu-1", z: -367.5, anchorX: -1.1, lookX: -2.6, lookZ: -368 },
  { id: "edu-2", z: -383.5, anchorX: 1.1, lookX: 2.6, lookZ: -384 },
  { id: "terrace", z: -420, anchorX: 0, lookX: 0, lookZ: -412 },
];

function findStopAnchor(z: number, aHoleX: number) {
  if (Math.abs(z - 2.8) < 1.5) {
    return { id: "a-hole", z: 2.8, anchorX: aHoleX, lookX: aHoleX, lookZ: 0 };
  }
  for (const s of STOPS) {
    if (s.id === "a-hole") continue;
    if (Math.abs(z - s.z) < 1.5) return s;
  }
  return null;
}

function anchorX(z: number, aHoleX: number): number {
  if (z > -2) return aHoleX;
  if (z > -12) return aHoleX + (aHoleX < 0 ? 1.2 : -1.2);
  const stop = findStopAnchor(z, aHoleX);
  if (stop) return stop.anchorX;
  return 0.5 * Math.sin(z * 0.21);
}

function startMood(pet: PetState, mood: PetMood) {
  if (pet.mood === mood) return;
  pet.mood = mood;
  pet.timer = 0;
  if (mood === "startle") {
    pet.startleElapsed = 0;
  }
  if (mood === "celebrate") {
    pet.celebrateElapsed = 0;
    pet.celebrated = true;
  }
}

export function createPetState(rig: PetRig, g: GaitState, aHoleX: number): PetState {
  return {
    rig,
    g,
    aHoleX,
    mood: "wait",
    x: aHoleX,
    z: 6,
    yaw: 0,
    vel: 0,
    camX: 0,
    camV: 0,
    lastEyeZ: 36,
    still: 2,
    calm: 0,
    timer: 0,
    celebrated: false,
    startleElapsed: -1,
    celebrateElapsed: -1,
    playHopElapsed: -1,
    lastPlayBurst: 0,
    lookTimer: 0,
    lastStopId: "",
  };
}

export function updatePet(
  pet: PetState,
  eyeX: number,
  eyeZ: number,
  travel: number,
  chipPassed: boolean,
  dt: number,
) {
  pet.camX = eyeX;
  const rawV = (eyeZ - pet.lastEyeZ) / Math.max(dt, 1e-4);
  pet.camV += (rawV - pet.camV) * (1 - Math.exp(-10 * dt));
  pet.lastEyeZ = eyeZ;

  const v = pet.camV;
  const gap = eyeZ - pet.z;
  const routeTargetZ = clamp(Math.min(6, eyeZ - 8), -430, 6);

  // Off-screen catch-up (menu jump / reload mid-page)
  if (gap > 60 || gap < -8) {
    pet.z = routeTargetZ;
    pet.vel = 0;
  }

  // Celebrate on the terrace (last beat)
  const lastBeat = BEATS.length - 1;
  if (travel >= lastBeat - 0.4 && Math.abs(v) < 0.35) {
    pet.calm += dt;
  } else {
    pet.calm = 0;
  }
  if (pet.mood !== "celebrate" && pet.calm > 0.5 && !pet.celebrated) {
    startMood(pet, "celebrate");
  }
  if (travel < lastBeat - 1) {
    pet.celebrated = false;
  }

  // Startle if scrolling fast toward pet
  if (pet.mood !== "startle" && v < -9 && gap < 10 && travel > 0.2) {
    startMood(pet, "startle");
  }

  let want = 0;
  let limit = 6.5;
  let k = 6;

  switch (pet.mood) {
    case "startle":
      want = 0;
      if (pet.timer > 0.45) startMood(pet, "run");
      break;
    case "run":
      limit = Math.max(9, Math.abs(v) * 1.3 + 5);
      k = 9;
      want = clamp((eyeZ - 9 - pet.z) * 3.4, -limit, limit);
      if (Math.abs(v) < 0.8 && gap > 8.5) startMood(pet, "lead");
      break;
    case "lead":
      want = clamp((eyeZ - 6 - pet.z) * 2.4, -limit, limit);
      if (v > 0.35) startMood(pet, "follow");
      break;
    case "follow":
      limit = Math.max(4.5, Math.abs(v) * 1.15 + 2);
      want = clamp((eyeZ - 4.5 - pet.z) * 3, -limit, limit);
      if (v < -0.35) startMood(pet, "lead");
      break;
    case "celebrate":
      want = clamp((-420 - pet.z) * 4, -8, 8);
      if (pet.celebrateElapsed >= 2.0) startMood(pet, "wait");
      break;
    default:
      if (v < -0.35) startMood(pet, "lead");
      else if (v > 0.35) startMood(pet, "follow");
      break;
  }

  if (Math.abs(v) < 0.35 && pet.mood !== "celebrate" && pet.mood !== "startle") {
    pet.still += dt;
    if (pet.still > 1.2) startMood(pet, "wait");
  } else {
    pet.still = 0;
  }

  pet.vel += (want - pet.vel) * (1 - Math.exp(-k * dt));
  const previousZ = pet.z;
  const trackRate = Math.abs(v) > 0.35 ? 7 : 4;
  pet.z += (routeTargetZ - pet.z) * (1 - Math.exp(-trackRate * dt));
  if (eyeZ - pet.z < 8) pet.z = eyeZ - 8;
  pet.vel = (pet.z - previousZ) / Math.max(dt, 1e-4);

  // Keep the landing pose aligned with the first A opening.
  if (travel < 0.05 && Math.abs(v) < 0.2) {
    pet.z += (6 - pet.z) * (1 - Math.exp(-4 * dt));
  }

  pet.x += (anchorX(pet.z, pet.aHoleX) - pet.x) * (1 - Math.exp(-3.5 * dt));

  const moving = Math.abs(pet.vel) > 0.35;
  const face = moving
    ? pet.vel > 0
      ? 0
      : Math.PI
    : Math.atan2(pet.camX - pet.x, eyeZ - pet.z);
  pet.yaw = lerpAngle(pet.yaw, face, 1 - Math.exp(-(moving ? 11 : 4.5) * dt));

  pet.timer += dt;

  if (pet.startleElapsed >= 0) {
    pet.startleElapsed += dt;
    if (pet.startleElapsed > 1.0) pet.startleElapsed = -1;
  }
  if (pet.celebrateElapsed >= 0) {
    pet.celebrateElapsed += dt;
    if (pet.celebrateElapsed > 2.1) pet.celebrateElapsed = -1;
  }

  // Play hop in Skills hall
  const skillsStart = BEATS.findIndex((b) => b.beat === "skills");
  if (chipPassed && travel >= skillsStart - 0.5 && travel <= skillsStart + 1.5 && pet.playHopElapsed < 0) {
    pet.playHopElapsed = 0;
  }
  if (pet.playHopElapsed >= 0) {
    pet.playHopElapsed += dt;
    if (pet.playHopElapsed > 0.36) pet.playHopElapsed = -1;
  }

  // Look mood at stop anchors (0.8 s head turn toward plate/host)
  const stop = findStopAnchor(pet.z, pet.aHoleX);
  let lookYaw = 0;
  let lookPitch = 0;
  if (stop && stop.id !== "terrace") {
    if (pet.lastStopId !== stop.id) {
      pet.lastStopId = stop.id;
      pet.lookTimer = 0.8;
    }
    if (pet.lookTimer > 0) {
      pet.lookTimer -= dt;
      const worldAngle = Math.atan2(stop.lookX - pet.x, stop.lookZ - pet.z);
      let rel = ((worldAngle - pet.yaw + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (rel < -Math.PI) rel += Math.PI * 2;
      lookYaw = clamp(rel, -0.9, 0.9);
      lookPitch = stop.id === "hello" ? 0.25 : 0.12;
    }
  } else {
    pet.lastStopId = "";
    if (pet.mood === "wait") {
      lookPitch = 0.08;
    }
  }

  pet.rig.root.position.set(pet.x, 0, pet.z);
  pet.rig.root.rotation.y = pet.yaw;

  return {
    lookYaw,
    lookPitch,
    isWaiting: pet.mood === "wait",
    isSitting: pet.mood === "wait" && pet.still > 1.8 && (travel < 0.1 || Boolean(stop)),
  };
}
