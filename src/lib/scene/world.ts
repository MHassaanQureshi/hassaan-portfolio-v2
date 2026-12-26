import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { createGaitState } from "@/lib/pet/gait";
import { createPetState, type PetState } from "@/lib/pet/moods";
import { createPetRig } from "@/lib/pet/pet";
import type { QualityTier } from "@/lib/quality";
import { createArchesAndLamps } from "./arches";
import { createBoards, type BoardFrame, type BoardsHandle } from "./boards";
import { createPetLamp } from "./petLamp";
import { createSkillChips } from "./chips";
import { createCity } from "./city";
import { disposeObjectTree } from "./dispose";
import { createLetters } from "./letters";
import { createPlates } from "./plates";
import { createStreetLife } from "./streetLife";
import { createHostAndTerrace } from "./terrace";
import { createThemeController } from "./theme";
import { BEATS, sceneMixAt } from "@/lib/rail";
import { motionAllowed } from "@/lib/motion";

function makeBlockCloud(color: number, opacity: number): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(-5, 0);
  shape.lineTo(-5, 0.65);
  shape.lineTo(-3.5, 0.65);
  shape.lineTo(-3.5, 1.45);
  shape.lineTo(-1.8, 1.45);
  shape.lineTo(-1.8, 2.1);
  shape.lineTo(0.5, 2.1);
  shape.lineTo(0.5, 1.45);
  shape.lineTo(2.6, 1.45);
  shape.lineTo(2.6, 0.75);
  shape.lineTo(5, 0.75);
  shape.lineTo(5, 0);
  shape.closePath();

  return new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      toneMapped: false,
    }),
  );
}

function makeSunHaloTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to create sunset halo canvas context");

  const glow = ctx.createRadialGradient(64, 64, 3, 64, 64, 64);
  glow.addColorStop(0, "rgba(255, 200, 87, 0.9)");
  glow.addColorStop(0.28, "rgba(255, 178, 122, 0.34)");
  glow.addColorStop(1, "rgba(255, 178, 122, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeMoonHaloTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to create moon halo canvas context");

  const glow = ctx.createRadialGradient(64, 64, 3, 64, 64, 64);
  glow.addColorStop(0, "rgba(214, 235, 255, 0.62)");
  glow.addColorStop(0.3, "rgba(139, 190, 225, 0.25)");
  glow.addColorStop(1, "rgba(139, 190, 225, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeFireworkTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to create firework particle canvas context");

  const glow = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  glow.addColorStop(0, "rgba(255,255,255,1)");
  glow.addColorStop(0.25, "rgba(255,255,255,0.9)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export interface WorldHandle {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  eye: THREE.Vector3;
  aim: THREE.Vector3;
  aHole: THREE.Vector3;
  heroWordWidth: number;
  pet: PetState;
  petModelHeight: number;
  boards: BoardsHandle;
  hostFrame: BoardFrame | null;
  setHostVisible: (visible: boolean) => void;
  raycastTargets: THREE.Mesh[];
  setTheme: (next: "day" | "night", immediate?: boolean) => void;
  setNightMix: (nightMix: number, morningMix?: number) => void;
  revealLanding: (immediate?: boolean) => void;
  pulseTerraceLamps: () => void;
  setBloom: (on: boolean) => void;
  setShadows: (on: boolean) => void;
  setAccentLights: (on: boolean) => void;
  update: (
    travel: number,
    eyeZ: number,
    dt: number,
    endingProgress?: number,
    endingReversing?: boolean,
  ) => boolean;
  render: () => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

export async function buildWorld(
  renderer: THREE.WebGLRenderer,
  tier: QualityTier,
  report: (p: number) => void,
): Promise<WorldHandle> {
  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(0xe9a678, 0.0016);
  scene.fog = fog;

  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 500);
  const eye = new THREE.Vector3(0, 2.2, 36);
  const aim = new THREE.Vector3(0, 4.6, 0);

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = tier.shadows > 0;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  // 1. Sky dome, floor, grid, lights, specks (0.15)
  const skyUniforms = {
    uTop: { value: new THREE.Color("#4FB3AE") },
    uHorizon: { value: new THREE.Color("#E2574A") },
    uBottom: { value: new THREE.Color("#F6B58A") },
  };
  const skyGeo = new THREE.SphereGeometry(240, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uHorizon;
      uniform vec3 uBottom;
      varying vec3 vPos;
      void main() {
        float h = clamp((vPos.y + 10.0) / 140.0, 0.0, 1.0);
        vec3 lowerSky = mix(uBottom, uHorizon, smoothstep(0.0, 0.28, h));
        vec3 sky = mix(lowerSky, uTop, smoothstep(0.24, 0.78, h));
        gl_FragColor = vec4(sky, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  const clouds = new THREE.Group();
  const cloudSpecs = [
    { x: -66, y: 25, z: -16, scale: 1.9, color: 0xe8956f, opacity: 0.36 },
    { x: -36, y: 32, z: -4, scale: 1.35, color: 0xf6b58a, opacity: 0.44 },
    { x: -8, y: 28, z: -20, scale: 1.6, color: 0xe2574a, opacity: 0.25 },
    { x: 24, y: 34, z: -8, scale: 1.8, color: 0xf6b58a, opacity: 0.4 },
    { x: 58, y: 24, z: -18, scale: 1.7, color: 0xe8956f, opacity: 0.34 },
  ];
  for (const spec of cloudSpecs) {
    const cloud = makeBlockCloud(spec.color, spec.opacity);
    cloud.position.set(spec.x, spec.y, spec.z);
    cloud.scale.set(spec.scale, spec.scale, 1);
    clouds.add(cloud);
  }
  scene.add(clouds);

  const floorGeo = new THREE.PlaneGeometry(180, 550);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x3a4450,
    roughness: tier.reflections ? 0.32 : 0.72,
    metalness: tier.reflections ? 0.25 : 0.08,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -195);
  floor.receiveShadow = true;
  scene.add(floor);

  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x3a4450,
    roughness: 0.88,
    metalness: 0,
  });
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(17, 550),
    roadMat,
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.012, -195);
  road.receiveShadow = true;
  scene.add(road);

  const pavementMaterial = new THREE.MeshStandardMaterial({ color: 0xe9a678, roughness: 0.9 });
  for (const side of [-1, 1]) {
    const pavement = new THREE.Mesh(new THREE.PlaneGeometry(5, 550), pavementMaterial);
    pavement.rotation.x = -Math.PI / 2;
    pavement.position.set(side * 11, 0.01, -195);
    pavement.receiveShadow = true;
    scene.add(pavement);
  }

  // Painted curb blocks, replacing the old technical grid.
  const curbColors = [0x1f8a4c, 0xf7f5ef, 0xd8402f];
  const curbGeo = new THREE.BoxGeometry(1.4, 0.18, 3.2);
  const curbCount = 72;
  const curbs = new THREE.InstancedMesh(
    curbGeo,
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }),
    curbCount * 2,
  );
  const curbMatrix = new THREE.Matrix4();
  const curbColor = new THREE.Color();
  for (let i = 0; i < curbCount; i++) {
    [-1, 1].forEach((side, sideIndex) => {
      const index = i * 2 + sideIndex;
      curbs.setMatrixAt(index, curbMatrix.makeTranslation(side * 11.5, 0.09, 48 - i * 7.2));
      curbs.setColorAt(index, curbColor.setHex(curbColors[i % curbColors.length]));
    });
  }
  curbs.receiveShadow = true;
  scene.add(curbs);

  // A dashed warm road centre line.
  const roadLineGeo = new THREE.BufferGeometry();
  const roadLineVerts: number[] = [];
  for (let z = 48; z > -480; z -= 12) {
    roadLineVerts.push(0, 0.018, z, 0, 0.018, z - 5);
  }
  roadLineGeo.setAttribute("position", new THREE.Float32BufferAttribute(roadLineVerts, 3));
  const gridMat = new THREE.LineBasicMaterial({
    color: 0xffc857,
  });
  const roadLines = new THREE.LineSegments(roadLineGeo, gridMat);
  scene.add(roadLines);

  const ambient = new THREE.HemisphereLight(0xf6b58a, 0x684d43, 0.92);
  scene.add(ambient);

  const sun = new THREE.DirectionalLight(0xffb27a, 1.3);
  sun.position.set(-20, 18, 8);
  sun.castShadow = tier.shadows > 0;
  if (tier.shadows > 0) {
    sun.shadow.mapSize.set(tier.shadows, tier.shadows);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 80;
    const d = 16;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
  }
  scene.add(sun);
  scene.add(sun.target);

  // Specks particle cloud
  const speckCount = Math.max(0, tier.specks);
  const speckPos = new Float32Array(speckCount * 3);
  for (let i = 0; i < speckCount; i++) {
    speckPos[i * 3] = (Math.random() - 0.5) * 28;
    speckPos[i * 3 + 1] = 0.4 + Math.random() * 7;
    speckPos[i * 3 + 2] = 40 - Math.random() * 320;
  }
  const specksGeo = new THREE.BufferGeometry();
  specksGeo.setAttribute("position", new THREE.BufferAttribute(speckPos, 3));
  const specksMat = new THREE.PointsMaterial({
    color: 0xffc98a,
    size: 0.075,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const specks = new THREE.Points(specksGeo, specksMat);
  scene.add(specks);

  // Terrace 600 stars
  const starCount = 600;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    const r = 135;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r * 0.7 + 4;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r - 240;
  }
  const starsGeo = new THREE.BufferGeometry();
  starsGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const starsMat = new THREE.PointsMaterial({
    color: 0xeae9e4,
    size: 0.35,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const stars = new THREE.Points(starsGeo, starsMat);
  scene.add(stars);

  const city = createCity(scene, tier);
  const streetLife = createStreetLife(scene);
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(5.5, 20, 12),
    new THREE.MeshBasicMaterial({
      color: 0xffc857,
      toneMapped: false,
      transparent: true,
      opacity: 1,
      depthWrite: false,
    }),
  );
  const sunDiscMat = sunDisc.material as THREE.MeshBasicMaterial;
  sunDisc.position.set(-42, 8, -460);
  scene.add(sunDisc);

  const sunHaloMat = new THREE.SpriteMaterial({
    map: makeSunHaloTexture(),
    color: 0xffc857,
    transparent: true,
    opacity: 1,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const sunHalo = new THREE.Sprite(sunHaloMat);
  sunHalo.position.copy(sunDisc.position);
  sunHalo.scale.set(34, 34, 1);
  scene.add(sunHalo);

  const moonMaterial = new THREE.MeshBasicMaterial({
    color: 0xe7f2ff,
    toneMapped: false,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.8, 24, 16), moonMaterial);
  moon.position.set(-7.6, 10, -438);
  scene.add(moon);
  const moonHaloMaterial = new THREE.SpriteMaterial({
    map: makeMoonHaloTexture(),
    color: 0xb9ddf7,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const moonHalo = new THREE.Sprite(moonHaloMaterial);
  moonHalo.position.copy(moon.position);
  moonHalo.scale.set(25, 25, 1);
  scene.add(moonHalo);

  report(0.15);

  // 2. Letters (0.25 -> total 0.40)
  const letters = await createLetters(scene, tier.shadows > 0);
  report(0.4);

  // 3. Arches, Plates, Chips, Host & Terrace (0.20 -> total 0.60)
  const arches = createArchesAndLamps(scene);
  const plates = createPlates(scene);
  const boards = createBoards(scene, tier.shadows > 0);
  const petLamp = createPetLamp(scene, 0, -420);
  const chips = createSkillChips(scene);
  const terrace = createHostAndTerrace(scene, tier.shadows > 0);
  report(0.6);

  // 4. Pet (0.30 -> total 0.90 + 0.10 renderer = 1.0)
  const petRig = createPetRig(tier.shadows > 0);
  const petBounds = new THREE.Box3().setFromObject(petRig.root);
  const petModelHeight = Math.max(0.8, petBounds.getSize(new THREE.Vector3()).y);
  petRig.root.position.set(0, 0, 6);
  scene.add(petRig.root);
  const pet = createPetState(petRig, createGaitState(), letters.aHole.x);
  report(0.9);

  const portalMaterial = new THREE.MeshBasicMaterial({
    color: 0xffc857,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const outerPortalMaterial = new THREE.MeshBasicMaterial({
    color: 0x85c6e8,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const portal = new THREE.Group();
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.075, 8, 64), portalMaterial);
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.045, 8, 64), outerPortalMaterial);
  innerRing.rotation.x = -Math.PI / 2;
  outerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.045;
  outerRing.position.y = 0.04;
  portal.add(innerRing, outerRing);
  portal.position.set(0, 0, -420);
  scene.add(portal);

  const moteCount = 20;
  const motePositions = new Float32Array(moteCount * 3);
  const moteGeometry = new THREE.BufferGeometry();
  moteGeometry.setAttribute("position", new THREE.BufferAttribute(motePositions, 3));
  const moteMaterial = new THREE.PointsMaterial({
    color: 0xffc857,
    size: 0.11,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const motes = new THREE.Points(moteGeometry, moteMaterial);
  motes.position.set(0, 0, -420);
  motes.visible = false;
  scene.add(motes);
  const closingMotionEnabled = motionAllowed();
  const fireworkSites = [
    { x: -8, mobileX: -5.8, y: 11, z: -446, delay: 0, color: new THREE.Color("#F2B632") },
    { x: 6.5, mobileX: 5.8, y: 12.5, z: -448, delay: 0.85, color: new THREE.Color("#D8402F") },
    { x: 9, mobileX: 7, y: 7.5, z: -444, delay: 1.7, color: new THREE.Color("#1F8A8A") },
    { x: -10, mobileX: -7, y: 7.5, z: -448, delay: 2.55, color: new THREE.Color("#F7F5EF") },
  ];
  const particlesPerFirework = 24;
  const fireworkPositions = new Float32Array(fireworkSites.length * particlesPerFirework * 3);
  const fireworkColors = new Float32Array(fireworkPositions.length);
  const fireworkDirections = new Float32Array(fireworkPositions.length);
  const fireworkSpeeds = new Float32Array(fireworkSites.length * particlesPerFirework);
  for (let siteIndex = 0; siteIndex < fireworkSites.length; siteIndex++) {
    for (let particleIndex = 0; particleIndex < particlesPerFirework; particleIndex++) {
      const particle = siteIndex * particlesPerFirework + particleIndex;
      const angle = (particleIndex / particlesPerFirework) * Math.PI * 2;
      const zDirection = Math.sin(particleIndex * 12.9898 + siteIndex * 3.17) * 0.18;
      fireworkDirections[particle * 3] = Math.cos(angle);
      fireworkDirections[particle * 3 + 1] = Math.sin(angle);
      fireworkDirections[particle * 3 + 2] = zDirection;
      fireworkSpeeds[particle] = 1.4 + ((particleIndex * 7 + siteIndex * 3) % 9) * 0.16;
    }
  }
  const fireworkGeometry = new THREE.BufferGeometry();
  fireworkGeometry.setAttribute("position", new THREE.BufferAttribute(fireworkPositions, 3));
  fireworkGeometry.setAttribute("color", new THREE.BufferAttribute(fireworkColors, 3));
  const fireworkMaterial = new THREE.PointsMaterial({
    map: makeFireworkTexture(),
    size: 0.34,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const fireworks = new THREE.Points(fireworkGeometry, fireworkMaterial);
  fireworks.visible = false;
  scene.add(fireworks);
  const fireworkLastCycles = fireworkSites.map(() => -1);
  let fireworksStartedAt: number | null = null;
  const fireworkRepeat = 4.4;
  const fireworkLife = 1.35;

  // Point and spot lights are paid for on every lit pixel, so weaker devices go without
  // them; the emissive lamps, signs and halos still read as lit.
  const accentLights: THREE.Light[] = [];
  scene.traverse((object) => {
    if (object instanceof THREE.PointLight || object instanceof THREE.SpotLight) {
      accentLights.push(object);
    }
  });
  const setAccentLights = (on: boolean) => {
    accentLights.forEach((light) => {
      light.visible = on;
    });
  };
  setAccentLights(tier.name === "high" || tier.name === "balanced");

  const helloBeat = BEATS.findIndex((beat) => beat.beat === "hello");
  const moonlight = {
    ambient: new THREE.Color(0x9cc3e6),
    ground: new THREE.Color(0x4f6678),
    key: new THREE.Color(0xffe3c2),
    road: new THREE.Color(0x46525e),
    skyTop: new THREE.Color(0x12405c),
    skyHorizon: new THREE.Color(0x3a7391),
  };

  // Theme controller
  const themeCtrl = createThemeController({
    skyUniforms,
    fog,
    floorMat,
    roadMat,
    pavementMat: pavementMaterial,
    gridMat,
    ambient,
    sun,
    specksMat,
    starsMat,
  });
  themeCtrl.apply("day", true);

  // Postprocessing bloom (high & balanced)
  let bloomOn = tier.bloom;
  let composer: EffectComposer | null = null;
  let bloomPass: UnrealBloomPass | null = null;

  const initComposer = () => {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.38,
      0.55,
      0.88,
    );
    composer.addPass(bloomPass);
  };
  if (bloomOn) initComposer();

  return {
    scene,
    camera,
    eye,
    aim,
    aHole: letters.aHole,
    heroWordWidth: letters.wordWidth,
    pet,
    petModelHeight,
    boards,
    hostFrame: terrace.hostFrame,
    setHostVisible: terrace.setHostVisible,
    raycastTargets: plates.raycastTargets,
    setTheme: themeCtrl.apply,
    setNightMix: themeCtrl.setNightMix,
    revealLanding: (immediate) => {
      letters.reveal(immediate);
    },
    pulseTerraceLamps: () => terrace.pulseLamps(),
    setBloom: (on: boolean) => {
      bloomOn = on;
      if (on && !composer) initComposer();
    },
    setShadows: (on: boolean) => {
      renderer.shadowMap.enabled = on;
      sun.castShadow = on;
    },
    setAccentLights,
    update: (
      travel: number,
      eyeZ: number,
      dt: number,
      endingProgress = 0,
      endingReversing = false,
    ) => {
      skyDome.position.z = eyeZ - 40;
      clouds.position.set(eye.x, 0, eyeZ - 140);
      sun.position.set(-20, 18, eyeZ + 8);
      sun.target.position.set(0, 0, eyeZ - 12);
      sun.target.updateMatrixWorld();

      const time = performance.now() / 1000;
      const { night } = sceneMixAt(travel);
      specks.position.y = Math.sin(performance.now() * 0.0004) * 0.25;
      city.update(time, night);
      streetLife.update(travel, eyeZ, time, dt, night);
      // The cloud closes before the camera walks past
      const greeting = travel > helloBeat - 0.4 && travel < helloBeat + 0.2;
      terrace.updateHost(greeting, time, dt);
      arches.update(eyeZ, dt, night);
      plates.update(travel, eyeZ, dt);
      sunDiscMat.opacity = 1 - night;
      sunHaloMat.opacity = 1 - night;
      clouds.children.forEach((cloud, index) => {
        if (cloud instanceof THREE.Mesh && cloud.material instanceof THREE.MeshBasicMaterial) {
          cloud.material.opacity = cloudSpecs[index].opacity * (1 - night);
        }
      });

      const progress = THREE.MathUtils.clamp(endingProgress, 0, 1);
      // Moonlight lifts the last stop; setNightMix resets these every frame.
      const endingGlow = THREE.MathUtils.smoothstep(progress, 0.02, 0.4);
      if (endingGlow > 0) {
        ambient.color.lerp(moonlight.ambient, endingGlow);
        ambient.groundColor.lerp(moonlight.ground, endingGlow);
        ambient.intensity += 1.5 * endingGlow;
        sun.color.lerp(moonlight.key, endingGlow);
        sun.intensity += 1.1 * endingGlow;
        // From higher up, so buildings cast no shadow across the stage
        sun.position.set(-20 + 15 * endingGlow, 18 + 10 * endingGlow, eyeZ + 8);
        roadMat.color.lerp(moonlight.road, endingGlow);
        skyUniforms.uTop.value.lerp(moonlight.skyTop, endingGlow);
        skyUniforms.uHorizon.value.lerp(moonlight.skyHorizon, endingGlow);
      }
      petLamp.setGlow(endingGlow);
      const moonProgress = THREE.MathUtils.smoothstep(progress, 0.04, 0.24);
      const portalProgress = THREE.MathUtils.smoothstep(progress, 0.36, 0.68);
      moonMaterial.opacity = moonProgress;
      moonHaloMaterial.opacity = moonProgress * 0.55;
      portalMaterial.opacity = portalProgress * 0.9;
      outerPortalMaterial.opacity = portalProgress * 0.48;
      portal.scale.setScalar(0.28 + portalProgress * 0.72);
      portal.rotation.y = closingMotionEnabled ? time * 0.12 * portalProgress : 0;
      motes.visible = closingMotionEnabled && progress > 0.08 && progress < 0.96;
      if (motes.visible) {
        moteMaterial.opacity = Math.min(1, progress * 1.8) * 0.72;
        for (let index = 0; index < moteCount; index++) {
          const phase = (time * 0.24 + index / moteCount) % 1;
          const angle = time * 0.7 + index * 2.4;
          motePositions[index * 3] = Math.sin(angle) * (0.65 + (index % 4) * 0.22);
          motePositions[index * 3 + 1] = 0.12 + phase * 1.8;
          motePositions[index * 3 + 2] = Math.cos(angle) * (0.65 + (index % 4) * 0.22);
        }
        moteGeometry.attributes.position.needsUpdate = true;
        moteGeometry.computeBoundingSphere();
      }

      const fireworkActive = progress >= 0.56 && !endingReversing;
      if (!fireworkActive) {
        fireworksStartedAt = null;
        fireworkLastCycles.fill(-1);
        fireworks.visible = false;
      } else {
        fireworks.visible = true;
        const phone = matchMedia("(max-width: 760px)").matches;
        const particleLimit = phone ? 14 : particlesPerFirework;
        fireworkMaterial.size = phone ? 0.46 : 0.38;
        fireworkMaterial.opacity = progress >= 0.9 ? 0.62 : 0.85;
        if (fireworksStartedAt === null) {
          fireworksStartedAt = time;
          fireworkLastCycles.fill(-1);
        }
        const elapsed = time - fireworksStartedAt;

        for (let siteIndex = 0; siteIndex < fireworkSites.length; siteIndex++) {
          const site = fireworkSites[siteIndex];
          const centerX = phone ? site.mobileX : site.x;
          const siteElapsed = elapsed - site.delay;
          const cycle = Math.floor(siteElapsed / fireworkRepeat);
          if (closingMotionEnabled && cycle >= 0 && cycle > fireworkLastCycles[siteIndex]) {
            fireworkLastCycles[siteIndex] = cycle;
            window.dispatchEvent(
              new CustomEvent("hq:firework-burst", {
                detail: { site: siteIndex, cycle },
              }),
            );
          }

          for (let particleIndex = 0; particleIndex < particlesPerFirework; particleIndex++) {
            const particle = siteIndex * particlesPerFirework + particleIndex;
            const offset = particle * 3;
            if (!closingMotionEnabled) {
              const isGlow = particleIndex < 7;
              if (isGlow) {
                const angle = (particleIndex / 7) * Math.PI * 2;
                const radius = 1.5 + (particleIndex % 3) * 0.16;
                fireworkPositions[offset] = centerX + Math.cos(angle) * radius;
                fireworkPositions[offset + 1] = site.y + Math.sin(angle) * radius;
                fireworkPositions[offset + 2] = site.z;
                fireworkColors[offset] = site.color.r * 0.38;
                fireworkColors[offset + 1] = site.color.g * 0.38;
                fireworkColors[offset + 2] = site.color.b * 0.38;
              } else {
                fireworkPositions[offset + 2] = 500;
                fireworkColors[offset] = 0;
                fireworkColors[offset + 1] = 0;
                fireworkColors[offset + 2] = 0;
              }
              continue;
            }

            const age = siteElapsed >= 0 ? siteElapsed - cycle * fireworkRepeat : -1;
            if (particleIndex < particleLimit && age >= 0 && age < fireworkLife) {
              const fade = Math.min(1, age / 0.05) * (1 - age / fireworkLife);
              const travelDistance = fireworkSpeeds[particle] * age;
              fireworkPositions[offset] =
                centerX + fireworkDirections[offset] * travelDistance;
              fireworkPositions[offset + 1] =
                site.y + fireworkDirections[offset + 1] * travelDistance;
              fireworkPositions[offset + 2] =
                site.z + fireworkDirections[offset + 2] * travelDistance;
              fireworkColors[offset] = site.color.r * fade;
              fireworkColors[offset + 1] = site.color.g * fade;
              fireworkColors[offset + 2] = site.color.b * fade;
            } else {
              fireworkPositions[offset] = 0;
              fireworkPositions[offset + 1] = 0;
              fireworkPositions[offset + 2] = 500;
              fireworkColors[offset] = 0;
              fireworkColors[offset + 1] = 0;
              fireworkColors[offset + 2] = 0;
            }
          }
        }
        fireworkGeometry.attributes.position.needsUpdate = true;
        fireworkGeometry.attributes.color.needsUpdate = true;
        fireworkGeometry.computeBoundingSphere();
      }

      return chips.update(travel, eyeZ, dt);
    },
    render: () => {
      camera.layers.set(0);
      if (!bloomOn || !composer) {
        // Without bloom the banners can share the main pass.
        camera.layers.enable(1);
        renderer.render(scene, camera);
        camera.layers.set(0);
        return;
      }

      composer.render();
      if (!plates.raycastTargets.some((face) => face.visible)) return;

      // Second pass keeps screenshots out of the bloom; shadows are already current.
      const shadowAutoUpdate = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      const autoClear = renderer.autoClear;
      renderer.autoClear = false;
      renderer.clearDepth();
      camera.layers.set(1);
      renderer.render(scene, camera);
      camera.layers.set(0);
      renderer.autoClear = autoClear;
      renderer.shadowMap.autoUpdate = shadowAutoUpdate;
    },
    resize: (w, h) => {
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      composer?.setSize(w, h);
      bloomPass?.setSize(w, h);
    },
    dispose: () => {
      letters.dispose();
      plates.dispose();
      boards.dispose();
      petLamp.dispose();
      chips.dispose();
      terrace.dispose();
      petRig.dispose();
      composer?.dispose();
      disposeObjectTree(scene);
    },
  };
}
