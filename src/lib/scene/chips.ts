import * as THREE from "three";
import { site } from "@/config/site";
import { BEATS } from "@/lib/rail";
import { clamp, smoothstep } from "@/lib/spring";

export interface ChipsHandle {
  update: (travel: number, eyeZ: number, dt: number) => boolean;
  dispose: () => void;
}

function makeChipTexture(label: string, isTool: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d")!;

  ctx.clearRect(0, 0, c.width, c.height);
  const r = 60;
  ctx.beginPath();
  ctx.roundRect(6, 6, c.width - 12, c.height - 12, r);
  ctx.fillStyle = isTool ? "rgba(23, 25, 29, 0.9)" : "rgba(246, 245, 241, 0.94)";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = isTool ? "#7AA7FF" : "#2563EB";
  ctx.stroke();

  ctx.fillStyle = isTool ? "#EAE9E4" : "#0B0C0F";
  ctx.font = '600 46px system-ui, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, c.width / 2, c.height / 2 + 2);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSkillChips(scene: THREE.Scene): ChipsHandle {
  const group = new THREE.Group();
  group.position.set(0, 0, -330);
  scene.add(group);

  const chipGeo = new THREE.PlaneGeometry(1.7, 0.425);
  const textures: THREE.Texture[] = [];
  const materials: THREE.MeshBasicMaterial[] = [];
  const chips: THREE.Mesh[] = [];

  const all = [
    ...site.skills.map((s) => ({ label: s, isTool: false })),
    ...site.tools.map((t) => ({ label: t, isTool: true })),
  ];

  const rings = [3.0, 4.5, 6.0];
  all.forEach((item, i) => {
    const ring = rings[i % 3];
    const angle = (i / all.length) * Math.PI * 2;
    const y = 1.2 + ((i * 7) % 10) * 0.38;

    const tex = makeChipTexture(item.label, item.isTool);
    textures.push(tex);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    });
    materials.push(mat);

    const mesh = new THREE.Mesh(chipGeo, mat);
    mesh.position.set(Math.cos(angle) * ring, y, Math.sin(angle) * ring);
    group.add(mesh);
    chips.push(mesh);
  });

  let baseRot = 0;
  let lastHopBucket = -1;
  const skillsStart = BEATS.findIndex((beat) => beat.beat === "skills");

  const update = (travel: number, eyeZ: number, dt: number) => {
    baseRot += (dt / 40) * Math.PI * 2;
    const skillsProgress = clamp((travel - skillsStart) / 2, 0, 1);
    group.rotation.y = baseRot + skillsProgress * Math.PI * 0.5;

    // Labels always face the visitor and fade out before they reach the camera.
    group.visible = Math.abs(eyeZ - group.position.z) < 90;
    if (group.visible) {
      const sin = Math.sin(group.rotation.y);
      const cos = Math.cos(group.rotation.y);
      chips.forEach((chip, i) => {
        const chipZ = group.position.z - chip.position.x * sin + chip.position.z * cos;
        const opacity = smoothstep(3.5, 6.5, eyeZ - chipZ);
        chip.rotation.y = -group.rotation.y;
        chip.visible = opacity > 0.01;
        materials[i].opacity = opacity;
      });
    }

    let chipPassed = false;
    if (travel >= skillsStart - 0.5 && travel <= skillsStart + 1.5) {
      const bucket = Math.floor((group.rotation.y * 180) / Math.PI / 52);
      if (bucket !== lastHopBucket) {
        lastHopBucket = bucket;
        chipPassed = true;
      }
    }
    return chipPassed;
  };

  return {
    update,
    dispose: () => {
      chipGeo.dispose();
      materials.forEach((m) => m.dispose());
      textures.forEach((tx) => tx.dispose());
    },
  };
}
