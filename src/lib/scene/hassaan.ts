import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { motionAllowed } from "@/lib/motion";

export interface HassaanCharacterHandle {
  group: THREE.Group;
  update: (eyeZ: number, time: number, dt: number) => void;
}

type Transform = {
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
};

export function createHassaanCharacter(castShadow: boolean): HassaanCharacterHandle {
  const group = new THREE.Group();
  group.name = "hassaan3d";

  const suitMat = new THREE.MeshStandardMaterial({ color: 0xf3ebdd, roughness: 0.72 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xfffcf4, roughness: 0.68 });
  const trouserMat = new THREE.MeshStandardMaterial({ color: 0xefe6d8, roughness: 0.76 });
  const tieMat = new THREE.MeshStandardMaterial({ color: 0x1f6f6b, roughness: 0.62 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc68c64, roughness: 0.74 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1a17, roughness: 0.82 });
  const hairDetailMat = new THREE.MeshStandardMaterial({ color: 0x382a23, roughness: 0.82 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.78 });
  const detailMat = new THREE.MeshStandardMaterial({ color: 0x55463c, roughness: 0.8 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xfffcf4, roughness: 0.42 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x211c1a, roughness: 0.38 });
  const highlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const buttonMat = new THREE.MeshStandardMaterial({ color: 0x443b34, roughness: 0.7 });

  const animatedBody = new THREE.Group();
  group.add(animatedBody);
  const staticParts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const addStatic = (geometry: THREE.BufferGeometry, material: THREE.Material, transform: Transform) => {
    const rotation = new THREE.Euler(...(transform.rotation ?? [0, 0, 0]));
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(...transform.position),
      new THREE.Quaternion().setFromEuler(rotation),
      new THREE.Vector3(...(transform.scale ?? [1, 1, 1])),
    );
    geometry.applyMatrix4(matrix);
    const parts = staticParts.get(material) ?? [];
    parts.push(geometry);
    staticParts.set(material, parts);
  };
  const addStaticBox = (
    size: [number, number, number],
    material: THREE.Material,
    transform: Transform,
  ) => addStatic(new THREE.BoxGeometry(...size), material, transform);
  const addStaticSphere = (
    material: THREE.Material,
    transform: Transform,
    segments: [number, number] = [10, 7],
  ) => addStatic(new THREE.SphereGeometry(1, ...segments), material, transform);
  const addStaticPolygon = (
    points: [number, number][],
    material: THREE.Material,
    z: number,
  ) => {
    const shape = new THREE.Shape();
    points.forEach(([x, y], index) => {
      if (index === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
    shape.closePath();
    addStatic(new THREE.ShapeGeometry(shape), material, { position: [0, 0, z] });
  };

  addStatic(
    new THREE.CylinderGeometry(0.28, 0.23, 0.78, 12, 1),
    suitMat,
    { position: [0, 0.99, 0] },
  );
  for (const side of [-1, 1]) {
    addStaticSphere(suitMat, {
      position: [side * 0.19, 1.29, 0],
      scale: [0.14, 0.105, 0.14],
    });
    addStatic(
      new THREE.CylinderGeometry(0.087, 0.075, 0.53, 10),
      trouserMat,
      { position: [side * 0.14, 0.34, 0] },
    );
    addStaticSphere(shoeMat, {
      position: [side * 0.14, 0.055, 0.085],
      rotation: [-0.12, 0, 0],
      scale: [0.12, 0.05, 0.2],
    });
  }

  addStatic(
    new THREE.CylinderGeometry(0.07, 0.075, 0.13, 8),
    skinMat,
    { position: [0, 1.4, 0] },
  );

  addStaticPolygon([
    [-0.09, 1.34], [0.09, 1.34], [0.13, 1.12], [0, 1.02], [-0.13, 1.12],
  ], shirtMat, 0.244);
  addStaticPolygon([
    [-0.145, 1.35], [-0.06, 1.29], [-0.015, 1.22], [-0.105, 1.14], [-0.19, 1.29],
  ], shirtMat, 0.268);
  addStaticPolygon([
    [0.145, 1.35], [0.06, 1.29], [0.015, 1.22], [0.105, 1.14], [0.19, 1.29],
  ], shirtMat, 0.268);
  addStaticPolygon([
    [-0.045, 1.28], [0.045, 1.28], [0.022, 1.02], [0, 0.98], [-0.022, 1.02],
  ], tieMat, 0.282);
  addStaticPolygon([
    [-0.13, 1.13], [-0.04, 1.16], [-0.07, 1.25], [-0.17, 1.29],
  ], suitMat, 0.278);
  addStaticPolygon([
    [0.13, 1.13], [0.04, 1.16], [0.07, 1.25], [0.17, 1.29],
  ], suitMat, 0.278);
  for (const y of [0.93, 1.04]) {
    addStaticSphere(buttonMat, {
      position: [0.15, y, 0.221],
      scale: [0.012, 0.012, 0.008],
    }, [8, 6]);
  }
  for (const side of [-1, 1]) {
    addStaticBox([0.11, 0.018, 0.018], suitMat, {
      position: [side * 0.17, 0.82, 0.208],
      rotation: [0, 0, side * -0.12],
    });
  }

  addStaticSphere(skinMat, {
    position: [0, 1.54, 0],
    scale: [0.18, 0.2, 0.16],
  }, [12, 8]);
  for (const side of [-1, 1]) {
    addStaticSphere(skinMat, {
      position: [side * 0.176, 1.53, 0],
      scale: [0.035, 0.045, 0.035],
    }, [8, 6]);
    addStaticBox([0.05, 0.01, 0.008], detailMat, {
      position: [side * 0.066, 1.607, 0.15],
      rotation: [0, 0, side * 0.12],
    });
    addStaticSphere(hairMat, {
      position: [side * 0.15, 1.58, 0.005],
      scale: [0.035, 0.09, 0.095],
    }, [8, 6]);
  }
  addStaticSphere(skinMat, {
    position: [0, 1.5, 0.16],
    scale: [0.032, 0.045, 0.035],
  }, [8, 6]);

  addStaticSphere(hairMat, {
    position: [0, 1.69, -0.005],
    scale: [0.17, 0.105, 0.15],
  }, [12, 8]);
  addStaticSphere(hairMat, {
    position: [-0.055, 1.745, 0.025],
    rotation: [0, 0, -0.2],
    scale: [0.12, 0.045, 0.105],
  }, [10, 7]);
  addStaticSphere(hairMat, {
    position: [0, 1.57, -0.12],
    scale: [0.15, 0.13, 0.045],
  }, [10, 7]);
  const partCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.01, 1.77, 0.08),
    new THREE.Vector3(0.035, 1.78, 0.025),
    new THREE.Vector3(0.055, 1.77, -0.035),
  ]);
  addStatic(
    new THREE.TubeGeometry(partCurve, 8, 0.004, 4, false),
    hairDetailMat,
    { position: [0, 0, 0] },
  );

  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.035, 1.455, 0.151),
    new THREE.Vector3(0, 1.445, 0.169),
    new THREE.Vector3(0.035, 1.455, 0.151),
  ]);
  addStatic(new THREE.TubeGeometry(smileCurve, 8, 0.006, 4, false), detailMat, {
    position: [0, 0, 0],
  });

  const eyeGeometry = new THREE.SphereGeometry(1, 8, 6);
  const eyes: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(side * 0.066, 1.555, 0.143);
    const white = new THREE.Mesh(eyeGeometry, eyeWhiteMat);
    white.scale.set(0.026, 0.034, 0.016);
    eye.add(white);
    const pupil = new THREE.Mesh(eyeGeometry, pupilMat);
    pupil.scale.set(0.012, 0.019, 0.009);
    pupil.position.set(0, -0.002, 0.014);
    eye.add(pupil);
    const highlight = new THREE.Mesh(eyeGeometry, highlightMat);
    highlight.scale.setScalar(0.006);
    highlight.position.set(0.004, 0.012, 0.023);
    eye.add(highlight);
    animatedBody.add(eye);
    eyes.push(eye);
  }

  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.27, 1.28, 0);
    arm.rotation.z = side * 0.08;
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.07, 0.49, 10),
      suitMat,
    );
    sleeve.position.y = -0.245;
    sleeve.rotation.z = side * -0.08;
    sleeve.castShadow = castShadow;
    arm.add(sleeve);
    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.072, 0.045, 10),
      shirtMat,
    );
    cuff.position.y = -0.48;
    arm.add(cuff);
    const hand = new THREE.Mesh(eyeGeometry, skinMat);
    hand.scale.set(0.052, 0.07, 0.052);
    hand.position.set(0, -0.54, 0.005);
    hand.castShadow = castShadow;
    arm.add(hand);
    animatedBody.add(arm);
    return arm;
  };
  makeArm(-1);
  const wavingArm = makeArm(1);

  for (const [material, geometries] of staticParts) {
    const merged = mergeGeometries(geometries, false);
    geometries.forEach((geometry) => geometry.dispose());
    if (!merged) throw new Error("Unable to merge static Hassaan character geometry.");
    const mesh = new THREE.Mesh(merged, material);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    animatedBody.add(mesh);
  }

  let blinkTimer = 2.8;
  let blinkElapsed = -1;
  let waveElapsed = -1;
  let wasInAboutChapter = false;
  const allowMotion = motionAllowed();

  return {
    group,
    update: (eyeZ, time, dt) => {
      const inAboutChapter = eyeZ < -40 && eyeZ > -58;
      if (!allowMotion) {
        animatedBody.scale.y = 1;
        eyes.forEach((eye) => eye.scale.set(1, 1, 1));
        wavingArm.rotation.z = 0.08;
        wasInAboutChapter = inAboutChapter;
        return;
      }

      animatedBody.scale.y = 1 + Math.sin(time * 1.5) * 0.01;
      if (inAboutChapter && !wasInAboutChapter) waveElapsed = 0;
      wasInAboutChapter = inAboutChapter;

      if (waveElapsed >= 0) {
        waveElapsed += dt;
        if (waveElapsed < 1.6) {
          wavingArm.rotation.z = 1.2 + Math.sin((waveElapsed / 1.6) * Math.PI * 4) * 0.24;
        } else {
          wavingArm.rotation.z = 0.08;
          waveElapsed = -1;
        }
      } else {
        wavingArm.rotation.z = 0.08;
      }

      blinkTimer -= dt;
      if (blinkTimer <= 0 && blinkElapsed < 0) {
        blinkElapsed = 0;
        blinkTimer = 3.2 + Math.abs(Math.sin(time * 0.37)) * 1.8;
      }
      let eyeScaleY = 1;
      if (blinkElapsed >= 0) {
        blinkElapsed += dt;
        if (blinkElapsed >= 0.14) {
          blinkElapsed = -1;
        } else {
          const phase = blinkElapsed / 0.14;
          eyeScaleY = phase < 0.5 ? 1 - phase * 1.84 : 0.08 + (phase - 0.5) * 1.84;
        }
      }
      eyes.forEach((eye) => eye.scale.set(1, eyeScaleY, 1));
    },
  };
}
