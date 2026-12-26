import * as THREE from "three";
import { copy } from "@/config/site";
import { motionAllowed } from "@/lib/motion";

export interface HelloCloudHandle {
  mesh: THREE.Mesh;
  /** Size and top edge in the figure's own units, for framing the shot. */
  width: number;
  top: number;
  update: (open: boolean, dt: number) => void;
  dispose: () => void;
}

const WIDTH = 2.1;
const HEIGHT = 1.05;
const BOTTOM = 1.86;

function paintCloud() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to create hello cloud canvas context");

  // Puffs of the cloud, then two bubbles leading down to the figure
  const puffs: Array<[number, number, number]> = [
    [190, 215, 125], [330, 140, 115], [500, 118, 108], [670, 135, 115], [830, 212, 128],
    [700, 290, 108], [520, 300, 112], [335, 292, 108],
    [500, 440, 27], [512, 488, 15],
  ];
  const fill = (grow: number, color: string) => {
    ctx.fillStyle = color;
    for (const [x, y, r] of puffs) {
      ctx.beginPath();
      ctx.arc(x, y, r + grow, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  fill(7, "#1E2A33");
  fill(0, "#FFFFFF");
  ctx.fillRect(200, 130, 630, 160);

  ctx.fillStyle = "#1E2A33";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let size = 104;
  do {
    ctx.font = `700 ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    size -= 2;
  } while (ctx.measureText(copy.hello).width > 770);
  ctx.fillText(copy.hello, 510, 212);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Speech cloud that pops up over the Hassaan figure's head. */
export function createHelloCloud(): HelloCloudHandle {
  const texture = paintCloud();
  const geometry = new THREE.PlaneGeometry(WIDTH, HEIGHT);
  // Grows out of its lowest bubble
  geometry.translate(0, HEIGHT / 2, 0);
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    // Just under the bloom threshold, so the lettering stays crisp
    color: 0xeeeeee,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(0, BOTTOM, 0.1);
  mesh.visible = false;

  const animate = motionAllowed();
  let scale = 0;
  let speed = 0;

  return {
    mesh,
    width: WIDTH,
    top: BOTTOM + HEIGHT,
    update: (open, dt) => {
      const target = open ? 1 : 0;
      if (animate) {
        // Springy pop on the way in, quick and plain on the way out
        const step = Math.min(dt, 1 / 30);
        speed += ((target - scale) * 170 - speed * (open ? 15 : 26)) * step;
        scale = Math.max(0, scale + speed * step);
      } else {
        scale = target;
      }
      mesh.visible = scale > 0.02;
      mesh.scale.setScalar(Math.max(0.001, scale));
    },
    dispose: () => {
      geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}
