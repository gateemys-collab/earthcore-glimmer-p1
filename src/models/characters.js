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

function createCarryBundle(mats, kind) {
  const bundle = new THREE.Group();
  if (kind === 'wood') {
    for (const [x, y] of [[-0.12, 0], [0.12, 0], [0, 0.16]]) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.56, 6), mats.bark);
      log.rotation.z = Math.PI / 2;
      log.position.set(0, y, x);
      bundle.add(log);
    }
  } else if (kind === 'sap') {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.34, 7), mats.amberGlass);
    jar.position.y = 0.14;
    bundle.add(jar);
  } else if (kind === 'crystal') {
    const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mats.crystalIce);
    prism.scale.set(0.75, 1.35, 0.75);
    prism.position.y = 0.24;
    bundle.add(prism);
  } else {
    // Glowing mushroom bundle
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.24, 6), mats.mushroomStem);
    stem.position.y = 0.1;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.2, 7), mats.mushroomCapJade);
    cap.position.y = 0.26;
    bundle.add(stem, cap);
  }
  bundle.visible = false;
  return bundle;
}

/**
 * 0F Resident: Q-style 1:1 head-to-body ratio Straw-Hat Artisan (戴草帽的小工匠)
 */
export function createSurfaceArtisan(mats, variant = 0) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const tunicMat = variant % 2 === 0 ? mats.tunicOchre : mats.tunicTeal;

  // Plump chibi torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.31, 0.44, 8), tunicMat);
  torso.position.y = 0.36;
  bodyPivot.add(torso);

  // Cute round head (1:1 head-to-body proportion)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 10, 9), mats.skinCream);
  head.position.y = 0.78;
  bodyPivot.add(head);

  // Expressive glossy dot eyes & warm blush cheeks
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), mats.eyeDark);
    eye.position.set(sx * 0.1, 0.8, 0.255);
    bodyPivot.add(eye);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.044, 6, 6), mats.cheekBlush);
    cheek.scale.set(1.2, 0.75, 0.5);
    cheek.position.set(sx * 0.165, 0.74, 0.235);
    bodyPivot.add(cheek);
  }

  // Woven wide-brim straw hat + sage ribbon
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.99, -0.02);
  hatGroup.rotation.x = -0.1;

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.5, 0.055, 10), mats.strawHat);
  hatGroup.add(brim);

  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.2, 9), mats.strawHat);
  crown.position.y = 0.12;
  hatGroup.add(crown);

  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.305, 0.06, 9), mats.hatRibbon);
  ribbon.position.y = 0.055;
  hatGroup.add(ribbon);
  bodyPivot.add(hatGroup);

  // Arms & legs with clear pivots for waddle & overhead carrying animation
  const armL = new THREE.Group();
  armL.position.set(-0.27, 0.5, 0);
  const armLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.16, 4, 6), tunicMat);
  armLMesh.position.y = -0.11;
  armL.add(armLMesh);
  bodyPivot.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.27, 0.5, 0);
  const armRMesh = armLMesh.clone();
  armR.add(armRMesh);
  bodyPivot.add(armR);

  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.12, 4, 6), mats.woodDark);
  legL.position.set(-0.12, 0.13, 0);
  bodyPivot.add(legL);

  const legR = legL.clone();
  legR.position.x = 0.12;
  bodyPivot.add(legR);

  // Overhead carried wood log bundle
  const carryBundle = createCarryBundle(mats, 'wood');
  carryBundle.position.set(0, 1.34, 0.04);
  bodyPivot.add(carryBundle);

  root.userData.rig = {
    bodyPivot,
    armL,
    armR,
    legL,
    legR,
    carryBundle,
    kind: 'artisan',
  };

  return enableShadows(root);
}

/**
 * -1F Resident: Q-style 1:1 Mushroom Spirit Resident (菌灵小居民)
 * Plump cream body, leaf scarf, adorable glowing mushroom umbrella cap on head!
 */
export function createShroomkin(mats, variant = 0) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const isAmber = variant % 2 === 1;

  // Plump soft cream body + head silhouette
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 9), mats.shroomBody);
  body.scale.set(0.96, 1.08, 0.94);
  body.position.y = 0.44;
  bodyPivot.add(body);

  // Cozy mossy leaf scarf around neck
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.06, 6, 10), mats.leafScarf);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.52;
  bodyPivot.add(scarf);

  // Expressive eyes & rosy cheeks
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 6), mats.eyeDark);
    eye.position.set(sx * 0.1, 0.63, 0.27);
    bodyPivot.add(eye);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), mats.cheekBlush);
    cheek.scale.set(1.2, 0.72, 0.5);
    cheek.position.set(sx * 0.17, 0.57, 0.25);
    bodyPivot.add(cheek);
  }

  // Adorable wide glowing mushroom umbrella cap on head
  const capGroup = new THREE.Group();
  capGroup.position.set(0, 0.82, 0);

  const capMat = (isAmber ? mats.mushroomCapAmber : mats.mushroomCapJade).clone();
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.42, 10), capMat);
  cap.position.y = 0.16;
  capGroup.add(cap);

  // Cream underside gills
  const gill = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.34, 0.06, 10), mats.mushroomStem);
  gill.position.y = -0.02;
  capGroup.add(gill);

  // Cute luminous polka dots on cap
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spot = new THREE.Mesh(new THREE.SphereGeometry(0.062, 6, 6), mats.mushroomSpot);
    spot.position.set(Math.cos(a) * 0.27, 0.14 + (i % 2) * 0.06, Math.sin(a) * 0.27);
    capGroup.add(spot);
  }
  bodyPivot.add(capGroup);

  // Stubby cute arms & feet
  const armL = new THREE.Group();
  armL.position.set(-0.28, 0.48, 0);
  const armLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.14, 4, 6), mats.shroomBody);
  armLMesh.position.y = -0.09;
  armL.add(armLMesh);
  bodyPivot.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.28, 0.48, 0);
  armR.add(armLMesh.clone());
  bodyPivot.add(armR);

  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.1, 4, 6), mats.woodDark);
  legL.position.set(-0.12, 0.12, 0);
  bodyPivot.add(legL);

  const legR = legL.clone();
  legR.position.x = 0.12;
  bodyPivot.add(legR);

  // Overhead carried glowing mushroom / amber sap
  const carryBundle = createCarryBundle(mats, isAmber ? 'sap' : 'mushroom');
  carryBundle.position.set(0, 1.38, 0.04);
  bodyPivot.add(carryBundle);

  root.userData.rig = {
    bodyPivot,
    armL,
    armR,
    legL,
    legR,
    carryBundle,
    capMat,
    kind: 'shroomkin',
  };

  return enableShadows(root);
}

/**
 * 0F Guest: Visiting Surface Traveler (地表小旅人)
 * Adorable chibi explorer with cozy beret cap, wooden rucksack + rolled sleeping mat,
 * scarf, and hiking staff strolling in to browse the Curio Shop & campfire.
 */
export function createSurfaceTraveler(mats, variant = 0) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const coatMat = variant % 2 === 0 ? mats.tunicSage : mats.tunicTeal;
  const beretMat = variant % 2 === 0 ? mats.roofTerracotta : mats.tunicOchre;

  // Cozy traveler cloak torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.48, 8), coatMat);
  torso.position.y = 0.36;
  bodyPivot.add(torso);

  // Warm scarf around neck
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 6, 10), mats.strawHat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.58;
  bodyPivot.add(scarf);

  // Cute round head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 9), mats.skinCream);
  head.position.y = 0.78;
  bodyPivot.add(head);

  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), mats.eyeDark);
    eye.position.set(sx * 0.1, 0.8, 0.25);
    bodyPivot.add(eye);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), mats.cheekBlush);
    cheek.scale.set(1.2, 0.75, 0.5);
    cheek.position.set(sx * 0.16, 0.74, 0.23);
    bodyPivot.add(cheek);
  }

  // Jaunty explorer beret cap
  const beret = new THREE.Mesh(new THREE.SphereGeometry(0.32, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.55), beretMat);
  beret.scale.set(1.06, 0.62, 1.06);
  beret.position.set(0.03, 0.96, -0.02);
  beret.rotation.z = -0.18;
  bodyPivot.add(beret);

  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), mats.woodPale);
  pom.position.set(0.08, 1.13, -0.02);
  bodyPivot.add(pom);

  // Wooden travel backpack with rolled cloth sleeping mat on top!
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 0.22), mats.woodWarm);
  pack.position.set(0, 0.44, -0.32);
  bodyPivot.add(pack);

  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.4, 7), mats.plasterWarm);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 0.65, -0.32);
  bodyPivot.add(bedroll);

  // Arms & hiking staff in right hand
  const armL = new THREE.Group();
  armL.position.set(-0.27, 0.5, 0);
  const armLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.16, 4, 6), coatMat);
  armLMesh.position.y = -0.11;
  armL.add(armLMesh);
  bodyPivot.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.27, 0.5, 0);
  armR.add(armLMesh.clone());
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.95, 5), mats.woodDark);
  staff.position.set(0.04, -0.1, 0.14);
  staff.rotation.x = 0.22;
  armR.add(staff);
  bodyPivot.add(armR);

  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.12, 4, 6), mats.woodDark);
  legL.position.set(-0.12, 0.13, 0);
  bodyPivot.add(legL);

  const legR = legL.clone();
  legR.position.x = 0.12;
  bodyPivot.add(legR);

  // Purchased glowing souvenir jar (visible after shopping at Curio Shop!)
  const carryBundle = createCarryBundle(mats, variant % 2 === 0 ? 'mushroom' : 'sap');
  carryBundle.scale.setScalar(0.82);
  carryBundle.position.set(0, 1.32, 0.05);
  bodyPivot.add(carryBundle);

  root.userData.rig = {
    bodyPivot,
    armL,
    armR,
    legL,
    legR,
    carryBundle,
    kind: 'traveler',
  };

  return enableShadows(root);
}

/**
 * -2F Resident: Q-style 1:1 Beaver Boatman Worker (河狸船夫)
 * Plump warm-brown fur body, cream belly, flat beaver tail, buck-tooth smile, teal captain cap,
 * and glowing ice-blue crystal held overhead when riding the elevator to 0F!
 */
export function createBeaverWorker(mats, variant = 0) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.28, 9, 8), mats.beaverFur);
  torso.scale.set(1.0, 1.05, 0.94);
  torso.position.y = 0.36;
  bodyPivot.add(torso);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 7), mats.beaverBelly);
  belly.position.set(0, 0.34, 0.16);
  bodyPivot.add(belly);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 9), mats.beaverFur);
  head.position.y = 0.75;
  bodyPivot.add(head);

  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), mats.beaverFur);
    ear.position.set(sx * 0.2, 0.94, -0.02);
    bodyPivot.add(ear);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), mats.eyeDark);
    eye.position.set(sx * 0.095, 0.78, 0.24);
    bodyPivot.add(eye);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), mats.cheekBlush);
    cheek.scale.set(1.2, 0.72, 0.5);
    cheek.position.set(sx * 0.165, 0.72, 0.22);
    bodyPivot.add(cheek);
  }

  // Cute buck-tooth smile
  const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.065, 0.045), mats.plasterWarm);
  tooth.position.set(0, 0.67, 0.26);
  bodyPivot.add(tooth);

  // Teal boatman cap
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.27, 0.13, 8),
    variant % 2 === 0 ? mats.captainCap : mats.tunicOchre
  );
  cap.position.set(0, 0.98, 0);
  bodyPivot.add(cap);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.18), mats.woodDark);
  visor.position.set(0, 0.92, 0.22);
  bodyPivot.add(visor);

  // Flat paddle tail behind torso
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.42, 6), mats.beaverTail);
  tail.rotation.x = 1.15;
  tail.scale.set(1.25, 1, 0.34);
  tail.position.set(0, 0.22, -0.34);
  bodyPivot.add(tail);

  const armL = new THREE.Group();
  armL.position.set(-0.27, 0.48, 0);
  const armLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.15, 4, 6), mats.beaverFur);
  armLMesh.position.y = -0.1;
  armL.add(armLMesh);
  bodyPivot.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.27, 0.48, 0);
  armR.add(armLMesh.clone());
  bodyPivot.add(armR);

  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.11, 4, 6), mats.beaverTail);
  legL.position.set(-0.12, 0.12, 0);
  bodyPivot.add(legL);

  const legR = legL.clone();
  legR.position.x = 0.12;
  bodyPivot.add(legR);

  const carryBundle = createCarryBundle(mats, 'crystal');
  carryBundle.position.set(0, 1.32, 0.04);
  bodyPivot.add(carryBundle);

  root.userData.rig = {
    bodyPivot,
    armL,
    armR,
    legL,
    legR,
    carryBundle,
    kind: 'beaver',
  };

  return enableShadows(root);
}

/**
 * Updates resident procedural animation:
 * - walking: jaunty side-to-side waddle + bouncy vertical hop
 * - carrying: raises both arms overhead holding goods
 * - idle: gentle cozy sway & breathing bob near campfire or tree hollow
 */
export function animateResident(mesh, elapsed, state) {
  const rig = mesh.userData.rig;
  if (!rig) return;

  const { bodyPivot, armL, armR, legL, legR, carryBundle } = rig;
  const phase = state.phase || 0;
  const isWalking = state.moving;
  const isCarrying = state.carrying;

  carryBundle.visible = isCarrying;

  if (isWalking) {
    const stride = elapsed * 8.6 + phase;
    bodyPivot.position.y = Math.abs(Math.sin(stride)) * 0.14;
    bodyPivot.rotation.z = Math.sin(stride) * 0.11;
    legL.position.z = Math.sin(stride) * 0.12;
    legR.position.z = -Math.sin(stride) * 0.12;

    if (isCarrying) {
      armL.rotation.x = -Math.PI * 0.88;
      armR.rotation.x = -Math.PI * 0.88;
      armL.rotation.z = -0.18;
      armR.rotation.z = 0.18;
    } else {
      armL.rotation.x = -Math.sin(stride) * 0.55;
      armR.rotation.x = Math.sin(stride) * 0.55;
      armL.rotation.z = 0.14;
      armR.rotation.z = -0.14;
    }
  } else {
    // Cozy idle resting near campfire or tree hollow
    const idleWave = elapsed * 2.2 + phase;
    bodyPivot.position.y = Math.sin(idleWave) * 0.035;
    bodyPivot.rotation.z = Math.sin(idleWave * 0.7) * 0.05;
    legL.position.z = 0;
    legR.position.z = 0;
    armL.rotation.x = isCarrying ? -Math.PI * 0.85 : 0;
    armR.rotation.x = isCarrying ? -Math.PI * 0.85 : 0;
    armL.rotation.z = isCarrying ? -0.18 : 0.15 + Math.sin(idleWave) * 0.05;
    armR.rotation.z = isCarrying ? 0.18 : -0.15 - Math.sin(idleWave) * 0.05;
  }
}
