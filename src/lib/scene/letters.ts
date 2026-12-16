import gsap from "gsap";
import * as THREE from "three";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";

export interface LettersHandle {
  group: THREE.Group;
  aHole: THREE.Vector3;
  wordWidth: number;
  reveal: (immediate?: boolean) => void;
  dispose: () => void;
}

function makeAmberGlow(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Unable to create first-A glow texture.");
  const glow = context.createRadialGradient(32, 32, 1, 32, 32, 32);
  glow.addColorStop(0, "rgba(255, 201, 111, 0.9)");
  glow.addColorStop(0.3, "rgba(255, 160, 84, 0.38)");
  glow.addColorStop(1, "rgba(255, 143, 69, 0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export async function createLetters(scene: THREE.Scene, castShadow: boolean): Promise<LettersHandle> {
  const group = new THREE.Group();
  scene.add(group);

  const res = await fetch("/fonts/sora-800-glyphs.json");
  const json = await res.json();
  const font = new FontLoader().parse(json);

  const mat = new THREE.MeshStandardMaterial({
    color: 0xf3d3b8,
    emissive: new THREE.Color(0x733d30),
    emissiveIntensity: 0.16,
    roughness: 0.52,
    metalness: 0.04,
  });

  const rimMat = new THREE.MeshBasicMaterial({
    color: 0xc5533f,
    transparent: true,
    opacity: 0.34,
    side: THREE.BackSide,
    toneMapped: false,
  });
  const floorOutlineMat = new THREE.MeshBasicMaterial({
    color: 0x7a808d,
    transparent: true,
    opacity: 0.35,
    wireframe: true,
  });

  const geometries: THREE.BufferGeometry[] = [];
  const letterMeshes: Array<{ mesh: THREE.Mesh; rim: THREE.Mesh; order: number }> = [];
  const letterGeometries = Array.from("HASSAAN").map((character) => {
    const geometry = new TextGeometry(character, {
      font,
      size: 7,
      depth: 1.6,
      curveSegments: 8,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    geometry.computeBoundingBox();
    return geometry;
  });
  const letterWidths = letterGeometries.map((geometry) => {
    const bounds = geometry.boundingBox!;
    return bounds.max.x - bounds.min.x;
  });
  const wordSpacing = 0.42;
  const wordWidth = letterWidths.reduce((total, width) => total + width, 0) + wordSpacing * 6;
  const firstAHolePoints = font
    .generateShapes("A", 7)
    .flatMap((shape) => shape.holes)
    .flatMap((hole) => hole.getPoints(16));
  const holeBounds = firstAHolePoints.reduce(
    (bounds, point) => ({
      minX: Math.min(bounds.minX, point.x),
      maxX: Math.max(bounds.maxX, point.x),
      minY: Math.min(bounds.minY, point.y),
      maxY: Math.max(bounds.maxY, point.y),
    }),
    {
      minX: Infinity,
      maxX: -Infinity,
      minY: Infinity,
      maxY: -Infinity,
    },
  );
  let cursorX = -wordWidth / 2;
  let aHole = new THREE.Vector3();

  letterGeometries.forEach((geometry, index) => {
    const bounds = geometry.boundingBox!;
    const width = letterWidths[index];
    const height = bounds.max.y - bounds.min.y;
    geometry.translate(-bounds.min.x, -bounds.min.y, -0.8);
    geometries.push(geometry);

    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(cursorX, -2.6, 0);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    group.add(mesh);

    const rim = new THREE.Mesh(geometry, rimMat);
    rim.position.set(cursorX, -2.6, -0.04);
    rim.scale.set(1.014, 1.014, 1.025);
    group.add(rim);

    letterMeshes.push({ mesh, rim, order: index });
    if (index === 4) {
      const hasCounter = firstAHolePoints.length > 0;
      const holeX = hasCounter ? (holeBounds.minX + holeBounds.maxX) / 2 - bounds.min.x : width / 2;
      const holeY = hasCounter ? (holeBounds.minY + holeBounds.maxY) / 2 - bounds.min.y : height * 0.32;
      aHole = new THREE.Vector3(cursorX + holeX, holeY, 0);
    }
    cursorX += width + wordSpacing;
  });

  const glowTexture = makeAmberGlow();
  const aGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture,
      color: 0xffc857,
      transparent: true,
      opacity: 0.66,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const firstA = letterMeshes[4]?.mesh;
  if (!firstA) throw new Error("The first A was not created.");
  aGlow.position.set(aHole.x - firstA.position.x, aHole.y, -1.08);
  aGlow.scale.set(1.5, 1.5, 1);
  firstA.add(aGlow);

  // Floor words: ABOUT, PROJECTS, CONTACT
  const addFloorWord = (text: string, z: number) => {
    const geo = new TextGeometry(text, {
      font,
      size: 2.2,
      depth: 0.02,
      curveSegments: 4,
      bevelEnabled: false,
    });
    geo.computeBoundingBox();
    const bb = geo.boundingBox!;
    const w = bb.max.x - bb.min.x;
    geo.translate(-w / 2, 0, 0);
    geometries.push(geo);

    const mesh = new THREE.Mesh(geo, floorOutlineMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(0, 0.015, z);
    group.add(mesh);
  };

  addFloorWord("ABOUT", -48);
  addFloorWord("PROJECTS", -96);
  addFloorWord("CONTACT", -410);

  const reveal = (immediate = false) => {
    if (immediate) {
      letterMeshes.forEach(({ mesh, rim }) => {
        mesh.position.y = 0;
        rim.position.y = 0;
      });
      return;
    }

    letterMeshes.forEach(({ mesh, rim, order }) => {
      gsap.to(mesh.position, {
        y: 0,
        duration: 0.9,
        delay: 0.2 + order * 0.08,
        ease: "power3.out",
      });
      gsap.to(rim.position, {
        y: 0,
        duration: 0.9,
        delay: 0.2 + order * 0.08,
        ease: "power3.out",
      });
    });
  };

  return {
    group,
    aHole,
    wordWidth,
    reveal,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      mat.dispose();
      rimMat.dispose();
      floorOutlineMat.dispose();
      (aGlow.material as THREE.SpriteMaterial).dispose();
      glowTexture.dispose();
    },
  };
}
