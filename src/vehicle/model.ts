import * as THREE from 'three';

export interface CarModel {
  group: THREE.Group;
  body: THREE.Group;
  wheels: Array<{ pivot: THREE.Group; spin: THREE.Group; front: boolean; x: number; z: number }>;
  brakeLightMaterial: THREE.MeshStandardMaterial;
  reverseLightMaterial: THREE.MeshStandardMaterial;
  paintMaterial: THREE.MeshPhysicalMaterial;
}

function box(
  parent: THREE.Object3D,
  w: number, h: number, d: number,
  x: number, y: number, z: number,
  material: THREE.Material,
) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

// Alpen G Offroad: white boxy luxury off-roader in the shape Ilyan picked.
// Fictional name, no badge. Front of car is local +Z.
export function createAlpenG(shadows: boolean): CarModel {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const paint = new THREE.MeshPhysicalMaterial({
    color: 0xe9e6dd, roughness: 0.42, metalness: 0.12,
    clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.9,
  });
  const blackTrim = new THREE.MeshStandardMaterial({ color: 0x1b1f21, roughness: 0.78 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x0a0f14, roughness: 0.08, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.8, transparent: true, opacity: 0.9,
  });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xb9bec2, roughness: 0.28, metalness: 0.9 });
  const tyreMat = new THREE.MeshStandardMaterial({ color: 0x141719, roughness: 0.95 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x2a2e30, roughness: 0.42, metalness: 0.72 });

  // Main shell: upright, flat-sided, flat roof.
  box(body, 2.02, 0.78, 4.72, 0, 0.98, 0, paint); // lower body
  box(body, 1.96, 0.34, 1.5, 0, 1.48, 1.58, paint); // hood block
  box(body, 1.9, 0.98, 3.05, 0, 1.86, -0.62, paint); // cabin shell
  box(body, 1.94, 0.13, 3.14, 0, 2.4, -0.62, paint); // roof
  box(body, 1.7, 0.06, 1.15, 0, 2.48, -0.45, glass); // sunroof

  // Dark interior tub + seats/headrests visible through tinted glass.
  const interior = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.92 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x3a332b, roughness: 0.85 });
  box(body, 1.72, 0.72, 2.9, 0, 1.78, -0.62, interior);
  for (const sx of [-0.45, 0.45]) {
    box(body, 0.62, 0.72, 0.18, sx, 1.86, 0.28, seatMat);
    box(body, 0.34, 0.3, 0.14, sx, 2.32, 0.24, seatMat);
    box(body, 0.62, 0.66, 0.18, sx, 1.84, -1.35, seatMat);
    box(body, 0.34, 0.28, 0.14, sx, 2.28, -1.39, seatMat);
  }
  box(body, 1.6, 0.16, 0.5, 0, 1.62, 0.78, interior); // dashboard
  // Rear wiper + defroster lines on rear window.
  const wiper = box(body, 0.05, 0.55, 0.03, 0.35, 1.82, -2.2, blackTrim);
  wiper.rotation.z = 0.5;
  for (let i = 0; i < 5; i++) box(body, 1.6, 0.015, 0.02, 0, 1.68 + i * 0.13, -2.2,
    new THREE.MeshStandardMaterial({ color: 0x5a4a33, roughness: 0.6 }));

  // Glasshouse insets.
  const windshield = box(body, 1.78, 0.86, 0.06, 0, 1.92, 0.98, glass);
  windshield.rotation.x = -0.32;
  box(body, 1.78, 0.72, 0.06, 0, 1.94, -2.16, glass); // rear window
  for (const side of [-1, 1]) {
    box(body, 0.05, 0.68, 2.82, side * 0.96, 1.95, -0.62, glass);
    // Pillars over the glass.
    for (const pz of [0.78, -0.18, -1.18, -2.05]) {
      box(body, 0.07, 0.82, 0.14, side * 0.97, 1.92, pz, paint);
    }
    // Door seams, handles, side trim strip, running board.
    for (const dz of [0.62, -0.72]) box(body, 0.03, 0.72, 0.035, side * 1.02, 1.02, dz, blackTrim);
    for (const hz of [0.28, -1.06]) box(body, 0.05, 0.07, 0.34, side * 1.03, 1.3, hz, blackTrim);
    box(body, 0.04, 0.1, 4.35, side * 1.02, 1.08, -0.05, blackTrim);
    box(body, 0.3, 0.09, 2.5, side * 1.08, 0.52, -0.1, blackTrim);
    // Mirrors.
    box(body, 0.1, 0.08, 0.28, side * 1.08, 1.78, 0.82, blackTrim);
    box(body, 0.16, 0.34, 0.24, side * 1.18, 1.82, 0.82, paint);
    // Roof rails.
    box(body, 0.09, 0.09, 2.8, side * 0.78, 2.53, -0.62, blackTrim);
    // Indicators on front fenders.
    const indicator = box(body, 0.05, 0.14, 0.3, side * 1.02, 1.42, 2.05,
      new THREE.MeshStandardMaterial({ color: 0xd98a2b, emissive: 0xb96a14, emissiveIntensity: 0.7 }));
    void indicator;
  }

  // Front face: grille with vertical slats, round headlights, bumper.
  box(body, 1.5, 0.62, 0.1, 0, 1.12, 2.38, blackTrim);
  for (let i = -3; i <= 3; i++) box(body, 0.09, 0.54, 0.05, i * 0.19, 1.12, 2.44, chrome);
  box(body, 2.08, 0.44, 0.3, 0, 0.58, 2.42, blackTrim);
  box(body, 1.2, 0.2, 0.06, 0, 0.52, 2.58, chrome); // skid plate hint
  for (const side of [-1, 1]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 12, 32), chrome);
    ring.position.set(side * 0.78, 1.24, 2.42);
    body.add(ring);
    const lamp = new THREE.Mesh(
      new THREE.CircleGeometry(0.21, 32),
      new THREE.MeshStandardMaterial({ color: 0xfff3d4, emissive: 0xffe2a8, emissiveIntensity: 2.6 }),
    );
    lamp.position.set(side * 0.78, 1.24, 2.43);
    body.add(lamp);
    const spot = new THREE.SpotLight(0xffe8bd, 55, 55, 0.42, 0.55, 1.6);
    spot.position.set(side * 0.78, 1.24, 2.45);
    spot.target.position.set(side * 1.4, 0.2, 26);
    body.add(spot, spot.target);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(1.9, 15, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffe8bd, transparent: true, opacity: 0.055, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    );
    cone.rotation.x = -Math.PI / 2 - 0.045;
    cone.position.set(side * 0.78, 1.05, 9.6);
    body.add(cone);
    // Fog lamp in bumper.
    const fog = new THREE.Mesh(
      new THREE.CircleGeometry(0.11, 20),
      new THREE.MeshStandardMaterial({ color: 0xfff3d4, emissive: 0xffdf9e, emissiveIntensity: 1.6 }),
    );
    fog.position.set(side * 0.72, 0.62, 2.58);
    body.add(fog);
  }

  // Rear: bumper, tail lights, spare wheel with cover ring, exhausts.
  box(body, 2.08, 0.44, 0.3, 0, 0.58, -2.42, blackTrim);
  const brakeLightMaterial = new THREE.MeshStandardMaterial({
    color: 0x7e1a20, emissive: 0xb3232a, emissiveIntensity: 0.9,
  });
  const reverseLightMaterial = new THREE.MeshStandardMaterial({
    color: 0xd8dde0, emissive: 0xffffff, emissiveIntensity: 0.15,
  });
  for (const side of [-1, 1]) {
    box(body, 0.46, 0.2, 0.06, side * 0.74, 1.18, -2.39, brakeLightMaterial);
    box(body, 0.2, 0.12, 0.06, side * 0.74, 0.94, -2.39, reverseLightMaterial);
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 14), chrome);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(side * 0.68, 0.38, -2.58);
    body.add(exhaust);
  }
  const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.3, 36), tyreMat);
  spare.rotation.x = Math.PI / 2;
  spare.position.set(0, 1.42, -2.56);
  body.add(spare);
  const spareCover = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.32, 36), paint);
  spareCover.rotation.x = Math.PI / 2;
  spareCover.position.set(0, 1.42, -2.57);
  body.add(spareCover);
  const spareRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 10, 40), chrome);
  spareRing.position.set(0, 1.42, -2.74);
  body.add(spareRing);

  for (const side of [-1, 1]) {
    box(body, 0.22, 0.5, 1.7, side * 1.0, 1.12, 1.58, paint); // front haunch
    box(body, 0.22, 0.5, 1.7, side * 1.0, 1.12, -1.58, paint); // rear haunch
  }
  // Black wheel-arch flares.
  for (const side of [-1, 1]) {
    for (const wz of [1.58, -1.58]) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.12, 10, 24, Math.PI), blackTrim);
      arch.position.set(side * 1.01, 0.52, wz);
      arch.rotation.y = Math.PI / 2;
      body.add(arch);
    }
  }

  // Wheels: all-terrain tyre, tread blocks, 5-spoke rim.
  const wheels: CarModel['wheels'] = [];
  const treadGeometry = new THREE.BoxGeometry(0.36, 0.09, 0.16);
  for (const [x, z, front] of [[-1.02, 1.58, true], [1.02, 1.58, true], [-1.02, -1.58, false], [1.02, -1.58, false]] as const) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.52, z);
    const spin = new THREE.Group();
    pivot.add(spin);
    const tyre = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.38, 36), tyreMat);
    tyre.rotation.z = Math.PI / 2;
    spin.add(tyre);
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * Math.PI * 2;
      const tread = new THREE.Mesh(treadGeometry, tyreMat);
      tread.position.set(0, Math.sin(angle) * 0.52, Math.cos(angle) * 0.52);
      tread.rotation.x = -angle;
      spin.add(tread);
    }
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.4, 24), rimMat);
    rim.rotation.z = Math.PI / 2;
    spin.add(rim);
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const spoke = box(spin, 0.38, 0.42, 0.1, 0, 0, 0, chrome);
      spoke.rotation.x = angle;
      spoke.position.set(0, Math.sin(angle) * 0.1, Math.cos(angle) * 0.1);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.4, 16), chrome);
    hub.rotation.z = Math.PI / 2;
    spin.add(hub);
    group.add(pivot);
    wheels.push({ pivot, spin, front, x, z });
  }

  group.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.castShadow = shadows;
      object.receiveShadow = false;
    }
  });

  return { group, body, wheels, brakeLightMaterial, reverseLightMaterial, paintMaterial: paint };
}
