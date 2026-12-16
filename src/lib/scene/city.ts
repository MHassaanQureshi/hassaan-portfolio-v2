import * as THREE from "three";
import type { QualityTier } from "@/lib/quality";

interface InstanceData {
  matrix: THREE.Matrix4;
  color: THREE.Color;
}

function makeInstance(
  position: THREE.Vector3,
  scale: THREE.Vector3,
  color: number,
  rotationY = 0,
  rotationZ = 0,
): InstanceData {
  const object = new THREE.Object3D();
  object.position.copy(position);
  object.scale.copy(scale);
  object.rotation.set(0, rotationY, rotationZ);
  object.updateMatrix();
  return { matrix: object.matrix.clone(), color: new THREE.Color(color) };
}

function addInstances(
  group: THREE.Group,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  entries: InstanceData[],
  castShadow = false,
) {
  const instances = new THREE.InstancedMesh(geometry, material, entries.length);
  instances.castShadow = castShadow;
  instances.receiveShadow = castShadow;
  entries.forEach(({ matrix, color }, index) => {
    instances.setMatrixAt(index, matrix);
    instances.setColorAt(index, color);
  });
  instances.instanceMatrix.needsUpdate = true;
  if (instances.instanceColor) instances.instanceColor.needsUpdate = true;
  group.add(instances);
  return instances;
}

function createPlasterTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Unable to create the building plaster texture.");

  const image = context.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const index = (y * size + x) * 4;
      const grain = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const noise = (grain - Math.floor(grain) - 0.5) * 10;
      const broadVariation = Math.sin(x * 0.11) * 2 + Math.sin(y * 0.08 + x * 0.025) * 2;
      const edgeDistance = Math.min(y, size - 1 - y);
      const edgeShade = 9 * Math.exp(-edgeDistance / 8);
      const value = THREE.MathUtils.clamp(246 + noise + broadVariation - edgeShade, 0, 255);
      image.data[index] = value;
      image.data[index + 1] = value;
      image.data[index + 2] = value;
      image.data[index + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);

  for (let patch = 0; patch < 10; patch++) {
    const x = (patch * 43 + 17) % size;
    const y = (patch * 67 + 29) % size;
    context.fillStyle = patch % 2 === 0 ? "rgba(129, 83, 67, 0.055)" : "rgba(255, 246, 232, 0.14)";
    context.beginPath();
    context.ellipse(x, y, 5 + (patch % 4) * 2, 3 + (patch % 3) * 2, patch * 0.31, 0, Math.PI * 2);
    context.fill();
  }

  context.strokeStyle = "rgba(92, 64, 50, 0.14)";
  context.lineWidth = 0.7;
  for (let crack = 0; crack < 4; crack++) {
    const startX = (crack * 37 + 19) % size;
    const startY = (crack * 53 + 13) % size;
    context.beginPath();
    context.moveTo(startX, startY);
    context.lineTo(startX + 2 + (crack % 3), startY + 5);
    context.lineTo(startX + 1, startY + 9 + (crack % 2) * 3);
    context.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  return texture;
}

export interface CityHandle {
  update: (time: number, nightMix: number) => void;
}

export function createCity(scene: THREE.Scene, tier: QualityTier): CityHandle {
  const group = new THREE.Group();
  scene.add(group);

  const buildingColors = [
    0xd98070,
    0xf0a184,
    0xe8956f,
    0xc77565,
    0xf2c09b,
    0xdc8b78,
    0xe7d2b4,
    0xb9d3c7,
    0xb7cdd2,
    0xe8c5b7,
  ];
  const facadeGeo = new THREE.BoxGeometry(1, 1, 1);
  const facadeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createPlasterTexture(),
    roughness: 0.92,
  });
  const buildings: InstanceData[] = [];
  const roofs: InstanceData[] = [];
  const roofEdges: InstanceData[] = [];
  const waterTanks: InstanceData[] = [];
  const tankLids: InstanceData[] = [];
  const windows: InstanceData[] = [];
  const windowFrames: InstanceData[] = [];
  const windowShutters: InstanceData[] = [];
  const doors: InstanceData[] = [];
  const signs: InstanceData[] = [];
  const balconies: InstanceData[] = [];
  const balconyFrontRails: InstanceData[] = [];
  const balconySideRails: InstanceData[] = [];
  const rooftopRooms: InstanceData[] = [];
  const antennas: InstanceData[] = [];
  const shopAwnings: InstanceData[] = [];
  const awningStripes: InstanceData[] = [];
  const shopShutters: InstanceData[] = [];
  const shutterLines: InstanceData[] = [];
  const ledges: InstanceData[] = [];
  const drainPipes: InstanceData[] = [];
  const acUnits: InstanceData[] = [];

  for (let index = 0; index < 17; index++) {
    for (const side of [-1, 1] as const) {
      const width = 8.5 + (index % 3) * 1.2;
      const height = 8 + (index % 4) * 1.8;
      const depth = 18 + (index % 3) * 3.2;
      const x = side * (19.5 + (index % 2) * 2.1);
      const z = -10 - index * 27.5 + (side < 0 ? 0 : -5);
      const color = buildingColors[(index * 2 + (side > 0 ? 1 : 0)) % buildingColors.length];
      const faceX = x - side * (width / 2);

      buildings.push(
        makeInstance(
          new THREE.Vector3(x, height / 2, z),
          new THREE.Vector3(width, height, depth),
          color,
        ),
      );
      roofs.push(
        makeInstance(
          new THREE.Vector3(x, height + 0.13, z),
          new THREE.Vector3(width + 0.7, 0.26, depth + 0.7),
          0xd89078,
        ),
      );
      if (index % 3 === 0) {
        waterTanks.push(
          makeInstance(
            new THREE.Vector3(x, height + 1.0, z + depth * 0.18),
            new THREE.Vector3(1.05, 1.35, 1.05),
            0x5c7470,
          ),
        );
        tankLids.push(
          makeInstance(
            new THREE.Vector3(x, height + 1.72, z + depth * 0.18),
            new THREE.Vector3(1.12, 0.16, 1.12),
            0xa2a28a,
          ),
        );
      }

      const edgeColor = 0xf2bc94;
      roofEdges.push(
        makeInstance(
          new THREE.Vector3(x, height + 0.48, z - depth / 2),
          new THREE.Vector3(width + 0.5, 0.48, 0.22),
          edgeColor,
        ),
        makeInstance(
          new THREE.Vector3(x, height + 0.48, z + depth / 2),
          new THREE.Vector3(width + 0.5, 0.48, 0.22),
          edgeColor,
        ),
        makeInstance(
          new THREE.Vector3(x - width / 2, height + 0.48, z),
          new THREE.Vector3(0.22, 0.48, depth),
          edgeColor,
        ),
        makeInstance(
          new THREE.Vector3(x + width / 2, height + 0.48, z),
          new THREE.Vector3(0.22, 0.48, depth),
          edgeColor,
        ),
      );

      if (index % 4 === 1) {
        rooftopRooms.push(
          makeInstance(
            new THREE.Vector3(x + side * width * 0.2, height + 1.15, z - depth * 0.16),
            new THREE.Vector3(2.8, 2.3, 3.2),
            0xe9a889,
          ),
        );
        antennas.push(
          makeInstance(
            new THREE.Vector3(x - side * width * 0.24, height + 1.9, z + depth * 0.22),
            new THREE.Vector3(0.08, 2.1, 0.08),
            0x665c52,
          ),
        );
      }

      if (index % 2 === 0) {
        for (const shopSide of [-1, 1]) {
          const shopZ = z + shopSide * depth * 0.22;
          const awningX = faceX - side * 0.58;
          const shopColor = (index + (shopSide > 0 ? 1 : 0)) % 3;
          shopAwnings.push(
            makeInstance(
              new THREE.Vector3(awningX, 2.75, shopZ),
              new THREE.Vector3(1.1, 0.18, 2.9),
              [0x1f8a4c, 0xd8402f, 0xf2b632][shopColor],
            ),
          );
          shopShutters.push(
            makeInstance(
              new THREE.Vector3(faceX - side * 0.11, 1.15, shopZ),
              new THREE.Vector3(0.16, 1.35, 1.85),
              0x6f584a,
            ),
          );
          for (let stripe = 0; stripe < 5; stripe++) {
            shutterLines.push(
              makeInstance(
                new THREE.Vector3(faceX - side * 0.2, 0.62 + stripe * 0.22, shopZ),
                new THREE.Vector3(0.045, 0.045, 1.82),
                stripe % 2 === 0 ? 0xb18a6b : 0x4c4942,
              ),
            );
          }
          for (let stripe = 0; stripe < 5; stripe++) {
            awningStripes.push(
              makeInstance(
                new THREE.Vector3(
                  awningX - side * 0.51,
                  2.75,
                  shopZ - 1.16 + stripe * 0.58,
                ),
                new THREE.Vector3(0.08, 0.2, 0.24),
                stripe % 2 === 0 ? 0xffe6c6 : 0xf2b632,
              ),
            );
          }
        }
      }

      const floors = Math.floor((height - 2.6) / 2.2);
      const windowCount = Math.max(2, Math.floor(depth / 3.2));
      for (let floor = 0; floor < floors; floor++) {
        const y = 2.05 + floor * 2.2;
        for (let column = 0; column < windowCount; column++) {
          const windowZ = z - depth / 2 + 2 + column * ((depth - 4) / Math.max(1, windowCount - 1));
          const lit = (index + column + floor + (side > 0 ? 1 : 0)) % 5 === 0;
          windows.push(
            makeInstance(
              new THREE.Vector3(faceX - side * 0.09, y, windowZ),
              new THREE.Vector3(0.11, 0.92, 0.72),
              lit ? 0xffcd76 : 0x37616a,
            ),
          );
          const frameX = faceX - side * 0.17;
          windowFrames.push(
            makeInstance(
              new THREE.Vector3(frameX, y - 0.5, windowZ),
              new THREE.Vector3(0.08, 0.08, 0.86),
              0xf0c7a6,
            ),
            makeInstance(
              new THREE.Vector3(frameX, y + 0.5, windowZ),
              new THREE.Vector3(0.08, 0.08, 0.86),
              0xf0c7a6,
            ),
            makeInstance(
              new THREE.Vector3(frameX, y, windowZ - 0.39),
              new THREE.Vector3(0.08, 1.08, 0.08),
              0xf0c7a6,
            ),
            makeInstance(
              new THREE.Vector3(frameX, y, windowZ + 0.39),
              new THREE.Vector3(0.08, 1.08, 0.08),
              0xf0c7a6,
            ),
          );
          if ((index + floor + column) % 4 === 0) {
            for (const shutterSide of [-1, 1]) {
              windowShutters.push(
                makeInstance(
                  new THREE.Vector3(frameX - side * 0.02, y, windowZ + shutterSide * 0.33),
                  new THREE.Vector3(0.08, 0.84, 0.12),
                  0x9a6b55,
                ),
              );
            }
          }
        }

        if ((index + floor) % 3 === 0) {
          const balconyZ = z + (index % 2 === 0 ? -depth * 0.2 : depth * 0.2);
          balconies.push(
            makeInstance(
              new THREE.Vector3(faceX - side * 0.48, y - 0.2, balconyZ),
              new THREE.Vector3(0.95, 0.14, 1.45),
              0xe7a37f,
            ),
          );
          balconyFrontRails.push(
            makeInstance(
              new THREE.Vector3(faceX - side * 1.0, y + 0.12, balconyZ),
              new THREE.Vector3(0.08, 0.48, 1.45),
              0xf4ca9e,
            ),
          );
          for (const offset of [-0.68, 0.68]) {
            balconySideRails.push(
              makeInstance(
                new THREE.Vector3(faceX - side * 0.54, y + 0.12, balconyZ + offset),
                new THREE.Vector3(0.92, 0.48, 0.08),
                0xf4ca9e,
              ),
            );
          }
        }

        if ((index + floor) % 2 === 0) {
          ledges.push(
            makeInstance(
              new THREE.Vector3(faceX - side * 0.14, y + 1.12, z),
              new THREE.Vector3(0.16, 0.1, depth + 0.24),
              0xe7c2a5,
            ),
          );
        }
      }

      if (index % 3 === 1) {
        drainPipes.push(
          makeInstance(
            new THREE.Vector3(faceX - side * 0.2, height / 2, z + depth * 0.41),
            new THREE.Vector3(1, height, 1),
            0x8b6a58,
          ),
        );
      }
      if (index % 3 === 0) {
        acUnits.push(
          makeInstance(
            new THREE.Vector3(faceX - side * 0.19, 2.35, z - depth * 0.31),
            new THREE.Vector3(0.42, 0.38, 0.58),
            0xd2c7b5,
          ),
        );
      }

      doors.push(
        makeInstance(
          new THREE.Vector3(faceX - side * 0.1, 1.05, z),
          new THREE.Vector3(0.18, 2.1, 1.1),
          0x754b3d,
        ),
      );

      if (index % 2 === 0) {
        signs.push(
          makeInstance(
            new THREE.Vector3(faceX - side * 0.16, height * 0.62, z - depth * 0.27),
            new THREE.Vector3(0.2, 0.62, 1.65),
            index % 4 === 0 ? 0x1f8a78 : 0xf2b632,
          ),
        );
      }
    }
  }

  addInstances(group, facadeGeo, facadeMat, buildings, true);
  addInstances(
    group,
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 }),
    roofs,
    true,
  );
  addInstances(
    group,
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }),
    roofEdges,
    true,
  );
  addInstances(
    group,
    new THREE.CylinderGeometry(0.5, 0.55, 1, 8),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }),
    waterTanks,
  );
  addInstances(
    group,
    new THREE.CylinderGeometry(0.55, 0.55, 1, 8),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 }),
    tankLids,
  );

  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffb95e,
    emissiveIntensity: 0,
    roughness: 0.42,
  });
  addInstances(group, new THREE.BoxGeometry(1, 1, 1), windowMat, windows);
  addInstances(
    group,
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 }),
    windowFrames,
  );
  addInstances(
    group,
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 }),
    windowShutters,
  );
  addInstances(
    group,
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 }),
    doors,
  );
  addInstances(
    group,
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }),
    signs,
  );
  addInstances(
    group,
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }),
    balconies,
  );
  const railMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
  addInstances(group, new THREE.BoxGeometry(1, 1, 1), railMat, balconyFrontRails);
  addInstances(group, new THREE.BoxGeometry(1, 1, 1), railMat, balconySideRails);
  addInstances(
    group,
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 }),
    rooftopRooms,
    true,
  );
  addInstances(
    group,
    new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }),
    antennas,
  );
  addInstances(
    group,
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }),
    shopAwnings,
  );
  addInstances(
    group,
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }),
    awningStripes,
  );
  addInstances(
    group,
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }),
    shopShutters,
  );
  addInstances(
    group,
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 }),
    shutterLines,
  );
  addInstances(
    group,
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }),
    ledges,
  );
  addInstances(
    group,
    new THREE.CylinderGeometry(0.055, 0.065, 1, 6),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 }),
    drainPipes,
  );
  addInstances(
    group,
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 }),
    acUnits,
  );

  const palmCount = tier.name === "lite" ? 6 : tier.name === "mobile" ? 8 : 12;
  const palmPositions = Array.from({ length: palmCount }, (_, index) => ({
    side: index % 2 === 0 ? -1 : 1,
    x: (index % 2 === 0 ? -1 : 1) * (15.2 + (index % 3) * 0.6),
    z: -14 - index * (460 / Math.max(1, palmCount - 1)),
    height: 5 + (index % 4) * 0.65,
  }));
  const palmTrunks: InstanceData[] = [];
  const palmRings: InstanceData[] = [];
  const palmLeaves: InstanceData[] = [];
  const palmLeafPoses: Array<{
    position: THREE.Vector3;
    scale: THREE.Vector3;
    angle: number;
    phase: number;
  }> = [];
  const palmLeafDummy = new THREE.Object3D();
  const trunkGeo = new THREE.CylinderGeometry(0.26, 0.4, 1, 7, 2);
  const leafGeo = new THREE.ConeGeometry(0.22, 1, 5);
  const ringGeo = new THREE.CylinderGeometry(0.31, 0.31, 0.065, 7);
  for (const palm of palmPositions) {
    palmTrunks.push(
      makeInstance(
        new THREE.Vector3(palm.x, palm.height / 2, palm.z),
        new THREE.Vector3(1, palm.height, 1),
        0x8c694d,
        0,
        palm.side * 0.035,
      ),
    );
    for (const ringY of [0.2, 0.48, 0.74]) {
      palmRings.push(
        makeInstance(
          new THREE.Vector3(palm.x, palm.height * ringY, palm.z),
          new THREE.Vector3(1, 1, 1),
          0x6f5140,
          0,
          palm.side * 0.035,
        ),
      );
    }
    for (let leaf = 0; leaf < 7; leaf++) {
      const angle = (leaf / 7) * Math.PI * 2;
      const position = new THREE.Vector3(palm.x, palm.height, palm.z);
      const scale = new THREE.Vector3(0.9, 2.7 + (palm.height - 5) * 0.18, 1);
      palmLeafPoses.push({ position, scale, angle, phase: palmLeaves.length * 0.37 });
      palmLeaves.push(
        makeInstance(
          position,
          scale,
          leaf % 3 === 0 ? 0x287a4b : 0x1f8a4c,
          angle,
          0.9,
        ),
      );
    }
  }
  addInstances(
    group,
    trunkGeo,
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 }),
    palmTrunks,
    true,
  );
  const palmLeafInstances = addInstances(
    group,
    leafGeo,
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, side: THREE.DoubleSide }),
    palmLeaves,
  );

  addInstances(
    group,
    ringGeo,
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }),
    palmRings,
  );
  const plantPots: InstanceData[] = [];
  const plantLeaves: InstanceData[] = [];
  const shrubs: InstanceData[] = [];
  const plantCount = tier.name === "lite" ? 10 : tier.name === "mobile" ? 14 : 18;
  for (let index = 0; index < plantCount; index++) {
    const side = index % 2 === 0 ? -1 : 1;
    const x = side * (11.4 + (index % 3) * 0.48);
    const z = -26 - index * (408 / Math.max(1, plantCount - 1));
    plantPots.push(
      makeInstance(
        new THREE.Vector3(x, 0.32, z),
        new THREE.Vector3(0.68, 0.64, 0.68),
        index % 3 === 0 ? 0xb96e50 : 0xd18c66,
      ),
    );
    for (let leaf = 0; leaf < 5; leaf++) {
      const angle = (leaf / 5) * Math.PI * 2;
      plantLeaves.push(
        makeInstance(
          new THREE.Vector3(
            x + Math.cos(angle) * 0.14,
            0.83 + (leaf % 2) * 0.12,
            z + Math.sin(angle) * 0.14,
          ),
          new THREE.Vector3(0.36, 0.78, 0.36),
          leaf % 2 === 0 ? 0x287a4b : 0x1f8a4c,
          angle,
          0.42,
        ),
      );
    }
    if (index % 3 === 0) {
      shrubs.push(
        makeInstance(
          new THREE.Vector3(side * 14.2, 0.75, z - 10),
          new THREE.Vector3(1.4, 1.2, 1.4),
          0x2d764b,
        ),
      );
    }
  }
  addInstances(
    group,
    new THREE.CylinderGeometry(0.42, 0.3, 0.64, 8),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 }),
    plantPots,
  );
  addInstances(
    group,
    new THREE.ConeGeometry(0.22, 1, 5),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 }),
    plantLeaves,
  );
  addInstances(
    group,
    new THREE.SphereGeometry(0.5, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }),
    shrubs,
  );

  const poleGeo = new THREE.CylinderGeometry(0.12, 0.2, 1, 7);
  const poleInstances: InstanceData[] = [];
  const crossbars: InstanceData[] = [];
  for (let index = 0; index < 12; index++) {
    const z = -12 - index * 39;
    for (const side of [-1, 1]) {
      const x = side * 12.8;
      poleInstances.push(
        makeInstance(
          new THREE.Vector3(x, 5.2, z),
          new THREE.Vector3(1, 10.4, 1),
          0x51483e,
        ),
      );
      crossbars.push(
        makeInstance(new THREE.Vector3(x, 10.35, z), new THREE.Vector3(0.14, 0.14, 2.2), 0x51483e),
      );
    }
  }
  addInstances(
    group,
    poleGeo,
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }),
    poleInstances,
    true,
  );
  addInstances(
    group,
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0x51483e, roughness: 0.9 }),
    crossbars,
  );

  const wireMaterial = new THREE.LineBasicMaterial({ color: 0x3f4544, transparent: true, opacity: 0.88 });
  const wirePoints: Array<{ geometry: THREE.BufferGeometry; y: number; phase: number }> = [];
  for (let segment = 0; segment < 11; segment++) {
    const z1 = 30 - segment * 39;
    const z2 = z1 - 39;
    for (const side of [-1, 1]) {
      for (let line = 0; line < 2; line++) {
        const x = side * (12.45 + line * 0.38);
        const midY = 9.9 - line * 0.35;
        const geometry = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(x, midY + 0.2, z1),
          new THREE.Vector3(x + side * 0.18, midY - 0.18, (z1 + z2) / 2),
          new THREE.Vector3(x, midY + 0.2, z2),
        ]);
        group.add(new THREE.Line(geometry, wireMaterial));
        wirePoints.push({ geometry, y: midY - 0.18, phase: segment + side + line });
      }
    }
  }

  const minaretMaterial = new THREE.MeshStandardMaterial({ color: 0xf0c7a6, roughness: 0.82 });
  for (const x of [-31, 31]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.72, 13, 8), minaretMaterial);
    tower.position.set(x, 6.5, -438);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.82, 2.5, 8), minaretMaterial);
    cap.position.set(x, 14.25, -438);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.63, 0.63, 0.35, 8), minaretMaterial);
    crown.position.set(x, 11.7, -438);
    group.add(tower, cap, crown);
  }

  return {
    update: (time, nightMix) => {
      windowMat.emissiveIntensity = nightMix * 0.85;
      palmLeafPoses.forEach((pose, index) => {
        palmLeafDummy.position.copy(pose.position);
        palmLeafDummy.scale.copy(pose.scale);
        palmLeafDummy.rotation.set(
          0,
          pose.angle,
          0.9 + Math.sin(time * 0.55 + pose.phase) * 0.05,
        );
        palmLeafDummy.updateMatrix();
        palmLeafInstances.setMatrixAt(index, palmLeafDummy.matrix);
      });
      palmLeafInstances.instanceMatrix.needsUpdate = true;

      for (const wire of wirePoints) {
        const positions = wire.geometry.getAttribute("position") as THREE.BufferAttribute;
        positions.setY(1, wire.y + Math.sin(time * 0.85 + wire.phase) * 0.08);
        positions.needsUpdate = true;
        wire.geometry.computeBoundingSphere();
      }
    },
  };
}
