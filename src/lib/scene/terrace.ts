import gsap from "gsap";
import * as THREE from "three";
import { site } from "@/config/site";
import type { BoardFrame } from "./boards";
import { createHassaanCharacter } from "./hassaan";
import { createHelloCloud, type HelloCloudHandle } from "./helloCloud";

const HOST_SCALE = 1.25;
/** Turned a little, so the camera can walk past him afterwards. */
const HOST_YAW = 0.22;

export interface TerraceHandle {
  pulseLamps: () => void;
  /** Where the camera stops to meet the Hassaan figure; null without him. */
  hostFrame: BoardFrame | null;
  setHostVisible: (visible: boolean) => void;
  updateHost: (greeting: boolean, time: number, dt: number) => void;
  dispose: () => void;
}

export function createHostAndTerrace(scene: THREE.Scene, castShadow: boolean): TerraceHandle {
  const group = new THREE.Group();
  scene.add(group);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  let hostFrame: BoardFrame | null = null;
  const hostGroup = new THREE.Group();
  let cloud: HelloCloudHandle | null = null;
  let hostCharacter: ReturnType<typeof createHassaanCharacter> | null = null;
  if (site.showHost) {
    hostGroup.name = "hassaan3d";
    hostGroup.position.set(-1.6, 0, -30);
    hostGroup.rotation.y = HOST_YAW;
    hostGroup.scale.setScalar(HOST_SCALE);

    hostCharacter = createHassaanCharacter(castShadow);
    hostGroup.add(hostCharacter.group);

    cloud = createHelloCloud();
    hostGroup.add(cloud.mesh);
    group.add(hostGroup);

    const height = (cloud.top + 0.05) * HOST_SCALE;
    hostFrame = {
      beat: "hello",
      center: new THREE.Vector3(-1.6, height / 2, -30),
      normal: new THREE.Vector3(Math.sin(HOST_YAW), 0, Math.cos(HOST_YAW)),
      width: cloud.width * HOST_SCALE,
      height,
    };
  }

  // 2. Chai stall terrace at the end of the road.
  const terraceGroup = new THREE.Group();
  terraceGroup.position.set(0, 0, -420);
  group.add(terraceGroup);

  const deckGeo = new THREE.CylinderGeometry(14, 14.4, 0.25, 36);
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x46525e, roughness: 0.75 });
  const wallGeo = new THREE.TorusGeometry(13.8, 0.22, 10, 48, Math.PI * 1.35);
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x2b303c, roughness: 0.55 });
  geometries.push(deckGeo, wallGeo);
  materials.push(deckMat, wallMat);

  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.y = -0.11;
  deck.receiveShadow = true;
  terraceGroup.add(deck);

  const lowWall = new THREE.Mesh(wallGeo, wallMat);
  lowWall.rotation.x = Math.PI / 2;
  lowWall.rotation.z = Math.PI * 0.825;
  lowWall.position.y = 0.38;
  terraceGroup.add(lowWall);

  // Warm terrace lamps that pulse once when contact form sends
  const lampPostGeo = new THREE.CylinderGeometry(0.05, 0.07, 1.4, 8);
  const lampBulbGeo = new THREE.SphereGeometry(0.14, 12, 10);
  const lampPostMat = new THREE.MeshStandardMaterial({ color: 0x2a2e38, roughness: 0.5 });
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xffc98a,
    emissive: new THREE.Color(0xffc98a),
    emissiveIntensity: 1.5,
  });
  geometries.push(lampPostGeo, lampBulbGeo);
  materials.push(lampPostMat, lampBulbMat);

  for (let i = 0; i < 6; i++) {
    const a = -Math.PI * 0.85 + (i / 5) * Math.PI * 0.7 - Math.PI * 0.1;
    const x = Math.cos(a) * 11.5;
    const z = Math.sin(a) * 11.5;

    const post = new THREE.Mesh(lampPostGeo, lampPostMat);
    post.position.set(x, 0.7, z);
    terraceGroup.add(post);

    const bulb = new THREE.Mesh(lampBulbGeo, lampBulbMat);
    bulb.position.set(x, 1.48, z);
    terraceGroup.add(bulb);
  }

  const pulseLamps = () => {
    gsap
      .timeline()
      .to(lampBulbMat, { emissiveIntensity: 4.0, duration: 0.25, ease: "power2.out" })
      .to(lampBulbMat, { emissiveIntensity: 1.5, duration: 0.8, ease: "power2.inOut" });
  };

  return {
    hostFrame,
    setHostVisible: (visible) => {
      hostGroup.visible = visible;
    },
    pulseLamps,
    updateHost: (greeting, time, dt) => {
      hostCharacter?.update(greeting, time, dt);
      cloud?.update(greeting, dt);
    },
    dispose: () => {
      cloud?.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
