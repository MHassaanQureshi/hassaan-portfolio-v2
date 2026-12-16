import * as THREE from "three";
import { createCar } from "./car";

function box(
  parent: THREE.Object3D,
  size: [number, number, number],
  position: [number, number, number],
  color: number,
  material?: THREE.Material,
) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(...size),
    material ?? new THREE.MeshStandardMaterial({ color, roughness: 0.72 }),
  );
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function wheel(parent: THREE.Object3D, x: number, y: number, z: number, radius: number) {
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.22, 12),
    new THREE.MeshStandardMaterial({ color: 0x25282b, roughness: 0.92 }),
  );
  tire.rotation.z = Math.PI / 2;
  tire.position.set(x, y, z);
  tire.castShadow = true;
  parent.add(tire);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.38, radius * 0.38, 0.24, 10),
    new THREE.MeshStandardMaterial({ color: 0xd7b66c, metalness: 0.35, roughness: 0.46 }),
  );
  hub.rotation.z = Math.PI / 2;
  hub.position.copy(tire.position);
  parent.add(hub);
  return tire;
}

function addDiamonds(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  colors: number[],
  facing: number,
) {
  colors.forEach((color, index) => {
    const motif = new THREE.Mesh(
      new THREE.CircleGeometry(index % 2 === 0 ? 0.18 : 0.12, 4),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }),
    );
    motif.rotation.set(0, facing, Math.PI / 4);
    motif.position.set(x, y + (index % 2 ? 0.1 : 0), z - 1.15 + index * 0.38);
    parent.add(motif);
  });
}

function addTruckFlower(
  parent: THREE.Object3D,
  position: [number, number, number],
  facing: number,
  petalColor: number,
) {
  const flower = new THREE.Group();
  flower.position.set(...position);
  flower.rotation.y = facing;
  const petalGeo = new THREE.CircleGeometry(0.13, 6);
  const petalMat = new THREE.MeshBasicMaterial({ color: petalColor, side: THREE.DoubleSide });
  for (let petal = 0; petal < 6; petal++) {
    const angle = (petal / 6) * Math.PI * 2;
    const mesh = new THREE.Mesh(petalGeo, petalMat);
    mesh.position.set(Math.cos(angle) * 0.11, Math.sin(angle) * 0.11, 0);
    flower.add(mesh);
  }
  const center = new THREE.Mesh(
    new THREE.CircleGeometry(0.07, 8),
    new THREE.MeshBasicMaterial({ color: 0xf2bd35, side: THREE.DoubleSide }),
  );
  center.position.z = 0.01;
  flower.add(center);
  parent.add(flower);
}

function addTruckSwirl(
  parent: THREE.Object3D,
  position: [number, number, number],
  facing: number,
  color: number,
) {
  const group = new THREE.Group();
  group.position.set(...position);
  group.rotation.y = facing;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.2, -0.12, 0),
    new THREE.Vector3(0.16, -0.04, 0),
    new THREE.Vector3(-0.1, 0.08, 0),
    new THREE.Vector3(0.14, 0.16, 0),
  ]);
  group.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(curve, 14, 0.025, 5, false),
      new THREE.MeshBasicMaterial({ color }),
    ),
  );
  parent.add(group);
}

export interface StreetLifeHandle {
  update: (travel: number, eyeZ: number, time: number, dt: number, nightMix: number) => void;
}

export function createStreetLife(scene: THREE.Scene): StreetLifeHandle {
  const group = new THREE.Group();
  scene.add(group);

  const truck = new THREE.Group();
  truck.position.set(13.2, 0, 25);
  group.add(truck);

  const truckBlue = new THREE.MeshStandardMaterial({ color: 0x147f9f, roughness: 0.62, metalness: 0.08 });
  const truckRed = new THREE.MeshStandardMaterial({ color: 0xd94435, roughness: 0.62 });
  const truckYellow = new THREE.MeshStandardMaterial({ color: 0xf2bd35, roughness: 0.56 });
  const cabWindow = new THREE.MeshStandardMaterial({
    color: 0x8dd2d5,
    metalness: 0.08,
    roughness: 0.22,
  });
  box(truck, [5.4, 2.25, 3.8], [0, 1.58, 0.15], 0x147f9f, truckBlue);
  box(truck, [5.55, 0.2, 4.0], [0, 2.78, 0.15], 0xf2bd35, truckYellow);
  box(truck, [3.25, 2.1, 1.95], [0, 2.05, -1.32], 0xd94435, truckRed);
  box(truck, [2.74, 0.88, 0.08], [0, 2.35, -2.31], 0x8dd2d5, cabWindow);
  box(truck, [3.3, 0.18, 0.16], [0, 0.67, -2.15], 0xd4c19b);
  box(truck, [5.62, 0.24, 4.08], [0, 0.72, 0.15], 0xe7a135);

  const sidePanel = box(truck, [0.09, 1.28, 3.05], [-2.76, 1.64, 0.22], 0x0d566d, truckBlue);
  sidePanel.castShadow = false;
  box(truck, [0.1, 0.15, 3.2], [-2.82, 2.31, 0.2], 0xf2bd35, truckYellow);
  box(truck, [0.1, 0.15, 3.2], [-2.82, 0.98, 0.2], 0xd94435, truckRed);
  addDiamonds(truck, -2.83, 1.62, 0.2, [0xf5c84f, 0xf8ece0, 0x35a681, 0xe84c3d, 0xf5c84f, 0xf8ece0, 0x35a681], -Math.PI / 2);
  addTruckFlower(truck, [-2.84, 1.55, -0.72], -Math.PI / 2, 0xe84c3d);
  addTruckFlower(truck, [-2.84, 1.72, 0.85], -Math.PI / 2, 0x1f6fb2);
  addTruckSwirl(truck, [-2.84, 1.35, 0.1], -Math.PI / 2, 0xf2bd35);
  addTruckSwirl(truck, [-2.84, 1.95, 0.1], -Math.PI / 2, 0x21a278);

  const truckWheels = [
    wheel(truck, -2.66, 0.52, -1.2, 0.52),
    wheel(truck, 2.66, 0.52, -1.2, 0.52),
    wheel(truck, -2.66, 0.52, 1.42, 0.52),
    wheel(truck, 2.66, 0.52, 1.42, 0.52),
  ];

  const chainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.83, 1.35, -1.5),
    new THREE.Vector3(-2.87, 0.95, -0.75),
    new THREE.Vector3(-2.87, 1.18, 0.05),
    new THREE.Vector3(-2.83, 0.92, 0.8),
    new THREE.Vector3(-2.83, 1.28, 1.8),
  ]);
  truck.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(chainCurve, 24, 0.035, 5, false),
      new THREE.MeshStandardMaterial({ color: 0xf4ca70, metalness: 0.52, roughness: 0.42 }),
    ),
  );

  const car = createCar();
  group.add(car.group);

  const stall = new THREE.Group();
  stall.position.set(-14, 0, -51);
  group.add(stall);
  const stallWood = new THREE.MeshStandardMaterial({ color: 0x875a3f, roughness: 0.86 });
  const canopy = new THREE.MeshStandardMaterial({ color: 0x178b65, roughness: 0.68 });
  box(stall, [4.1, 1.25, 1.25], [0, 1.1, 0], 0x875a3f, stallWood);
  box(stall, [4.25, 0.16, 3.0], [0, 2.35, 0], 0x178b65, canopy);
  box(stall, [4.25, 0.22, 0.42], [0, 2.2, 1.1], 0xe84c3d);
  box(stall, [4.25, 0.22, 0.42], [0, 2.2, -1.1], 0xf4c143);
  for (const x of [-1.85, 1.85]) {
    for (const z of [-1.25, 1.25]) {
      box(stall, [0.14, 2.25, 0.14], [x, 1.1, z], 0x714832, stallWood);
    }
  }

  const kettle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.36, 0.48, 10),
    new THREE.MeshStandardMaterial({ color: 0xb7c0bd, metalness: 0.68, roughness: 0.32 }),
  );
  kettle.position.set(-0.55, 1.95, 0.02);
  stall.add(kettle);
  const kettleLid = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xd1d2c8, metalness: 0.65, roughness: 0.3 }),
  );
  kettleLid.scale.y = 0.42;
  kettleLid.position.set(-0.55, 2.22, 0.02);
  stall.add(kettleLid);
  const spout = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.42, 7),
    new THREE.MeshStandardMaterial({ color: 0xb7c0bd, metalness: 0.65, roughness: 0.34 }),
  );
  spout.rotation.z = -Math.PI / 2;
  spout.position.set(-0.17, 1.98, 0.02);
  stall.add(spout);

  for (const x of [-1.4, 1.45]) {
    const stool = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.14, 8),
      new THREE.MeshStandardMaterial({ color: 0xe8a43b, roughness: 0.74 }),
    );
    stool.position.set(x, 0.5, 1.8);
    stool.castShadow = true;
    stall.add(stool);
    for (const legX of [-0.25, 0.25]) {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.045, 0.52, 6),
        stallWood,
      );
      leg.position.set(x + legX, 0.25, 1.8);
      stall.add(leg);
    }
  }

  const bulbMaterial = new THREE.MeshStandardMaterial({
    color: 0xffc857,
    emissive: 0xff9f2d,
    emissiveIntensity: 2.4,
    roughness: 0.3,
  });
  const bulbs: THREE.Mesh[] = [];
  for (const x of [-1.55, 0, 1.55]) {
    const cord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.35, 5),
      new THREE.MeshStandardMaterial({ color: 0x534940 }),
    );
    cord.position.set(x, 2.1, -0.45);
    stall.add(cord);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 9, 7), bulbMaterial.clone());
    bulb.position.set(x, 1.9, -0.45);
    stall.add(bulb);
    bulbs.push(bulb);
  }

  const steamMaterial = new THREE.MeshBasicMaterial({
    color: 0xffe6c6,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
  const steam = Array.from({ length: 4 }, (_, index) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.12 + index * 0.025, 7, 6), steamMaterial.clone());
    puff.position.set(-0.55 + (index % 2) * 0.12, 2.45 + index * 0.24, 0.02);
    stall.add(puff);
    return puff;
  });

  const movingWheels = truckWheels;
  return {
    update: (travel, eyeZ, time, dt, nightMix) => {
      car.update(travel, eyeZ, time, dt, nightMix);
      movingWheels.forEach((wheelMesh, index) => {
        wheelMesh.rotation.x = -travel * (index < 4 ? 0.35 : 0.62);
      });
      steam.forEach((puff, index) => {
        const phase = (time * 0.35 + index * 0.27) % 1;
        puff.position.y = 2.35 + phase * 1.1;
        puff.position.x = -0.55 + Math.sin(time + index) * 0.12;
        (puff.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.48;
      });
      bulbs.forEach((bulb, index) => {
        bulb.scale.setScalar(1 + Math.sin(time * 2.1 + index) * 0.05);
      });
    },
  };
}
