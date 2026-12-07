import * as THREE from 'three';

function enableShadows(obj) {
  obj.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  return obj;
}

/**
 * -1F Healing Subterranean Critter: 荧光蜗牛 (Glow Snail)
 * Soft cream body, cute bobbing eyestalks, and a glowing spiral-ribbed bioluminescent shell
 * in honey-amber or seafoam-jade (strictly zero purple/neon).
 */
export function createGlowSnail(mats, variant = 0) {
  const root = new THREE.Group();
  const pivot = new THREE.Group();
  root.add(pivot);

  const isAmber = variant % 2 === 0;
  const shellMat = (isAmber ? mats.mushroomCapAmber : mats.mushroomCapJade).clone();

  // Soft plump snail foot/body
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.34, 5, 8), mats.shroomBody);
  body.rotation.x = Math.PI / 2;
  body.scale.set(1.0, 1.0, 0.78);
  body.position.set(0, 0.1, 0.04);
  pivot.add(body);

  // Cute upward neck + head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 7), mats.shroomBody);
  head.position.set(0, 0.16, 0.25);
  pivot.add(head);

  // Two cute bobbing eyestalk antennae
  const stalks = [];
  for (const sx of [-1, 1]) {
    const stalkGroup = new THREE.Group();
    stalkGroup.position.set(sx * 0.055, 0.23, 0.29);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.16, 5), mats.shroomBody);
    stem.position.y = 0.08;
    stem.rotation.z = -sx * 0.22;
    stem.rotation.x = 0.24;
    stalkGroup.add(stem);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), mats.eyeDark);
    eye.position.set(sx * 0.02, 0.16, 0.04);
    stalkGroup.add(eye);

    pivot.add(stalkGroup);
    stalks.push(stalkGroup);
  }

  // Coiled glowing spiral shell (layered rounded whorls)
  const shellGroup = new THREE.Group();
  shellGroup.position.set(0, 0.24, -0.06);
  shellGroup.rotation.z = 0.12;

  const mainWhorl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 1), shellMat);
  mainWhorl.scale.set(0.86, 1.05, 1.08);
  shellGroup.add(mainWhorl);

  for (const sx of [-1, 1]) {
    const spiral = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.045, 6, 10), mats.mushroomSpot);
    spiral.rotation.y = Math.PI / 2;
    spiral.position.set(sx * 0.16, 0.01, -0.02);
    shellGroup.add(spiral);
  }
  pivot.add(shellGroup);

  // Generous invisible touch hitbox for joyful boop interaction
  const hit = new THREE.Mesh(
    new THREE.SphereGeometry(0.48, 6, 6),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 0.28;
  root.add(hit);

  root.userData.critter = {
    kind: 'glow_snail',
    name: '荧光蜗牛',
    yieldResource: 'mushroom',
    pivot,
    shellMat,
    baseEmissive: isAmber ? 1.15 : 1.05,
    stalks,
    shellGroup,
  };

  return enableShadows(root);
}

/**
 * -1F Healing Subterranean Critter: 苔藓小甲虫 (Moss Beetle)
 * Plump rounded forest beetle with velvety mossy carapace, tiny button-mushroom & sprout on its back,
 * and cute stubby wiggling legs.
 */
export function createMossBeetle(mats, variant = 0) {
  const root = new THREE.Group();
  const pivot = new THREE.Group();
  root.add(pivot);

  // Dark warm chestnut underside & head
  const under = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.12, 8), mats.woodDark);
  under.scale.set(0.95, 1, 1.25);
  under.position.y = 0.12;
  pivot.add(under);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 7), mats.woodDark);
  head.position.set(0, 0.16, 0.28);
  pivot.add(head);

  // Bright cute dot eyes & tiny curved mandibles/antennae
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), mats.lanternGlow);
    eye.position.set(sx * 0.08, 0.2, 0.37);
    pivot.add(eye);

    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.11, 5), mats.woodPale);
    horn.position.set(sx * 0.06, 0.26, 0.36);
    horn.rotation.x = 0.55;
    horn.rotation.z = -sx * 0.25;
    pivot.add(horn);
  }

  // Velvety mossy dome carapace
  const shellGeo = new THREE.SphereGeometry(0.27, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.58);
  shellGeo.scale(0.98, 0.92, 1.28);
  const shell = new THREE.Mesh(shellGeo, mats.cavernMoss);
  shell.position.set(0, 0.16, -0.02);
  pivot.add(shell);

  // Cute tiny sprout or mini glowing mushroom riding on its mossy back!
  if (variant % 2 === 0) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.14, 5), mats.mushroomStem);
    stem.position.set(0.04, 0.44, -0.04);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.08, 7), mats.mushroomCapAmber);
    cap.position.set(0.04, 0.52, -0.04);
    pivot.add(stem, cap);
  } else {
    const sprout = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.15, 5), mats.bushDeep);
    sprout.position.set(-0.02, 0.44, -0.02);
    const leafL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 4), mats.cavernMossBright);
    leafL.position.set(-0.08, 0.52, -0.02);
    leafL.rotation.z = 0.9;
    const leafR = leafL.clone();
    leafR.position.x = 0.04;
    leafR.rotation.z = -0.9;
    pivot.add(sprout, leafL, leafR);
  }

  // 6 stubby little legs
  const legs = [];
  for (const sx of [-1, 1]) {
    for (const lz of [-0.14, 0.0, 0.14]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.07, 4, 5), mats.woodDark);
      leg.position.set(sx * 0.24, 0.08, lz);
      leg.rotation.z = sx * 0.55;
      pivot.add(leg);
      legs.push({ mesh: leg, side: sx, offset: lz * 12 });
    }
  }

  const hit = new THREE.Mesh(
    new THREE.SphereGeometry(0.48, 6, 6),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 0.26;
  root.add(hit);

  root.userData.critter = {
    kind: 'moss_beetle',
    name: '苔藓小甲虫',
    yieldResource: 'sap',
    pivot,
    legs,
  };

  return enableShadows(root);
}

/**
 * Animates slow cozy subterranean critters (Glow Snails & Moss Beetles).
 */
export function animateCritter(mesh, elapsed, dt, agent) {
  const c = mesh.userData.critter;
  if (!c) return;

  // Boop hop animation when clicked by the player
  let boopY = 0;
  let boopScale = 1;
  if (agent.boopAnim) {
    agent.boopAnim.elapsed += dt;
    const t = Math.min(1, agent.boopAnim.elapsed / agent.boopAnim.duration);
    boopY = Math.sin(t * Math.PI) * 0.36;
    boopScale = 1 + Math.sin(t * Math.PI) * 0.14;
    if (t >= 1) agent.boopAnim = null;
  }

  if (c.kind === 'glow_snail') {
    const glide = elapsed * 2.4 + agent.phase;
    c.pivot.position.y = boopY;
    c.pivot.scale.set(boopScale, boopScale * (1 + Math.sin(glide) * 0.03), boopScale * (1 - Math.sin(glide) * 0.05));
    c.shellGroup.rotation.x = Math.sin(glide * 0.7) * 0.06;
    c.shellMat.emissiveIntensity = c.baseEmissive * (0.85 + 0.28 * Math.sin(elapsed * 2.0 + agent.phase));
    for (let i = 0; i < c.stalks.length; i++) {
      c.stalks[i].rotation.x = Math.sin(elapsed * 2.8 + agent.phase + i) * 0.14;
    }
  } else {
    const scurry = elapsed * 10.5 + agent.phase;
    c.pivot.position.y = boopY + (agent.moving ? Math.abs(Math.sin(scurry)) * 0.045 : Math.sin(elapsed * 2.4 + agent.phase) * 0.015);
    c.pivot.rotation.z = agent.moving ? Math.sin(scurry) * 0.06 : 0;
    c.pivot.scale.setScalar(boopScale);
    for (const l of c.legs) {
      l.mesh.position.z = l.offset / 12 + (agent.moving ? Math.sin(scurry + l.offset) * 0.04 * l.side : 0);
    }
  }
}
