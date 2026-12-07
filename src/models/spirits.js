import * as THREE from 'three';

function setShadows(obj, cast = true, receive = true) {
  obj.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = cast;
      c.receiveShadow = receive;
    }
  });
  return obj;
}

/**
 * 1. 森灵小精灵 (Forest Wisp — Studio Ghibli Kodama-inspired warm pearly spirit with a glowing leaf sprout!)
 * Strictly warm ivory / emerald-leaf / soft golden glow (ZERO purple/neon).
 */
export function createForestWisp(mats, variant = 0) {
  const root = new THREE.Group();
  const pivot = new THREE.Group();
  root.add(pivot);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: variant % 2 === 0 ? 0xfaf5e6 : 0xeff8ea,
    emissive: variant % 2 === 0 ? 0xffe4a8 : 0x9ef0c8,
    emissiveIntensity: 0.48,
    roughness: 0.72,
    metalness: 0.0,
  });

  // Plump pear-shaped cozy spirit body
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.16, 6, 10), bodyMat);
  torso.position.y = 0.24;
  pivot.add(torso);

  // Expressive oversized round head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), bodyMat);
  head.scale.set(1.06, 0.94, 0.96);
  head.position.y = 0.5;
  pivot.add(head);

  // Cute curious eyes + tiny smiling dot
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), mats.eyeDark);
    eye.position.set(sx * 0.07, 0.52, 0.17);
    pivot.add(eye);
  }

  // Little glowing green leaf sprout on top of head!
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.14, 5), mats.bushDeep);
  stem.position.y = 0.72;
  const leafL = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.17, 5), mats.foliageSun);
  leafL.position.set(-0.07, 0.8, 0);
  leafL.rotation.z = 0.95;
  const leafR = leafL.clone();
  leafR.position.x = 0.07;
  leafR.rotation.z = -0.95;
  pivot.add(stem, leafL, leafR);

  // Tiny stubby arms
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.08, 4, 6), bodyMat);
    arm.position.set(sx * 0.16, 0.27, 0.02);
    arm.rotation.z = sx * 0.55;
    pivot.add(arm);
  }

  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.55, 6, 6), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.42;
  root.add(hit);

  root.userData.spirit = {
    kind: 'forest_wisp',
    name: '森灵小精灵',
    yieldResource: variant % 2 === 0 ? 'sap' : 'wood',
    pivot,
    head,
    bodyMat,
  };
  return setShadows(root, false, false);
}

/**
 * 2. 伞菌小精灵 (Spore Sprite — floating miniature glowing umbrella-cap fairy!)
 */
export function createSporeSprite(mats, variant = 0) {
  const root = new THREE.Group();
  const pivot = new THREE.Group();
  root.add(pivot);

  const isJade = variant % 2 === 0;
  const capMat = (isJade ? mats.mushroomCapJade : mats.mushroomCapAmber).clone();
  capMat.emissiveIntensity = 1.35;

  const body = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 8), mats.shroomBody);
  body.position.y = 0.22;
  pivot.add(body);

  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.58),
    capMat
  );
  cap.position.y = 0.36;
  pivot.add(cap);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const spot = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 6), mats.mushroomSpot);
    spot.position.set(Math.cos(a) * 0.16, 0.48, Math.sin(a) * 0.16);
    pivot.add(spot);
  }

  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), mats.eyeDark);
    eye.position.set(sx * 0.055, 0.29, 0.11);
    pivot.add(eye);
  }

  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.52, 6, 6), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.34;
  root.add(hit);

  root.userData.spirit = {
    kind: 'spore_sprite',
    name: '伞菌小精灵',
    yieldResource: 'mushroom',
    pivot,
    capMat,
    baseEmissive: 1.35,
  };
  return setShadows(root, false, false);
}

/**
 * 3. 水晶彩蝶 (Crystal Fairy Butterfly — shimmering ice-blue & cream-gold flapping wings!)
 */
export function createCrystalButterfly(mats, variant = 0) {
  const root = new THREE.Group();
  const pivot = new THREE.Group();
  root.add(pivot);

  const isIce = variant % 2 === 0;
  const wingMat = new THREE.MeshStandardMaterial({
    color: isIce ? 0xbef7ff : 0xfff0b8,
    emissive: isIce ? 0x5be3f7 : 0xffbe55,
    emissiveIntensity: 1.45,
    roughness: 0.32,
    metalness: 0.05,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.22, 4, 6), mats.lanternGlow);
  body.rotation.x = Math.PI / 2;
  pivot.add(body);

  const wingGeoTop = new THREE.CircleGeometry(0.24, 7);
  wingGeoTop.scale(1.15, 0.78, 1);
  wingGeoTop.translate(0.22, 0.06, 0);

  const wingGeoBot = new THREE.CircleGeometry(0.15, 6);
  wingGeoBot.translate(0.15, -0.09, 0);

  const leftWing = new THREE.Group();
  leftWing.add(new THREE.Mesh(wingGeoTop, wingMat), new THREE.Mesh(wingGeoBot, wingMat));
  leftWing.scale.x = -1;

  const rightWing = new THREE.Group();
  rightWing.add(new THREE.Mesh(wingGeoTop, wingMat), new THREE.Mesh(wingGeoBot, wingMat));

  pivot.add(leftWing, rightWing);

  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.55, 6, 6), new THREE.MeshBasicMaterial({ visible: false }));
  root.add(hit);

  root.userData.spirit = {
    kind: 'crystal_butterfly',
    name: '水晶彩蝶',
    yieldResource: isIce ? 'crystal' : 'gold',
    pivot,
    leftWing,
    rightWing,
  };
  return root;
}

/**
 * Animates floating Forest Wisps, Spore Sprites, and fluttering Crystal Butterflies!
 */
export function animateSpirit(mesh, elapsed, dt, agent) {
  const sp = mesh.userData.spirit;
  if (!sp) return;

  let boopY = 0;
  let boopScale = 1;
  if (agent.boopAnim) {
    agent.boopAnim.elapsed += dt;
    const t = Math.min(1, agent.boopAnim.elapsed / agent.boopAnim.duration);
    boopY = Math.sin(t * Math.PI) * 0.45;
    boopScale = 1 + Math.sin(t * Math.PI) * 0.22;
    if (t >= 1) agent.boopAnim = null;
  }

  const ph = agent.phase || 0;
  if (sp.kind === 'forest_wisp') {
    sp.pivot.position.y = boopY + Math.sin(elapsed * 2.2 + ph) * 0.14;
    sp.pivot.scale.setScalar(boopScale);
    sp.head.rotation.z = Math.sin(elapsed * 1.4 + ph) * 0.18;
    sp.bodyMat.emissiveIntensity = 0.42 + 0.16 * Math.sin(elapsed * 2.6 + ph);
  } else if (sp.kind === 'spore_sprite') {
    sp.pivot.position.y = boopY + Math.sin(elapsed * 2.6 + ph) * 0.18;
    sp.pivot.rotation.z = Math.sin(elapsed * 1.7 + ph) * 0.1;
    sp.pivot.scale.setScalar(boopScale);
    sp.capMat.emissiveIntensity = sp.baseEmissive * (0.85 + 0.25 * Math.sin(elapsed * 2.4 + ph));
  } else if (sp.kind === 'crystal_butterfly') {
    const flap = Math.sin(elapsed * 11.5 + ph) * 0.82;
    sp.leftWing.rotation.y = -0.25 - flap;
    sp.rightWing.rotation.y = 0.25 + flap;
    sp.pivot.position.y = boopY + Math.sin(elapsed * 3.1 + ph) * 0.24;
    sp.pivot.scale.setScalar(boopScale);
  }
}
