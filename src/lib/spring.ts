export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

export function smoothDamp(
  x: number,
  target: number,
  v: number,
  smoothTime: number,
  dt: number,
): [number, number] {
  const w = 2 / Math.max(smoothTime, 1e-4);
  const k = w * dt;
  const d = 1 / (1 + k + 0.48 * k * k + 0.235 * k * k * k);
  const c = x - target;
  const t = (v + w * c) * dt;
  return [target + (c + t) * d, (v - w * t) * d];
}
