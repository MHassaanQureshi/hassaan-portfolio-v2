import { lerp, lerpAngle, smoothstep } from "@/lib/spring";
import type { PetRig } from "./pet";

export interface GaitState {
  phase: number;
  blinkTimer: number;
  blinkElapsed: number;
  earFlickTimer: number;
}

export function createGaitState(): GaitState {
  return {
    phase: 0,
    blinkTimer: 2.4,
    blinkElapsed: -1,
    earFlickTimer: 3.5,
  };
}

export function gait(
  p: PetRig,
  g: GaitState,
  speed: number,
  t: number,
  dt: number,
  opts?: {
    startleElapsed?: number;
    celebrateElapsed?: number;
    playHopElapsed?: number;
    lookYaw?: number;
    lookPitch?: number;
    isWaiting?: boolean;
    isSitting?: boolean;
  },
) {
  const w = smoothstep(0.08, 0.9, speed);
  const r = smoothstep(2.2, 7.5, speed);
  const L = lerp(0.45, 1.1, r);

  g.phase += ((speed * dt) / L) * Math.PI * 2;
  const A = w * (0.42 + 0.5 * r);

  const legs = [p.legL, p.legR];
  legs.forEach((leg, i) => {
    const ph = g.phase + i * Math.PI;
    leg.thigh.rotation.x = Math.sin(ph) * A;
    leg.shin.rotation.x = 0.2 + Math.max(0, Math.sin(ph + Math.PI / 2)) * A * 0.9;
    leg.foot.rotation.x = -(leg.thigh.rotation.x + leg.shin.rotation.x) * 0.5 + 0.1;
    (i === 0 ? p.armR : p.armL).rotation.x = -Math.sin(ph) * A * 0.6;
  });

  // Base body height + walk bob + sit drop
  let bodyY = 0.34 + Math.abs(Math.cos(g.phase)) * (0.025 + 0.03 * r) * w;
  let scaleX = 1;
  let scaleY = 1;
  let scaleZ = 1;

  if (opts?.isSitting) {
    bodyY -= 0.06;
    p.legL.thigh.rotation.x = -0.75;
    p.legR.thigh.rotation.x = -0.75;
    p.legL.shin.rotation.x = 0.9;
    p.legR.shin.rotation.x = 0.9;
  }

  // Waiting breathing (1 ± 0.015 at 0.35 Hz)
  if (opts?.isWaiting) {
    const breath = 1 + Math.sin(t * 0.35 * Math.PI * 2) * 0.015;
    scaleX *= breath;
    scaleY *= breath;
    scaleZ *= breath;
  }

  // Startle hop + squash + "!" sprite
  const se = opts?.startleElapsed ?? -1;
  if (se >= 0 && se < 0.95) {
    if (se < 0.12) {
      const k = se / 0.12;
      scaleY = lerp(1, 0.76, k);
      scaleX = scaleZ = lerp(1, 1.14, k);
    } else if (se < 0.42) {
      const k = (se - 0.12) / 0.3;
      bodyY += Math.sin(k * Math.PI) * 0.32;
      scaleY = lerp(1.08, 1, k);
    }
    p.exclaim.visible = true;
    const mat = p.exclaim.material;
    mat.opacity = se < 0.7 ? 1 : Math.max(0, 1 - (se - 0.7) / 0.2);
    p.exclaim.position.y = 1.05 + Math.sin(Math.min(1, se / 0.2) * Math.PI) * 0.08;
  } else {
    p.exclaim.visible = false;
  }

  // Play hop in Skills hall (0.22 units)
  const pe = opts?.playHopElapsed ?? -1;
  if (pe >= 0 && pe < 0.36) {
    bodyY += Math.sin((pe / 0.36) * Math.PI) * 0.22;
  }

  // Celebrate: 3 jumps of 0.45 (0.5 s each), spin on hop 3, sparks for 2 s
  const ce = opts?.celebrateElapsed ?? -1;
  if (ce >= 0 && ce < 2.0) {
    if (ce < 1.5) {
      const hopIdx = Math.floor(ce / 0.5);
      const local = (ce % 0.5) / 0.5;
      bodyY += Math.sin(local * Math.PI) * 0.45;
      if (hopIdx === 2) {
        p.body.rotation.y = local * Math.PI * 2;
      } else {
        p.body.rotation.y = 0;
      }
    } else {
      p.body.rotation.y = 0;
    }

    p.earTipMat.color.set("#FFC98A").multiplyScalar(3.6);
    p.sparks.forEach((sp, i) => {
      sp.sprite.visible = true;
      const life = ce / 2.0;
      const a = sp.angle + ce * sp.speed * 2;
      sp.sprite.position.set(
        Math.cos(a) * (sp.radius + life * 0.25),
        sp.baseY + life * 1.2 + Math.sin(ce * 4 + i) * 0.06,
        Math.sin(a) * (sp.radius + life * 0.25),
      );
      sp.sprite.material.opacity = life < 0.2 ? life / 0.2 : Math.max(0, 1 - (life - 0.2) / 0.8);
    });
  } else {
    p.body.rotation.y = 0;
    p.earTipMat.color.set("#FFC98A").multiplyScalar(2.2);
    p.sparks.forEach((sp) => {
      sp.sprite.visible = false;
    });
  }

  p.body.position.y = bodyY;
  p.body.scale.set(scaleX, scaleY, scaleZ);
  p.body.rotation.z = Math.sin(g.phase) * 0.06 * w;
  p.body.rotation.x = 0.1 * r + 0.04 * w;
  p.kurta.rotation.z = Math.sin(g.phase) * 0.055 * w;
  p.kurta.position.y = Math.abs(Math.sin(g.phase)) * 0.012 * w;
  p.waistcoat.rotation.z = -Math.sin(g.phase) * 0.025 * w;

  // Tail wave
  p.tail.forEach((s, i) => {
    s.rotation.y =
      Math.sin(g.phase * 0.5 - 0.7 * i) * 0.12 * (1 + r) +
      0.08 * Math.sin(t * 1.6 - 0.5 * i) * (1 - w);
  });

  // Ears flatten when running + periodic flick when waiting
  let earFlick = 0;
  if (opts?.isWaiting) {
    g.earFlickTimer -= dt;
    if (g.earFlickTimer <= 0) {
      g.earFlickTimer = 3 + Math.random() * 3;
    }
    if (g.earFlickTimer > 2.8) {
      earFlick = 0.05;
    }
  }
  p.earL.rotation.x = -0.15 * r + earFlick;
  p.earR.rotation.x = -0.15 * r;

  // Eyes: blink every 2-5 s, scale 1.18 while startled
  g.blinkTimer -= dt;
  if (g.blinkTimer <= 0 && g.blinkElapsed < 0) {
    g.blinkElapsed = 0;
    g.blinkTimer = 2 + Math.random() * 3;
  }
  let eyeScaleY = 1;
  if (g.blinkElapsed >= 0) {
    g.blinkElapsed += dt;
    if (g.blinkElapsed >= 0.13) {
      g.blinkElapsed = -1;
    } else {
      const k = g.blinkElapsed / 0.13;
      eyeScaleY = k < 0.5 ? lerp(1, 0.08, k * 2) : lerp(0.08, 1, (k - 0.5) * 2);
    }
  }
  const eyeScale = se >= 0 && se < 0.55 ? 1.18 : 1;
  p.eyeL.scale.set(eyeScale, eyeScale * eyeScaleY, eyeScale);
  p.eyeR.scale.set(eyeScale, eyeScale * eyeScaleY, eyeScale);

  // Head look toward camera or stop target
  const targetHeadYaw = opts?.lookYaw ?? 0;
  const targetHeadPitch = opts?.lookPitch ?? 0;
  p.head.rotation.y = lerpAngle(p.head.rotation.y, targetHeadYaw, 1 - Math.exp(-6 * dt));
  p.head.rotation.x = lerp(p.head.rotation.x, targetHeadPitch, 1 - Math.exp(-6 * dt));
}
