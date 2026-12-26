import * as THREE from "three";
import { makePostTexture } from "./truckArt";

export interface PetLampHandle {
  /** 0 = off, 1 = fully lit. */
  setGlow: (glow: number) => void;
  dispose: () => void;
}

const LAMP_HEIGHT = 5.1;
const POST_X = -2.7;

function paintTexture(
  width: number,
  height: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to create pet lamp canvas context");
  paint(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Soft round glow, for the bulb and the pool of light on the ground. */
const makeGlowTexture = () =>
  paintTexture(256, 256, (ctx) => {
    const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.35, "rgba(255,255,255,0.5)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);
  });

/** Beam seen from the front: narrow at the lamp, wide and fading at the ground. */
const makeBeamTexture = () =>
  paintTexture(256, 256, (ctx) => {
    for (let y = 0; y < 256; y++) {
      const t = y / 255;
      const half = 14 + t * 112;
      const alpha = 0.75 * (1 - t) + 0.12;
      const fade = t > 0.86 ? (1 - t) / 0.14 : 1;
      const gradient = ctx.createLinearGradient(128 - half, 0, 128 + half, 0);
      gradient.addColorStop(0, "rgba(255,255,255,0)");
      gradient.addColorStop(0.5, `rgba(255,255,255,${alpha * fade})`);
      gradient.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(128 - half, y, half * 2, 1);
    }
  });

/** Truck-art street lamp that shines on the pet's spot at the end of the road. */
export function createPetLamp(scene: THREE.Scene, x: number, z: number): PetLampHandle {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  scene.add(group);

  const disposables: Array<{ dispose: () => void }> = [];
  const keep = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };
  const add = (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    position: [number, number, number],
  ) => {
    const mesh = new THREE.Mesh(keep(geometry), material);
    mesh.position.set(...position);
    group.add(mesh);
    return mesh;
  };

  const postMat = keep(new THREE.MeshStandardMaterial({ map: keep(makePostTexture()), roughness: 0.5 }));
  const goldMat = keep(new THREE.MeshStandardMaterial({ color: 0xffc72c, roughness: 0.45 }));
  const shadeMat = keep(
    new THREE.MeshStandardMaterial({ color: 0xd0202e, roughness: 0.5, side: THREE.DoubleSide }),
  );
  const bulbMat = keep(new THREE.MeshBasicMaterial({ color: 0xffe9b8, toneMapped: false }));

  const postTop = LAMP_HEIGHT + 0.5;
  add(new THREE.CylinderGeometry(0.09, 0.13, postTop, 10), postMat, [POST_X, postTop / 2, -0.9]);
  const arm = new THREE.CatmullRomCurve3([
    new THREE.Vector3(POST_X, postTop, -0.9),
    new THREE.Vector3(POST_X * 0.72, postTop + 0.75, -0.68),
    new THREE.Vector3(POST_X * 0.25, postTop + 0.8, -0.25),
    new THREE.Vector3(0, LAMP_HEIGHT + 0.6, 0),
  ]);
  add(new THREE.TubeGeometry(arm, 24, 0.06, 8), goldMat, [0, 0, 0]);
  add(new THREE.CylinderGeometry(0.14, 0.72, 0.5, 20, 1, true), shadeMat, [0, LAMP_HEIGHT + 0.32, 0]);
  const rim = add(new THREE.TorusGeometry(0.72, 0.05, 8, 28), goldMat, [0, LAMP_HEIGHT + 0.07, 0]);
  rim.rotation.x = Math.PI / 2;
  add(new THREE.SphereGeometry(0.26, 16, 12), bulbMat, [0, LAMP_HEIGHT + 0.05, 0]);

  const glowTexture = keep(makeGlowTexture());
  const lightMaterial = (map: THREE.Texture, color: number) =>
    keep(
      new THREE.MeshBasicMaterial({
        map,
        color,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    );
  const beamMat = lightMaterial(keep(makeBeamTexture()), 0xffd48a);
  // Behind the pet, so its face stays clear
  add(new THREE.PlaneGeometry(6.4, LAMP_HEIGHT), beamMat, [0, LAMP_HEIGHT / 2, -0.8]);
  const poolMat = lightMaterial(glowTexture, 0xffc46b);
  add(new THREE.PlaneGeometry(11, 11), poolMat, [0, 0.03, 0]).rotation.x = -Math.PI / 2;
  const haloMat = lightMaterial(glowTexture, 0xffd48a);
  add(new THREE.PlaneGeometry(3, 3), haloMat, [0, LAMP_HEIGHT + 0.05, 0.3]);

  // Counted with the accent lights: weaker devices keep the painted glow only.
  const spot = new THREE.SpotLight(0xffdfa8, 0, 18, 0.8, 0.8, 2);
  spot.position.set(0, LAMP_HEIGHT + 0.4, 1.6);
  spot.target.position.set(0, 0.8, 0);
  group.add(spot, spot.target);

  return {
    setGlow: (glow) => {
      spot.intensity = 26 * glow;
      beamMat.opacity = 0.5 * glow;
      poolMat.opacity = 0.5 * glow;
      haloMat.opacity = 0.7 * glow;
      bulbMat.color.setRGB(0.3 + 0.7 * glow, 0.26 + 0.6 * glow, 0.2 + 0.4 * glow);
    },
    dispose: () => disposables.forEach((item) => item.dispose()),
  };
}
