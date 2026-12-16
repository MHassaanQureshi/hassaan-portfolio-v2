import * as THREE from "three";
import { site } from "@/config/site";
import {
  BANNER_VIEW_DISTANCE,
  BANNER_WIDTH,
  BANNER_HEIGHT,
  BANNER_TOP,
  BEATS,
  nightMixAt,
  projectBannerZ,
} from "@/lib/rail";
import { clamp, smoothstep } from "@/lib/spring";

export interface PlatesHandle {
  raycastTargets: THREE.Mesh[];
  update: (travel: number, eyeZ: number, dt: number) => void;
  dispose: () => void;
}

function makeTextPlateTexture(
  title: string,
  subtitle?: string,
  education = false,
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Unable to create project banner canvas context");

  ctx.fillStyle = education ? "#FFF3E8" : "#17191D";
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = education ? "#1F8A4C" : "rgba(234, 233, 228, 0.22)";
  ctx.lineWidth = education ? 3 : 4;
  ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
  if (education) {
    const borderColors = ["#F2B632", "#D8402F", "#1F6FB2", "#1F8A4C"];
    const drawDiamond = (x: number, y: number, size: number, color: string) => {
      ctx.beginPath();
      ctx.moveTo(x, y - size);
      ctx.lineTo(x + size, y);
      ctx.lineTo(x, y + size);
      ctx.lineTo(x - size, y);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };
    for (let x = 25; x < c.width - 20; x += 32) {
      const color = borderColors[Math.floor(x / 32) % borderColors.length];
      drawDiamond(x, 16, 4, color);
      drawDiamond(x, c.height - 16, 4, color);
    }
    for (let y = 40; y < c.height - 24; y += 36) {
      const color = borderColors[Math.floor(y / 36) % borderColors.length];
      drawDiamond(16, y, 4, color);
      drawDiamond(c.width - 16, y, 4, color);
    }
  }

  ctx.fillStyle = education ? "#1E2A33" : "#EAE9E4";
  ctx.font = `${education ? "700" : "600"} 40px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(title, c.width / 2, subtitle ? 136 : 160, c.width - 56);

  if (subtitle) {
    ctx.fillStyle = education ? "#34424A" : "#A8ADB7";
    ctx.font = `${education ? "600" : "400"} 22px ui-monospace, monospace`;
    ctx.fillText(subtitle, c.width / 2, 198, c.width - 56);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function paintProjectBanner(
  canvas: HTMLCanvasElement,
  project: (typeof site.projects)[number],
  preview?: CanvasImageSource,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to draw project banner canvas");

  const width = canvas.width;
  const height = canvas.height;
  const colors = ["#D8402F", "#1F8A4C", "#1F6FB2", "#E2574A", "#0B6B57", "#F2B632"];
  const accent = colors[site.projects.findIndex((item) => item.slug === project.slug) % colors.length];
  ctx.fillStyle = "#F2B632";
  ctx.fillRect(0, 0, width, height);

  const drawDiamond = (x: number, y: number, size: number, color: string) => {
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x, y + size);
    ctx.lineTo(x - size, y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };

  for (let x = 10; x < width; x += 38) {
    drawDiamond(x, 10, 6, x % 3 === 0 ? "#1F8A4C" : "#D8402F");
    drawDiamond(x, height - 10, 6, x % 2 === 0 ? "#1F6FB2" : "#D8402F");
  }
  for (let y = 36; y < height - 24; y += 42) {
    drawDiamond(10, y, 6, "#1F8A4C");
    drawDiamond(width - 10, y, 6, "#D8402F");
  }

  const imageArea = { x: 40, y: 18, width: width - 80, height: height - 36 };
  ctx.fillStyle = "#fffaf2";
  ctx.fillRect(imageArea.x - 3, imageArea.y - 3, imageArea.width + 6, imageArea.height + 6);
  if (preview) {
    const image = preview as HTMLImageElement;
    const sourceWidth = image.naturalWidth || image.width;
    const sourceHeight = image.naturalHeight || image.height;
    const scale = Math.max(imageArea.width / sourceWidth, imageArea.height / sourceHeight);
    const cropWidth = imageArea.width / scale;
    const cropHeight = imageArea.height / scale;
    ctx.drawImage(
      preview,
      (sourceWidth - cropWidth) / 2,
      (sourceHeight - cropHeight) / 2,
      cropWidth,
      cropHeight,
      imageArea.x,
      imageArea.y,
      imageArea.width,
      imageArea.height,
    );
  } else {
    ctx.fillStyle = accent;
    ctx.fillRect(imageArea.x, imageArea.y, imageArea.width, imageArea.height);
    ctx.fillStyle = "#fff4e8";
    ctx.fillRect(imageArea.x + 20, imageArea.y + 18, imageArea.width - 40, imageArea.height - 36);
    ctx.fillStyle = "#1e2a33";
    ctx.fillRect(imageArea.x + 20, imageArea.y + 18, imageArea.width - 40, 36);
    for (let index = 0; index < 3; index++) {
      ctx.beginPath();
      ctx.arc(imageArea.x + 38 + index * 18, imageArea.y + 36, 4, 0, Math.PI * 2);
      ctx.fillStyle = ["#D8402F", "#F2B632", "#1F8A4C"][index];
      ctx.fill();
    }
    ctx.fillStyle = "#1e2a33";
    ctx.font = "700 30px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(project.title, imageArea.x + 54, imageArea.y + 102, imageArea.width - 108);
    ctx.fillStyle = "#6b5a55";
    ctx.font = "400 18px system-ui, sans-serif";
    const description = project.description || "Project preview is not available.";
    ctx.fillText(description, imageArea.x + 54, imageArea.y + 142, imageArea.width - 108);
    ctx.fillStyle = accent;
    ctx.fillRect(imageArea.x + 54, imageArea.y + 174, 148, 34);
    ctx.fillStyle = "#fff";
    ctx.font = "600 14px system-ui, sans-serif";
    ctx.fillText("PROJECT PREVIEW", imageArea.x + 68, imageArea.y + 191, 126);
  }

  ctx.strokeStyle = "#D8402F";
  ctx.lineWidth = 3;
  ctx.strokeRect(imageArea.x - 4, imageArea.y - 4, imageArea.width + 8, imageArea.height + 8);
}

export function createPlates(scene: THREE.Scene): PlatesHandle {
  const group = new THREE.Group();
  scene.add(group);
  const bannerRoad = new THREE.Group();
  bannerRoad.visible = false;
  group.add(bannerRoad);

  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];
  const bannerFadeMaterials: Array<THREE.MeshStandardMaterial | THREE.MeshBasicMaterial> = [];
  const raycastTargets: THREE.Mesh[] = [];
  const banners: Array<{
    z: number;
    sway: THREE.Group;
    face: THREE.Mesh;
    phase: number;
    faceMat: THREE.MeshBasicMaterial;
    wasNear: boolean;
    swingStartedAt: number;
  }> = [];
  const firstBannerBeat = BEATS.findIndex((beat) => beat.beat === "plate-1");
  let bannerOpacity = 0;
  let disposed = false;

  const plateGeo = new THREE.PlaneGeometry(3.2, 2.0);
  const frameGeo = new THREE.BoxGeometry(3.32, 2.12, 0.08);
  const edgeLineGeo = new THREE.BoxGeometry(0.05, 2.12, 0.09);
  const standGeo = new THREE.CylinderGeometry(0.05, 0.08, 1.1, 8);
  const standMat = new THREE.MeshStandardMaterial({ color: 0x2a2e38, roughness: 0.5 });

  const standInst = new THREE.InstancedMesh(standGeo, standMat, 5);
  const dummy = new THREE.Object3D();
  let standIdx = 0;

  const addStand = (x: number, z: number) => {
    dummy.position.set(x, 0.55, z);
    dummy.updateMatrix();
    standInst.setMatrixAt(standIdx++, dummy.matrix);
  };

  const textPlates: Array<{
    group: THREE.Group;
    edgeL: THREE.Mesh;
    edgeR: THREE.Mesh;
    z: number;
    side: -1 | 1;
    edgeProgress: number;
  }> = [];

  const infoDefs: Array<{
    x: number;
    z: number;
    title: string;
    sub?: string;
    side: -1 | 1;
    education?: boolean;
  }> = [
    { x: -2.6, z: -66, title: "Hudasoft Inc.", sub: "Associate QA Engineer", side: -1 },
    { x: 2.6, z: -76, title: "Systems Limited", side: 1 },
    { x: -2.6, z: -86, title: "GIAIC", side: -1 },
    {
      x: -2.6,
      z: -368,
      title: "BSCS",
      sub: "Feb 2022 – Feb 2026",
      side: -1,
      education: true,
    },
    {
      x: 2.6,
      z: -384,
      title: "GIAIC",
      sub: "Dec 2023 – Aug 2025",
      side: 1,
      education: true,
    },
  ];
  const educationLights: THREE.PointLight[] = [];

  for (const def of infoDefs) {
    const pg = new THREE.Group();
    pg.position.set(def.x, 2.1, def.z);
    pg.rotation.y = -def.side * 0.28;
    group.add(pg);

    const tex = makeTextPlateTexture(def.title, def.sub, def.education);
    textures.push(tex);
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: def.education ? 0.72 : 0.35,
      metalness: def.education ? 0 : 0.1,
    });
    const backMat = new THREE.MeshStandardMaterial({
      color: def.education ? 0xf3e6d0 : 0x17191d,
      roughness: 0.72,
    });
    const edgeMat = new THREE.MeshStandardMaterial({
      color: 0xffc98a,
      emissive: new THREE.Color(0xffc98a),
      emissiveIntensity: 0.9,
    });
    materials.push(faceMat, backMat, edgeMat);

    const back = new THREE.Mesh(frameGeo, backMat);
    back.position.z = -0.045;
    pg.add(back);

    const face = new THREE.Mesh(plateGeo, faceMat);
    face.position.z = 0.005;
    pg.add(face);

    const edgeL = new THREE.Mesh(edgeLineGeo, edgeMat);
    edgeL.position.set(-1.66, 0, 0);
    edgeL.scale.y = 0.001;
    pg.add(edgeL);

    const edgeR = new THREE.Mesh(edgeLineGeo, edgeMat);
    edgeR.position.set(1.66, 0, 0);
    edgeR.scale.y = 0.001;
    pg.add(edgeR);

    if (def.education) {
      const light = new THREE.PointLight(0xffc857, 0.35, 6, 2);
      light.position.set(0, 0.38, 0.8);
      pg.add(light);
      educationLights.push(light);
    }

    addStand(def.x, def.z);
    textPlates.push({ group: pg, edgeL, edgeR, z: def.z, side: def.side, edgeProgress: 0 });
  }

  const bannerPostGeo = new THREE.CylinderGeometry(0.055, 0.085, 8.2, 8);
  const bannerPostMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.72,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  bannerFadeMaterials.push(bannerPostMat);
  const bannerPosts = new THREE.InstancedMesh(
    bannerPostGeo,
    bannerPostMat,
    site.projects.length * 2,
  );
  const bannerPostColors = [0xd8402f, 0x1f8a4c, 0xf2b632];
  let bannerPostIndex = 0;
  site.projects.forEach((project, index) => {
    const z = projectBannerZ(index);
    for (const side of [-1, 1]) {
      dummy.position.set(side * 9.35, 4.1, z);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      bannerPosts.setMatrixAt(bannerPostIndex, dummy.matrix);
      bannerPosts.setColorAt(
        bannerPostIndex,
        new THREE.Color(bannerPostColors[(index + (side > 0 ? 1 : 0)) % bannerPostColors.length]),
      );
      bannerPostIndex++;
    }
  });
  bannerPosts.instanceMatrix.needsUpdate = true;
  if (bannerPosts.instanceColor) bannerPosts.instanceColor.needsUpdate = true;
  bannerRoad.add(bannerPosts);

  const bannerFaceGeo = new THREE.PlaneGeometry(BANNER_WIDTH, BANNER_HEIGHT, 16, 8);
  const facePositions = bannerFaceGeo.getAttribute("position") as THREE.BufferAttribute;
  for (let vertex = 0; vertex < facePositions.count; vertex++) {
    const x = facePositions.getX(vertex);
    const y = facePositions.getY(vertex);
    const lower = (BANNER_HEIGHT / 2 - y) / BANNER_HEIGHT;
    const horizontal = x / (BANNER_WIDTH / 2);
    facePositions.setZ(vertex, 0.12 * lower + 0.08 * (1 - horizontal * horizontal));
  }
  facePositions.needsUpdate = true;
  bannerFaceGeo.computeVertexNormals();

  const bannerRopeMat = new THREE.MeshStandardMaterial({
    color: 0x6a4934,
    roughness: 0.86,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  bannerFadeMaterials.push(bannerRopeMat);
  const bannerWeightGeo = new THREE.CylinderGeometry(0.035, 0.035, BANNER_WIDTH, 8);
  const bannerWeightMat = new THREE.MeshStandardMaterial({
    color: 0xd8402f,
    roughness: 0.62,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  bannerFadeMaterials.push(bannerWeightMat);
  const imageLoader = new THREE.ImageLoader();
  imageLoader.setCrossOrigin("anonymous");

  site.projects.forEach((project, index) => {
    const z = projectBannerZ(index);
    const ropeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-9.35, BANNER_TOP, z),
      new THREE.Vector3(-4.6, BANNER_TOP - 0.22, z),
      new THREE.Vector3(0, BANNER_TOP - 0.32, z),
      new THREE.Vector3(4.6, BANNER_TOP - 0.22, z),
      new THREE.Vector3(9.35, BANNER_TOP, z),
    ]);
    bannerRoad.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(ropeCurve, 36, 0.035, 6, false),
        bannerRopeMat,
      ),
    );

    const sway = new THREE.Group();
    sway.position.set(0, BANNER_TOP, z);
    bannerRoad.add(sway);

    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 448;
    paintProjectBanner(canvas, project);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    textures.push(texture);

    const faceMat = new THREE.MeshBasicMaterial({
      map: texture,
      toneMapped: false,
      fog: false,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    materials.push(faceMat);
    bannerFadeMaterials.push(faceMat);

    const face = new THREE.Mesh(bannerFaceGeo, faceMat);
    face.position.set(0, -BANNER_HEIGHT / 2, 0.035);
    face.layers.set(1);
    face.userData = { slug: project.slug, title: project.title };
    face.castShadow = false;
    face.receiveShadow = false;
    sway.add(face);

    const weight = new THREE.Mesh(bannerWeightGeo, bannerWeightMat);
    weight.rotation.z = Math.PI / 2;
    weight.position.set(0, -BANNER_HEIGHT, 0.06);
    sway.add(weight);

    raycastTargets.push(face);
    banners.push({
      z,
      sway,
      face,
      phase: index * 0.73,
      faceMat,
      wasNear: false,
      swingStartedAt: -1,
    });

    const imageSrc = project.image ?? project.plateImage;
    if (imageSrc) {
      imageLoader.load(
        imageSrc,
        (image) => {
          if (disposed) return;
          paintProjectBanner(canvas, project, image);
          texture.needsUpdate = true;
        },
        undefined,
        (error) => {
          console.error(`[hq] Unable to load project banner image: ${imageSrc}`, error);
          if (!disposed) {
            paintProjectBanner(canvas, project);
            texture.needsUpdate = true;
          }
        },
      );
    }
  });

  const timelineGeo = new THREE.PlaneGeometry(0.08, 16);
  const timelineMat = new THREE.MeshBasicMaterial({
    color: 0x7aa7ff,
    transparent: true,
    opacity: 0.65,
  });
  const timelineLine = new THREE.Mesh(timelineGeo, timelineMat);
  timelineLine.rotation.x = -Math.PI / 2;
  timelineLine.position.set(0, 0.02, -376);
  timelineLine.scale.y = 0.001;
  group.add(timelineLine);

  const dotGeo = new THREE.CircleGeometry(0.18, 16);
  const dot1 = new THREE.Mesh(dotGeo, timelineMat);
  dot1.rotation.x = -Math.PI / 2;
  dot1.position.set(0, 0.025, -368);
  const dot2 = new THREE.Mesh(dotGeo, timelineMat);
  dot2.rotation.x = -Math.PI / 2;
  dot2.position.set(0, 0.025, -384);
  group.add(dot1, dot2);

  standInst.instanceMatrix.needsUpdate = true;
  group.add(standInst);

  const update = (travel: number, eyeZ: number, dt: number) => {
    const educationLightIntensity = 0.35 + nightMixAt(travel) * 0.75;
    educationLights.forEach((light) => {
      light.intensity = educationLightIntensity;
    });

    const reveal = smoothstep(firstBannerBeat - 1, firstBannerBeat - 0.2, travel);
    bannerRoad.visible = reveal > 0;
    if (Math.abs(reveal - bannerOpacity) > 0.005) {
      bannerFadeMaterials.forEach((material) => {
        material.opacity = reveal;
        material.depthWrite = reveal >= 0.98;
      });
      bannerOpacity = reveal;
    }

    for (const tp of textPlates) {
      const dist = Math.abs(eyeZ - tp.z);
      const passed = eyeZ < tp.z + 10;
      const targetEdge = passed ? 1 : 0;
      tp.edgeProgress += (targetEdge - tp.edgeProgress) * (1 - Math.exp(-4.5 * dt));
      const sy = Math.max(0.001, tp.edgeProgress);
      tp.edgeL.scale.y = sy;
      tp.edgeR.scale.y = sy;

      const tilt = smoothstep(14, 4, dist) * (6 * (Math.PI / 180));
      tp.group.rotation.y = -tp.side * (0.28 + tilt);
    }

    const time = performance.now() / 1000;
    for (const banner of banners) {
      banner.face.visible = reveal > 0.01;
      const distance = Math.abs(eyeZ - (banner.z + BANNER_VIEW_DISTANCE));
      const near = smoothstep(22, 2, distance);
      if (near > 0.8 && !banner.wasNear) banner.swingStartedAt = time;
      banner.wasNear = near > 0.35;

      const swingElapsed = time - banner.swingStartedAt;
      const activeSwing =
        swingElapsed >= 0 && swingElapsed < 0.9
          ? Math.sin((swingElapsed / 0.9) * Math.PI) * (1 - swingElapsed / 0.9) * 0.18
          : 0;
      banner.sway.rotation.z = Math.sin(time * 0.72 + banner.phase) * 0.012 + activeSwing;
      banner.sway.rotation.x = Math.sin(time * 0.48 + banner.phase) * 0.022;
      banner.faceMat.color.setRGB(1 + near * 0.08, 1 + near * 0.05, 1);
    }

    const eduProgress = clamp((-366 - eyeZ) / 18, 0.001, 1);
    timelineLine.scale.y = eduProgress;
  };

  return {
    raycastTargets,
    update,
    dispose: () => {
      disposed = true;
      plateGeo.dispose();
      frameGeo.dispose();
      edgeLineGeo.dispose();
      standGeo.dispose();
      standMat.dispose();
      bannerFaceGeo.dispose();
      bannerPostGeo.dispose();
      bannerPostMat.dispose();
      bannerRopeMat.dispose();
      bannerWeightGeo.dispose();
      bannerWeightMat.dispose();
      timelineGeo.dispose();
      timelineMat.dispose();
      dotGeo.dispose();
      materials.forEach((material) => material.dispose());
      textures.forEach((texture) => texture.dispose());
    },
  };
}
