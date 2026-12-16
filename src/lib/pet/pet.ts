import * as THREE from "three";
import { site } from "@/config/site";

export interface PetLeg {
  thigh: THREE.Group;
  shin: THREE.Group;
  foot: THREE.Mesh;
}

export interface PetSpark {
  sprite: THREE.Sprite;
  angle: number;
  speed: number;
  radius: number;
  baseY: number;
}

export interface PetRig {
  root: THREE.Group;
  body: THREE.Group;
  bodyMesh: THREE.Mesh;
  head: THREE.Group;
  earL: THREE.Group;
  earR: THREE.Group;
  earTipMat: THREE.MeshBasicMaterial;
  eyeL: THREE.Group;
  eyeR: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  kurta: THREE.Group;
  waistcoat: THREE.Group;
  legL: PetLeg;
  legR: PetLeg;
  tail: THREE.Group[];
  shadow: THREE.Mesh;
  exclaim: THREE.Sprite;
  sparks: PetSpark[];
  dispose: () => void;
}

function makeRadialShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  g.addColorStop(0, "rgba(0,0,0,0.85)");
  g.addColorStop(0.55, "rgba(0,0,0,0.35)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeExclaimTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 96;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = site.accent.night;
  ctx.font = "800 68px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("!", 32, 48);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSparkTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
  g.addColorStop(0, "rgba(255, 224, 178, 1)");
  g.addColorStop(0.4, "rgba(255, 201, 138, 0.8)");
  g.addColorStop(1, "rgba(255, 201, 138, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPetRig(castShadow: boolean): PetRig {
  const root = new THREE.Group();

  // Shared geometries (total triangles well under 9,000)
  const sphereGeo = new THREE.SphereGeometry(1, 20, 14);
  const armGeo = new THREE.CapsuleGeometry(0.03, 0.1, 6, 10);
  const thighGeo = new THREE.CapsuleGeometry(0.045, 0.08, 6, 10);
  const shinGeo = new THREE.CapsuleGeometry(0.04, 0.07, 6, 10);
  const earBaseGeo = new THREE.ConeGeometry(0.06, 0.115, 10);
  const earTipGeo = new THREE.ConeGeometry(0.024, 0.048, 10);
  const shadowGeo = new THREE.PlaneGeometry(0.6, 0.6);

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: site.pet.body,
    roughness: 0.45,
    clearcoat: 0.6,
    clearcoatRoughness: 0.3,
  });

  const bellyMat = new THREE.MeshPhysicalMaterial({
    color: site.pet.belly,
    roughness: 0.55,
    clearcoat: 0.3,
    clearcoatRoughness: 0.4,
  });

  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: site.pet.eyes,
    roughness: 0.1,
    clearcoat: 1.0,
  });

  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xfffcf4, roughness: 0.32 });
  const eyeIrisMat = new THREE.MeshPhysicalMaterial({
    color: 0x23818c,
    roughness: 0.16,
    clearcoat: 1,
  });
  const highlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const glowColor = new THREE.Color(site.pet.glow).multiplyScalar(2.2);
  const earTipMat = new THREE.MeshBasicMaterial({ color: glowColor });

  const shadowTex = makeRadialShadowTexture();
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });

  const exclaimTex = makeExclaimTexture();
  const exclaimMat = new THREE.SpriteMaterial({
    map: exclaimTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  const sparkTex = makeSparkTexture();
  const sparkMat = new THREE.SpriteMaterial({
    map: sparkTex,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Body
  const body = new THREE.Group();
  body.position.set(0, 0.34, 0);
  root.add(body);

  const bodyMesh = new THREE.Mesh(sphereGeo, bodyMat);
  bodyMesh.scale.set(0.27, 0.29, 0.24);
  bodyMesh.castShadow = castShadow;
  body.add(bodyMesh);

  const bellyMesh = new THREE.Mesh(sphereGeo, bellyMat);
  bellyMesh.scale.set(0.17, 0.19, 0.08);
  bellyMesh.position.set(0, -0.02, 0.17);
  body.add(bellyMesh);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 0.33, 0.03);
  body.add(head);

  const headMesh = new THREE.Mesh(sphereGeo, bodyMat);
  headMesh.scale.set(0.265, 0.235, 0.23);
  headMesh.castShadow = castShadow;
  head.add(headMesh);

  const muzzleMesh = new THREE.Mesh(sphereGeo, bellyMat);
  muzzleMesh.scale.set(0.1, 0.07, 0.07);
  muzzleMesh.position.set(0, -0.06, 0.18);
  head.add(muzzleMesh);

  const noseMesh = new THREE.Mesh(sphereGeo, eyeMat);
  noseMesh.scale.set(0.025, 0.018, 0.018);
  noseMesh.position.set(0, -0.03, 0.245);
  head.add(noseMesh);

  const makeEye = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.1, 0.045, 0.195);
    const white = new THREE.Mesh(sphereGeo, eyeWhiteMat);
    white.scale.set(0.074, 0.082, 0.038);
    g.add(white);
    const iris = new THREE.Mesh(sphereGeo, eyeIrisMat);
    iris.scale.set(0.06, 0.068, 0.039);
    iris.position.z = 0.014;
    g.add(iris);
    const ball = new THREE.Mesh(sphereGeo, eyeMat);
    ball.scale.set(0.038, 0.05, 0.035);
    ball.position.z = 0.037;
    g.add(ball);
    const hl = new THREE.Mesh(sphereGeo, highlightMat);
    hl.scale.set(0.018, 0.018, 0.018);
    hl.position.set(0.016, 0.027, 0.06);
    g.add(hl);
    const glint = new THREE.Mesh(sphereGeo, highlightMat);
    glint.scale.set(0.008, 0.008, 0.008);
    glint.position.set(-0.02, -0.02, 0.03);
    g.add(glint);
    head.add(g);
    return g;
  };
  const eyeL = makeEye(-1);
  const eyeR = makeEye(1);

  const makeEar = (side: -1 | 1) => {
    const ear = new THREE.Group();
    ear.position.set(side * 0.12, 0.17, -0.01);
    ear.rotation.z = -side * 0.35;
    ear.scale.set(1, 1, 0.6);

    const base = new THREE.Mesh(earBaseGeo, bodyMat);
    base.position.y = 0.0575;
    base.castShadow = castShadow;
    ear.add(base);

    const tip = new THREE.Mesh(earTipGeo, earTipMat);
    tip.position.y = 0.136;
    ear.add(tip);

    const inner = new THREE.Mesh(
      new THREE.ConeGeometry(0.031, 0.09, 8),
      new THREE.MeshStandardMaterial({ color: 0xd9897e, roughness: 0.82 }),
    );
    inner.position.set(0, 0.06, 0.035);
    inner.scale.set(1, 1, 0.28);
    ear.add(inner);

    head.add(ear);
    return ear;
  };
  const earL = makeEar(-1);
  const earR = makeEar(1);

  // Arms
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.2, 0.05, 0.08);
    arm.rotation.z = side * 0.4;
    const mesh = new THREE.Mesh(armGeo, bodyMat);
    mesh.position.y = -0.04;
    mesh.castShadow = castShadow;
    arm.add(mesh);
    body.add(arm);
    return arm;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // Legs
  const makeLeg = (side: -1 | 1): PetLeg => {
    const thigh = new THREE.Group();
    thigh.position.set(side * 0.1, -0.2, 0);
    const thighMesh = new THREE.Mesh(thighGeo, bodyMat);
    thighMesh.position.y = -0.055;
    thighMesh.castShadow = castShadow;
    thigh.add(thighMesh);

    const shin = new THREE.Group();
    shin.position.set(0, -0.11, 0);
    const shinMesh = new THREE.Mesh(shinGeo, bodyMat);
    shinMesh.position.y = -0.045;
    shinMesh.castShadow = castShadow;
    shin.add(shinMesh);

    const foot = new THREE.Mesh(sphereGeo, bellyMat);
    foot.scale.set(0.06, 0.03, 0.085);
    foot.position.set(0, -0.09, 0.03);
    foot.castShadow = castShadow;
    shin.add(foot);

    thigh.add(shin);
    body.add(thigh);
    return { thigh, shin, foot };
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // Pixel's kurta-shalwar look
  const kurtaMat = new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.7 });
  const shalwarMat = new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.78 });
  const waistcoatMat = new THREE.MeshStandardMaterial({ color: 0xa9dcc3, roughness: 0.62 });
  const khussaMat = new THREE.MeshStandardMaterial({ color: 0xead9b8, roughness: 0.68 });

  const kurtaGroup = new THREE.Group();
  body.add(kurtaGroup);

  const kurta = new THREE.Mesh(
    new THREE.CylinderGeometry(0.245, 0.31, 0.48, 16, 1, true),
    kurtaMat,
  );
  kurta.position.set(0, -0.02, 0.03);
  kurta.castShadow = castShadow;
  kurtaGroup.add(kurta);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 6, 16), kurtaMat);
  collar.position.set(0, 0.23, 0.03);
  collar.rotation.x = Math.PI / 2;
  kurtaGroup.add(collar);

  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.22, 0.018), kurtaMat);
  placket.position.set(0, 0.12, 0.205);
  kurtaGroup.add(placket);
  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.008, 5, 24), kurtaMat);
  hem.rotation.x = Math.PI / 2;
  hem.position.y = -0.25;
  kurtaGroup.add(hem);
  for (const y of [0.07, 0.12, 0.17]) {
    const button = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), eyeMat);
    button.position.set(0.022, y, 0.216);
    kurtaGroup.add(button);
  }

  const waistcoatGroup = new THREE.Group();
  body.add(waistcoatGroup);
  const waistcoat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.27, 0.34, 12, 1, true, 0.5, Math.PI * 1.0),
    waistcoatMat,
  );
  waistcoat.position.set(0, 0.02, 0.02);
  waistcoat.castShadow = castShadow;
  waistcoatGroup.add(waistcoat);

  for (const side of [-1, 1]) {
    const vestPanel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.31, 0.035), waistcoatMat);
    vestPanel.position.set(side * 0.085, 0.025, 0.205);
    waistcoatGroup.add(vestPanel);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.025), waistcoatMat);
    pocket.position.set(side * 0.13, -0.04, 0.232);
    waistcoatGroup.add(pocket);
  }

  for (const side of [-1, 1]) {
    const trouser = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.048, 0.27, 10),
      shalwarMat,
    );
    trouser.position.set(side * 0.1, -0.34, 0);
    trouser.castShadow = castShadow;
    body.add(trouser);

    const khussa = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), khussaMat);
    khussa.scale.set(1.15, 0.42, 1.7);
    khussa.position.set(side * 0.1, -0.49, 0.055);
    khussa.castShadow = castShadow;
    body.add(khussa);
  }

  // Tail (5 shrinking balls)
  const tailRadii = [0.1, 0.09, 0.08, 0.07, 0.06];
  const tail: THREE.Group[] = [];
  let tailParent: THREE.Object3D = body;
  tailRadii.forEach((r, idx) => {
    const seg = new THREE.Group();
    if (idx === 0) {
      seg.position.set(0.22, -0.08, -0.18);
    } else {
      seg.position.set(0.025, 0.025, -0.065);
    }
    const ball = new THREE.Mesh(sphereGeo, bodyMat);
    ball.scale.setScalar(r);
    ball.castShadow = castShadow;
    seg.add(ball);
    tailParent.add(seg);
    tail.push(seg);
    tailParent = seg;
  });

  // Ground shadow disc
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.position.set(0, 0.012, 0);
  shadow.rotation.x = -Math.PI / 2;
  root.add(shadow);

  // Startle "!" sprite
  const exclaim = new THREE.Sprite(exclaimMat);
  exclaim.scale.set(0.2, 0.3, 1);
  exclaim.position.set(0, 1.05, 0);
  exclaim.visible = false;
  root.add(exclaim);

  // Celebrate sparks
  const sparks: PetSpark[] = [];
  for (let i = 0; i < 14; i++) {
    const s = new THREE.Sprite(sparkMat.clone());
    s.scale.setScalar(0.11);
    s.visible = false;
    root.add(s);
    sparks.push({
      sprite: s,
      angle: (i / 14) * Math.PI * 2,
      speed: 0.9 + (i % 4) * 0.25,
      radius: 0.26 + (i % 3) * 0.14,
      baseY: 0.68 + (i % 3) * 0.1,
    });
  }

  return {
    root,
    body,
    bodyMesh,
    head,
    earL,
    earR,
    earTipMat,
    eyeL,
    eyeR,
    armL,
    armR,
    kurta: kurtaGroup,
    waistcoat: waistcoatGroup,
    legL,
    legR,
    tail,
    shadow,
    exclaim,
    sparks,
    dispose: () => {
      root.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      [sphereGeo, armGeo, thighGeo, shinGeo, earBaseGeo, earTipGeo, shadowGeo].forEach((g) =>
        g.dispose(),
      );
      [
        bodyMat,
        bellyMat,
        eyeMat,
        eyeWhiteMat,
        eyeIrisMat,
        highlightMat,
        earTipMat,
        shadowMat,
        exclaimMat,
        sparkMat,
      ].forEach((m) => m.dispose());
      sparks.forEach((sp) => (sp.sprite.material as THREE.SpriteMaterial).dispose());
      [shadowTex, exclaimTex, sparkTex].forEach((tx) => tx.dispose());
    },
  };
}
