import * as THREE from "three";

export interface ArchesHandle {
  update: (eyeZ: number, dt: number, lightMix: number) => void;
}

export function createArchesAndLamps(scene: THREE.Scene): ArchesHandle {
  const group = new THREE.Group();
  scene.add(group);

  const poleGeo = new THREE.CylinderGeometry(0.065, 0.095, 1, 8);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x4c4942, roughness: 0.78 });
  const armMat = new THREE.MeshStandardMaterial({ color: 0x5c5144, roughness: 0.7 });
  const lanternGeo = new THREE.BoxGeometry(0.38, 0.52, 0.32);
  const lanternFrameMat = new THREE.MeshStandardMaterial({ color: 0x5c5144, roughness: 0.55 });
  const bulbGeo = new THREE.SphereGeometry(0.14, 10, 8);
  const bulbs: Array<{
    mesh: THREE.Mesh;
    halo: THREE.Sprite;
    light?: THREE.PointLight;
    z: number;
    intensity: number;
  }> = [];
  const lampZ = [-5, -12, -20, -30, -43, -58, -76, -98, -124, -152, -184, -218, -254, -292, -334, -378];

  const haloCanvas = document.createElement("canvas");
  haloCanvas.width = 64;
  haloCanvas.height = 64;
  const context = haloCanvas.getContext("2d");
  if (!context) throw new Error("Unable to create the street-lamp glow texture.");
  const gradient = context.createRadialGradient(32, 32, 2, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255, 202, 111, 0.72)");
  gradient.addColorStop(0.35, "rgba(255, 170, 81, 0.24)");
  gradient.addColorStop(1, "rgba(255, 151, 65, 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  const haloTexture = new THREE.CanvasTexture(haloCanvas);

  lampZ.forEach((z, index) => {
    const side = index % 2 === 0 ? -1 : 1;
    const x = side * 11.4;
    const lamp = new THREE.Group();
    lamp.position.set(x, 0, z);
    group.add(lamp);

    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.scale.y = 6.2;
    pole.position.y = 3.1;
    pole.castShadow = true;
    lamp.add(pole);

    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 5.45, 0),
      new THREE.Vector3(-side * 0.35, 5.95, 0),
      new THREE.Vector3(-side * 0.95, 6.22, 0),
      new THREE.Vector3(-side * 1.42, 6.05, 0),
    ]);
    lamp.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(armCurve, 12, 0.065, 6, false),
        armMat,
      ),
    );

    const lantern = new THREE.Mesh(lanternGeo, lanternFrameMat);
    lantern.position.set(-side * 1.42, 5.78, 0);
    lamp.add(lantern);
    const bulb = new THREE.Mesh(
      bulbGeo,
      new THREE.MeshStandardMaterial({
        color: 0xffc857,
        emissive: 0xffb447,
        emissiveIntensity: 0,
        roughness: 0.35,
      }),
    );
    bulb.position.set(-side * 1.42, 5.78, 0.08);
    lamp.add(bulb);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTexture,
        color: 0xffc36f,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    halo.scale.set(3.2, 3.2, 1);
    halo.position.set(-side * 1.42, 5.85, 0.1);
    lamp.add(halo);
    const light =
      index < 7
        ? new THREE.PointLight(0xffc857, 0, 18, 2)
        : undefined;
    if (light) {
      light.position.set(-side * 1.42, 5.78, 0.08);
      lamp.add(light);
    }
    bulbs.push({ mesh: bulb, halo, light, z, intensity: 0 });
  });

  return {
    update: (eyeZ, dt, lightMix) => {
      for (const bulb of bulbs) {
        const material = bulb.mesh.material as THREE.MeshStandardMaterial;
        const near = eyeZ <= bulb.z + (bulb.light ? 32 : 8);
        const target = near ? 2.4 * lightMix : 0;
        bulb.intensity += (target - bulb.intensity) * (1 - Math.exp(-4.5 * dt));
        material.emissiveIntensity = bulb.intensity;
        bulb.halo.material.opacity = Math.min(0.8, bulb.intensity * 0.25);
        if (bulb.light) bulb.light.intensity = bulb.intensity * 0.45;
      }
    },
  };
}
