import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Transform = {
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
};

type SpinningWheel = {
  group: THREE.Group;
  radius: number;
};

export interface CarHandle {
  group: THREE.Group;
  update: (travel: number, eyeZ: number, time: number, dt: number, nightMix: number) => void;
}

export function createCar(): CarHandle {
  const group = new THREE.Group();
  group.name = "low-poly-car";

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf3ebdd, roughness: 0.68 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x3e6e78,
    transparent: true,
    opacity: 0.72,
    roughness: 0.24,
    side: THREE.DoubleSide,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x30363a, roughness: 0.76 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x202322, roughness: 0.92 });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xc3c7c2,
    metalness: 0.35,
    roughness: 0.46,
    side: THREE.DoubleSide,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff0c4,
    emissive: 0xffc857,
    emissiveIntensity: 0.04,
    roughness: 0.32,
  });
  const tailLightMat = new THREE.MeshStandardMaterial({
    color: 0xd8402f,
    emissive: 0x5c1008,
    emissiveIntensity: 0.05,
    roughness: 0.45,
  });

  const staticParts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const addStatic = (geometry: THREE.BufferGeometry, material: THREE.Material, transform: Transform) => {
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(...transform.position),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(transform.rotation ?? [0, 0, 0]))),
      new THREE.Vector3(...(transform.scale ?? [1, 1, 1])),
    );
    geometry.applyMatrix4(matrix);
    const parts = staticParts.get(material) ?? [];
    parts.push(geometry);
    staticParts.set(material, parts);
  };
  const addBox = (size: [number, number, number], material: THREE.Material, transform: Transform) =>
    addStatic(new THREE.BoxGeometry(...size), material, transform);
  const addSphere = (
    radius: number,
    material: THREE.Material,
    transform: Transform,
    segments: [number, number] = [8, 6],
  ) => addStatic(new THREE.SphereGeometry(radius, ...segments), material, transform);

  addBox([1.7, 0.55, 4], bodyMat, { position: [0, 0.66, 0] });
  addBox([1.84, 0.12, 0.13], trimMat, { position: [0, 0.49, -2.02] });
  addBox([1.84, 0.12, 0.13], trimMat, { position: [0, 0.49, 2.02] });

  addBox([1.52, 0.16, 2.05], bodyMat, { position: [0, 1.66, 0.2] });
  for (const side of [-1, 1]) {
    addBox([0.09, 0.66, 0.1], bodyMat, {
      position: [side * 0.67, 1.34, -0.76],
      rotation: [0.12, 0, side * -0.04],
    });
    addBox([0.09, 0.66, 0.1], bodyMat, {
      position: [side * 0.67, 1.34, 1.1],
      rotation: [-0.12, 0, side * -0.04],
    });
    addBox([0.07, 0.6, 0.08], bodyMat, {
      position: [side * 0.69, 1.35, 0.16],
    });
    addBox([0.025, 0.44, 0.82], glassMat, {
      position: [side * 0.696, 1.32, -0.29],
    });
    addBox([0.025, 0.44, 0.82], glassMat, {
      position: [side * 0.696, 1.32, 0.61],
    });
    addBox([0.035, 0.035, 0.22], trimMat, {
      position: [side * 0.722, 0.86, 0.12],
    });
  }
  addBox([1.28, 0.48, 0.035], glassMat, {
    position: [0, 1.35, -0.82],
    rotation: [0.17, 0, 0],
  });
  addBox([1.2, 0.4, 0.035], glassMat, {
    position: [0, 1.34, 1.15],
    rotation: [-0.15, 0, 0],
  });
  addBox([1.4, 0.07, 0.09], trimMat, { position: [0, 1.1, -0.86] });
  addBox([1.4, 0.07, 0.09], trimMat, { position: [0, 1.1, 1.18] });

  for (const side of [-1, 1]) {
    addSphere(0.13, headlightMat, {
      position: [side * 0.55, 0.66, -2.05],
    }, [10, 7]);
    addBox([0.12, 0.2, 0.08], tailLightMat, {
      position: [side * 0.62, 0.66, 2.03],
    });
  }

  const wheels: SpinningWheel[] = [];
  const makeWheel = (x: number, z: number) => {
    const wheel = new THREE.Group();
    wheel.position.set(x, 0.3, z);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 14), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wheel.add(tire);

    for (const side of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.035, 12), rimMat);
      rim.rotation.z = Math.PI / 2;
      rim.position.x = side * 0.09;
      wheel.add(rim);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.19, 10), rimMat);
      hub.rotation.z = Math.PI / 2;
      wheel.add(hub);
    }

    group.add(wheel);
    wheels.push({ group: wheel, radius: 0.3 });
  };
  for (const x of [-0.88, 0.88]) {
    makeWheel(x, -1.2);
    makeWheel(x, 1.2);
  }

  for (const [material, geometries] of staticParts) {
    const merged = mergeGeometries(geometries, false);
    geometries.forEach((geometry) => geometry.dispose());
    if (!merged) throw new Error("Unable to merge static car geometry.");
    const mesh = new THREE.Mesh(merged, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  const headlights = [-0.55, 0.55].map((x) => {
    const light = new THREE.PointLight(0xffd98f, 0, 7, 2);
    light.position.set(x, 0.68, -2.08);
    group.add(light);
    return light;
  });

  let hasPosition = false;
  let previousZ = 18;
  return {
    group,
    update: (travel, eyeZ, _time, dt, nightMix) => {
      const nearTerrace = THREE.MathUtils.smoothstep(-eyeZ, 380, 398);
      const nightStop = THREE.MathUtils.smoothstep(nightMix, 0.55, 0.92) * nearTerrace;
      const roadX = 7.3 + Math.sin(travel * 0.42) * 0.4;
      const roadZ = Math.min(18, eyeZ - 13);
      group.position.set(
        THREE.MathUtils.lerp(roadX, -9.5, nightStop),
        0,
        THREE.MathUtils.lerp(roadZ, -410, nightStop),
      );

      const deltaZ = hasPosition ? group.position.z - previousZ : 0;
      previousZ = group.position.z;
      hasPosition = true;
      wheels.forEach(({ group: wheelGroup, radius }) => {
        wheelGroup.rotation.x -= deltaZ / radius;
      });

      headlightMat.emissiveIntensity = 0.04 + nightStop * 2;
      tailLightMat.emissiveIntensity = 0.05 + nightStop * 0.9;
      headlights.forEach((light) => {
        light.intensity = nightStop * 1.5;
      });
      void dt;
    },
  };
}
