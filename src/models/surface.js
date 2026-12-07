import * as THREE from 'three';
import { CAMPFIRE_POS, SHAFT_POS } from '../config.js';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function enableShadows(group, cast = true, receive = true) {
  group.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
  return group;
}

/**
 * Low-Poly Ghibli cluster-canopy tree:
 * curved tapered trunk + layered sunlit top puffs & cool-shaded lower foliage.
 */
export function createGhibliTree(mats, scale = 1, seed = 1) {
  const rand = seeded(seed);
  const tree = new THREE.Group();

  // Tapered organic trunk
  const trunkH = 2.0 + rand() * 0.7;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.34, trunkH, 6),
    mats.bark
  );
  trunk.position.y = trunkH * 0.5;
  trunk.rotation.z = (rand() - 0.5) * 0.14;
  trunk.rotation.x = (rand() - 0.5) * 0.1;
  tree.add(trunk);

  // Small flared roots at base
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + rand() * 0.6;
    const root = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.65, 5), mats.bark);
    root.position.set(Math.cos(a) * 0.24, 0.18, Math.sin(a) * 0.24);
    root.rotation.z = -Math.cos(a) * 0.85;
    root.rotation.x = Math.sin(a) * 0.85;
    tree.add(root);
  }

  // Layered foliage canopy puffs (bottom shaded jade -> mid -> warm sunlit crown)
  const puffs = [
    { x: -0.58, y: trunkH + 0.15, z: 0.28, r: 0.92, mat: mats.foliageDeep },
    { x: 0.56, y: trunkH + 0.12, z: -0.25, r: 0.88, mat: mats.foliageDeep },
    { x: 0.08, y: trunkH + 0.25, z: -0.52, r: 0.85, mat: mats.foliageMid },
    { x: -0.18, y: trunkH + 0.58, z: 0.34, r: 0.96, mat: mats.foliageMid },
    { x: 0.44, y: trunkH + 0.68, z: 0.18, r: 0.84, mat: mats.foliageSun },
    { x: -0.02, y: trunkH + 1.08, z: -0.02, r: 0.95, mat: mats.foliageSun },
  ];

  for (const p of puffs) {
    const geo = new THREE.IcosahedronGeometry(p.r, 1);
    // Gentle organic squash for storybook tree silhouette
    geo.scale(1.08 + rand() * 0.14, 0.82 + rand() * 0.12, 1.05 + rand() * 0.14);
    const mesh = new THREE.Mesh(geo, p.mat);
    mesh.position.set(
      p.x + (rand() - 0.5) * 0.18,
      p.y + (rand() - 0.5) * 0.12,
      p.z + (rand() - 0.5) * 0.18
    );
    mesh.rotation.set(rand() * 2, rand() * 2, rand() * 2);
    tree.add(mesh);
  }

  tree.scale.setScalar(scale);
  return enableShadows(tree, true, true);
}

function createBush(mats, scale = 1, seed = 11) {
  const rand = seeded(seed);
  const g = new THREE.Group();
  const parts = [
    [0, 0.35, 0, 0.52, mats.bushDeep],
    [-0.36, 0.26, 0.14, 0.38, mats.bushDeep],
    [0.34, 0.3, -0.08, 0.4, mats.bushLight],
    [0.04, 0.46, 0.12, 0.34, mats.bushLight],
  ];
  for (const [x, y, z, r, mat] of parts) {
    const geo = new THREE.DodecahedronGeometry(r, 0);
    geo.scale(1.12, 0.82, 1.08);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rand(), rand(), rand());
    g.add(m);
  }
  g.scale.setScalar(scale);
  return enableShadows(g, true, true);
}

function createWildflowerPatch(mats, seed = 31) {
  const rand = seeded(seed);
  const g = new THREE.Group();
  const petalMats = [mats.flowerCream, mats.flowerGold, mats.flowerCoral];

  for (let i = 0; i < 6; i++) {
    const a = rand() * Math.PI * 2;
    const d = rand() * 0.65;
    const fx = Math.cos(a) * d;
    const fz = Math.sin(a) * d;
    const h = 0.18 + rand() * 0.14;

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, h, 4), mats.bushDeep);
    stem.position.set(fx, h * 0.5, fz);
    g.add(stem);

    const head = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.07 + rand() * 0.03, 0),
      petalMats[Math.floor(rand() * petalMats.length)]
    );
    head.position.set(fx, h + 0.03, fz);
    g.add(head);
  }
  return g;
}

function createStump(mats, withAxe = false) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 0.56, 7), mats.bark);
  body.position.y = 0.28;
  g.add(body);

  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 7), mats.woodCutEnd);
  top.position.y = 0.56;
  g.add(top);

  if (withAxe) {
    const axe = new THREE.Group();
    axe.position.set(0.04, 0.58, 0.0);
    axe.rotation.z = -0.42;
    axe.rotation.y = 0.35;

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.055), mats.ironDark);
    blade.position.set(0, 0.08, 0);
    axe.add(blade);

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.78, 6), mats.woodPale);
    handle.position.set(0.24, 0.26, 0);
    handle.rotation.z = -0.62;
    axe.add(handle);

    g.add(axe);
  }
  return enableShadows(g, true, true);
}

/**
 * 0F Campfire: stone ring, crossed firewood, animated Low-Poly flame & breathing warm PointLight.
 */
export function createCampfire(mats) {
  const group = new THREE.Group();
  group.position.set(CAMPFIRE_POS.x, 0, CAMPFIRE_POS.z);

  // Stone ring
  const stoneCount = 9;
  for (let i = 0; i < stoneCount; i++) {
    const a = (i / stoneCount) * Math.PI * 2;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22 + (i % 2) * 0.05, 0), mats.boulder);
    stone.scale.set(1.15, 0.72, 1.0);
    stone.position.set(Math.cos(a) * 0.78, 0.12, Math.sin(a) * 0.78);
    stone.rotation.set(i * 0.4, a, i * 0.2);
    group.add(stone);
  }

  // Ash bed
  const ash = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.08, 8), mats.cavernSoil);
  ash.position.y = 0.04;
  group.add(ash);

  // Crisscrossed logs
  for (let i = 0; i < 4; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 1.05, 6), mats.woodDark);
    const a = (i / 4) * Math.PI + 0.3;
    log.position.set(Math.cos(a) * 0.12, 0.22, Math.sin(a) * 0.12);
    log.rotation.z = Math.PI / 2 - 0.32;
    log.rotation.y = a;
    group.add(log);
  }

  // Animated Low-Poly flame tongues
  const flameGroup = new THREE.Group();
  flameGroup.position.y = 0.3;

  const outerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.92, 5), mats.flameOuter);
  outerFlame.position.y = 0.36;
  flameGroup.add(outerFlame);

  const sideFlame1 = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.62, 5), mats.flameOuter);
  sideFlame1.position.set(-0.18, 0.24, 0.12);
  sideFlame1.rotation.z = 0.22;
  flameGroup.add(sideFlame1);

  const sideFlame2 = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 5), mats.flameOuter);
  sideFlame2.position.set(0.19, 0.22, -0.09);
  sideFlame2.rotation.z = -0.24;
  flameGroup.add(sideFlame2);

  const coreFlame = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.56, 5), mats.flameCore);
  coreFlame.position.y = 0.24;
  flameGroup.add(coreFlame);
  group.add(flameGroup);

  // Dynamic breathing warm orange PointLight
  const fireLight = new THREE.PointLight(0xff9d47, 5.2, 13, 1.6);
  fireLight.position.set(0, 1.05, 0);
  group.add(fireLight);

  // Cozy sitting log benches flanking the campfire
  for (const [bx, bz, rot] of [[-1.35, 0.65, 0.62], [1.28, 0.72, -0.58]]) {
    const bench = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 1.45, 7), mats.bark);
    bench.rotation.z = Math.PI / 2;
    bench.rotation.y = rot;
    bench.position.set(bx, 0.24, bz);
    group.add(bench);
  }

  enableShadows(group, true, true);

  return {
    group,
    update(elapsed) {
      const flicker = Math.sin(elapsed * 8.5) * 0.08 + Math.sin(elapsed * 13.7) * 0.05;
      outerFlame.scale.set(1 - flicker * 0.5, 1 + flicker * 1.4, 1 - flicker * 0.5);
      outerFlame.rotation.y = elapsed * 1.2;
      coreFlame.scale.set(1 + flicker * 0.4, 1 - flicker * 0.9, 1 + flicker * 0.4);
      sideFlame1.scale.y = 0.92 + Math.sin(elapsed * 11.2 + 1.1) * 0.16;
      sideFlame2.scale.y = 0.92 + Math.cos(elapsed * 9.8 + 0.4) * 0.16;
      fireLight.intensity = 4.9 + Math.sin(elapsed * 6.5) * 0.65 + Math.sin(elapsed * 11.3) * 0.35;
    },
  };
}

/**
 * 0F Initial / Buildable: 林间伐木营地
 * Slanted wooden work shed, stacked log pile, stump with embedded hand-axe, wooden barrels.
 */
export function createLumberCamp(mats) {
  const group = new THREE.Group();

  // Packed dirt / timber work pad
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.5, 0.14, 9), mats.earthCliff);
  pad.position.y = 0.07;
  group.add(pad);

  // Slanted wooden work shed
  const shed = new THREE.Group();
  shed.position.set(-0.55, 0.12, -0.45);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 1.85), mats.woodDark);
  deck.position.y = 0.08;
  shed.add(deck);

  // Back wall + partial side wall
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.65, 0.14), mats.woodWarm);
  backWall.position.set(0, 0.96, -0.82);
  shed.add(backWall);

  const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.85, 1.75), mats.woodWarm);
  sideWall.position.set(-1.1, 1.06, 0);
  shed.add(sideWall);

  // Front support posts (taller in front for slanted shed roof)
  for (const [px, pz, h] of [[-1.06, 0.82, 2.25], [1.06, 0.82, 2.25], [1.06, -0.82, 1.75]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, h, 6), mats.woodDark);
    post.position.set(px, h * 0.5 + 0.1, pz);
    shed.add(post);
  }

  // Slanted plank roof with wooden rafters
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.18, 2.35), mats.roofCedar);
  roof.position.set(0, 2.18, 0.02);
  roof.rotation.x = -0.25;
  shed.add(roof);

  // Workbench inside shed
  const benchTop = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.1, 0.62), mats.woodPale);
  benchTop.position.set(0.05, 0.78, -0.35);
  shed.add(benchTop);
  for (const bx of [-0.62, 0.72]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.7, 0.5), mats.woodDark);
    leg.position.set(bx, 0.42, -0.35);
    shed.add(leg);
  }

  // Hanging warm lantern under shed eaves
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.24, 6), mats.lanternGlow);
  lamp.position.set(1.06, 1.98, 0.96);
  shed.add(lamp);

  group.add(shed);

  // Stacked log pile (pyramid of individual tapered logs with cut ends)
  const logPile = new THREE.Group();
  logPile.position.set(1.18, 0.14, 0.18);
  logPile.rotation.y = 0.22;
  const rows = [
    [[-0.36, 0.16], [0, 0.16], [0.36, 0.16]],
    [[-0.18, 0.44], [0.18, 0.44]],
    [[0, 0.72]],
  ];
  for (const row of rows) {
    for (const [lx, ly] of row) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 1.35, 7), mats.bark);
      log.rotation.x = Math.PI / 2;
      log.position.set(lx, ly, 0);
      logPile.add(log);

      const endCapF = new THREE.Mesh(new THREE.CircleGeometry(0.145, 7), mats.woodCutEnd);
      endCapF.position.set(lx, ly, 0.68);
      logPile.add(endCapF);

      const endCapB = endCapF.clone();
      endCapB.rotation.y = Math.PI;
      endCapB.position.z = -0.68;
      logPile.add(endCapB);
    }
  }
  group.add(logPile);

  // Chopping stump with embedded axe in foreground
  const chopStump = createStump(mats, true);
  chopStump.position.set(0.35, 0.12, 1.25);
  group.add(chopStump);

  // Coopered wooden barrels
  for (const [bx, bz, s] of [[-1.55, 0.95, 1.0], [-1.05, 1.38, 0.86]]) {
    const barrel = new THREE.Group();
    const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.68, 8), mats.woodWarm);
    bBody.position.y = 0.34;
    barrel.add(bBody);
    for (const hy of [0.18, 0.5]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.022, 5, 10), mats.ironDark);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = hy;
      barrel.add(hoop);
    }
    barrel.scale.setScalar(s);
    barrel.position.set(bx, 0.12, bz);
    group.add(barrel);
  }

  return enableShadows(group, true, true);
}

/**
 * 0F Initial / Buildable: 奇物杂货站
 * Cottage with warm-white & sage-green striped awning, glowing mushroom jar shelves,
 * doorway warm lantern, and hanging wooden sign.
 */
export function createCurioShop(mats) {
  const group = new THREE.Group();

  // Stone foundation terrace
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.6, 0.2, 9), mats.cobbleWarm);
  base.position.y = 0.1;
  group.add(base);

  // Wooden shop porch deck
  const porch = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 2.75), mats.woodDark);
  porch.position.set(0, 0.24, 0.12);
  group.add(porch);

  // Main cottage walls (warm hand-plastered cream + corner timber beams)
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.85, 2.05), mats.plasterWarm);
  body.position.set(0, 1.24, -0.18);
  group.add(body);

  for (const [cx, cz] of [[-1.32, -1.2], [1.32, -1.2], [-1.32, 0.84], [1.32, 0.84]]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.95, 0.18), mats.woodDark);
    beam.position.set(cx, 1.26, cz);
    group.add(beam);
  }

  // Pitched sage-green shingle roof with warm wood fascia
  const roofL = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.18, 2.7), mats.roofSage);
  roofL.position.set(-0.76, 2.66, -0.16);
  roofL.rotation.z = 0.56;
  group.add(roofL);

  const roofR = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.18, 2.7), mats.roofSage);
  roofR.position.set(0.76, 2.66, -0.16);
  roofR.rotation.z = -0.56;
  group.add(roofR);

  // Gable infill triangles
  const gableGeo = new THREE.ConeGeometry(1.36, 1.05, 4);
  gableGeo.rotateY(Math.PI / 4);
  const gable = new THREE.Mesh(gableGeo, mats.woodPale);
  gable.scale.set(1.35, 1.0, 1.02);
  gable.position.set(0, 2.6, -0.18);
  group.add(gable);

  // Warm-white & sage-green striped awning over front counter
  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.08, 1.18), mats.awningStripe);
  awning.position.set(0, 1.92, 1.24);
  awning.rotation.x = 0.34;
  group.add(awning);

  // Scalloped front valance strip
  const valance = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.22, 0.06), mats.awningStripe);
  valance.position.set(0, 1.64, 1.78);
  group.add(valance);

  // Awning wooden struts
  for (const sx of [-1.26, 1.26]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.55, 6), mats.woodDark);
    strut.position.set(sx, 1.05, 1.56);
    group.add(strut);
  }

  // Display counter + glowing mushroom jars!
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.72, 0.58), mats.woodWarm);
  counter.position.set(0, 0.68, 1.18);
  group.add(counter);

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.09, 0.68), mats.woodPale);
  counterTop.position.set(0, 1.06, 1.18);
  group.add(counterTop);

  // Glowing jars on the shop shelf
  const jarConfigs = [
    [-0.78, 1.24, 1.18, 0.14, true],
    [-0.42, 1.22, 1.24, 0.11, false],
    [0.45, 1.24, 1.16, 0.13, false],
    [0.82, 1.22, 1.22, 0.12, true],
  ];
  for (const [jx, jy, jz, r, isAmber] of jarConfigs) {
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, r * 2.1, 7), mats.clearGlass);
    glass.position.set(jx, jy, jz);
    group.add(glass);

    const glowInner = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r * 0.62, 0),
      isAmber ? mats.mushroomCapAmber : mats.mushroomCapJade
    );
    glowInner.position.set(jx, jy - 0.02, jz);
    group.add(glowInner);

    const cork = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.65, r * 0.58, 0.07, 6), mats.woodDark);
    cork.position.set(jx, jy + r * 1.15, jz);
    group.add(cork);
  }

  // Warm glowing side window
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.66, 0.68), mats.windowGlow);
  win.position.set(-1.33, 1.32, -0.15);
  group.add(win);

  // Doorway warm hanging lantern & hanging wooden sign
  const signArm = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.08), mats.woodDark);
  signArm.position.set(1.56, 2.04, 0.92);
  group.add(signArm);

  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.36, 0.06), mats.woodPale);
  signBoard.position.set(1.66, 1.76, 0.92);
  group.add(signBoard);

  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.24, 6), mats.lanternGlow);
  lantern.position.set(-1.26, 1.54, 1.72);
  group.add(lantern);

  const shopLight = new THREE.PointLight(0xffcb78, 2.4, 8.5, 1.6);
  shopLight.position.set(0, 1.65, 1.75);
  group.add(shopLight);

  return enableShadows(group, true, true);
}

/**
 * 0F Buildable: 营地木屋
 * Steeply pitched log cabin, warm glowing lattice windows, chimney emitting white smoke, flower pots.
 */
export function createCampCabin(mats) {
  const group = new THREE.Group();

  // Stone foundation
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.28, 2.35), mats.cobbleWarm);
  plinth.position.y = 0.14;
  group.add(plinth);

  // Warm log cabin body
  const walls = new THREE.Mesh(new THREE.BoxGeometry(2.25, 1.52, 2.02), mats.woodWarm);
  walls.position.y = 1.02;
  group.add(walls);

  // Corner log notches protruding slightly for rich silhouette
  for (const cx of [-1.14, 1.14]) {
    for (const cy of [0.55, 0.95, 1.35]) {
      const notch = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.28, 6), mats.woodDark);
      notch.rotation.x = Math.PI / 2;
      notch.position.set(cx, cy, 0);
      group.add(notch);
    }
  }

  // Steep terracotta-wood pitched roof
  const roofL = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.18, 2.58), mats.roofTerracotta);
  roofL.position.set(-0.68, 2.46, 0);
  roofL.rotation.z = 0.72;
  group.add(roofL);

  const roofR = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.18, 2.58), mats.roofTerracotta);
  roofR.position.set(0.68, 2.46, 0);
  roofR.rotation.z = -0.72;
  group.add(roofR);

  // Front & back gable triangles
  const gableGeo = new THREE.ConeGeometry(1.18, 1.32, 4);
  gableGeo.rotateY(Math.PI / 4);
  const gable = new THREE.Mesh(gableGeo, mats.woodPale);
  gable.scale.set(1.32, 1.0, 1.18);
  gable.position.set(0, 2.42, 0);
  group.add(gable);

  // Arched front wooden door
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.06, 0.1), mats.woodDark);
  door.position.set(-0.34, 0.82, 1.02);
  group.add(door);

  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), mats.brass);
  knob.position.set(-0.14, 0.8, 1.1);
  group.add(knob);

  // Warm glowing lattice window (front + right side)
  const addLatticeWindow = (x, y, z, rotY = 0) => {
    const wg = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.1), mats.woodDark);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.54, 0.12), mats.windowGlow);
    const barV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 0.14), mats.woodDark);
    const barH = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.14), mats.woodDark);
    wg.add(frame, pane, barV, barH);
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;
    group.add(wg);
  };
  addLatticeWindow(0.5, 1.05, 1.02, 0);
  addLatticeWindow(1.14, 1.08, 0.05, Math.PI / 2);

  // Stone chimney stack
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.55, 0.46), mats.boulder);
  chimney.position.set(0.66, 2.75, -0.45);
  group.add(chimney);

  const chimneyRim = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.56), mats.cobbleWarm);
  chimneyRim.position.set(0.66, 3.55, -0.45);
  group.add(chimneyRim);

  // Subtle warm glow around cabin window
  const cabinLight = new THREE.PointLight(0xffc978, 2.0, 7.5, 1.6);
  cabinLight.position.set(0.45, 1.15, 1.45);
  group.add(cabinLight);

  // Front doorstep & terracotta flower pots
  const step = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.45), mats.woodPale);
  step.position.set(-0.34, 0.24, 1.32);
  group.add(step);

  for (const [px, pz, flowerMat] of [[0.52, 1.28, mats.flowerGold], [-0.95, 1.22, mats.flowerCream]]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.24, 7), mats.terracottaPot);
    pot.position.set(px, 0.36, pz);
    group.add(pot);

    const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), mats.bushLight);
    foliage.position.set(px, 0.54, pz);
    group.add(foliage);

    const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075, 0), flowerMat);
    bloom.position.set(px + 0.05, 0.67, pz + 0.03);
    group.add(bloom);
  }

  // Animated soft white chimney smoke puffs
  const smokePuffs = [];
  const smokeGeo = new THREE.IcosahedronGeometry(0.18, 1);
  for (let i = 0; i < 4; i++) {
    const smMat = new THREE.MeshStandardMaterial({
      color: 0xf9f6ee,
      roughness: 0.95,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const puff = new THREE.Mesh(smokeGeo, smMat);
    puff.position.set(0.66, 3.7, -0.45);
    group.add(puff);
    smokePuffs.push({ mesh: puff, mat: smMat, phase: i * 0.25 });
  }

  group.userData.update = (elapsed) => {
    for (const p of smokePuffs) {
      const t = (elapsed * 0.26 + p.phase) % 1;
      p.mesh.position.set(
        0.66 + Math.sin(t * 4.5 + p.phase * 6) * 0.24 + t * 0.45,
        3.68 + t * 2.15,
        -0.45 + Math.cos(t * 3.8) * 0.16
      );
      const s = 0.55 + t * 1.45;
      p.mesh.scale.setScalar(s);
      p.mat.opacity = Math.sin(t * Math.PI) * 0.52;
    }
  };

  return enableShadows(group, true, true);
}

/**
 * Creates the wide 1.6:1 horizontal 0F Surface Woodland Camp plateau,
 * stone paths, flanking Ghibli trees, bushes, boulders, flowers & campfire.
 */
export function createSurfaceEnvironment(mats) {
  const group = new THREE.Group();

  // Wide horizontal diorama plateau (~35w x 21d) with organically shaped perimeter
  const plateauGeo = new THREE.CylinderGeometry(11.4, 10.6, 1.8, 24, 2);
  plateauGeo.scale(1.62, 1.0, 0.96);
  const pos = plateauGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ang = Math.atan2(z, x);
    const radialWobble = 1 + 0.045 * Math.sin(ang * 5) + 0.03 * Math.cos(ang * 3 + 0.8);
    pos.setX(i, x * radialWobble);
    pos.setZ(i, z * radialWobble);
  }
  plateauGeo.computeVertexNormals();

  const grassPlateau = new THREE.Mesh(plateauGeo, mats.grassTop);
  grassPlateau.position.y = -0.9;
  grassPlateau.receiveShadow = true;
  grassPlateau.castShadow = false;
  group.add(grassPlateau);

  // Faceted floating-diorama earthen cliff underside
  const skirtGeo = new THREE.ConeGeometry(11.2, 5.4, 18, 2);
  skirtGeo.rotateX(Math.PI);
  skirtGeo.scale(1.56, 1.0, 0.92);
  const sp = skirtGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i);
    const y = sp.getY(i);
    const z = sp.getZ(i);
    const ang = Math.atan2(z, x);
    const jag = 1 + 0.07 * Math.sin(ang * 7 + y * 0.6);
    sp.setX(i, x * jag);
    sp.setZ(i, z * jag);
  }
  skirtGeo.computeVertexNormals();
  const skirt = new THREE.Mesh(skirtGeo, mats.earthCliff);
  skirt.position.y = -4.25;
  skirt.receiveShadow = true;
  group.add(skirt);

  // Central stone plaza around the shaft
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(3.65, 3.85, 0.08, 12), mats.cobbleStone);
  plaza.position.set(SHAFT_POS.x, 0.03, SHAFT_POS.z + 0.35);
  plaza.receiveShadow = true;
  group.add(plaza);

  // Winding stepping-stone cobblestone path spanning left camp -> center shaft -> right curio shop
  const pathPoints = [
    [-9.2, 1.2], [-7.8, 1.5], [-6.4, 1.4], [-4.9, 1.2], [-3.5, 0.9],
    [3.4, 0.9], [4.9, 1.3], [6.4, 1.5], [7.9, 1.4], [9.3, 1.1],
    [-2.5, 2.2], [-3.2, 2.8], // spur to campfire
    [-1.4, -3.2], [1.4, -3.2], // subtle back stepping stones
  ];
  const rand = seeded(808);
  for (let i = 0; i < pathPoints.length; i++) {
    const [px, pz] = pathPoints[i];
    const stone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55 + rand() * 0.25, 0.62 + rand() * 0.22, 0.07, 7),
      i % 2 === 0 ? mats.cobbleStone : mats.cobbleWarm
    );
    stone.scale.set(1.22, 1.0, 0.84);
    stone.position.set(px, 0.035, pz);
    stone.rotation.y = rand() * Math.PI;
    stone.receiveShadow = true;
    group.add(stone);
  }

  // Flanking layered Ghibli woodland trees (framing left, right, and rear panorama without blocking sightline!)
  const treeSpecs = [
    // Far left woodland cluster
    [-15.4, -3.8, 1.28, 11],
    [-14.6, 1.4, 1.12, 12],
    [-13.5, -6.2, 1.05, 13],
    [-12.8, 5.4, 0.96, 14],
    [-16.6, -1.0, 1.18, 15],
    // Rear treeline framing the horizon
    [-9.8, -7.2, 1.15, 16],
    [-6.2, -7.8, 1.22, 17],
    [-2.4, -7.5, 0.95, 18],
    [2.6, -7.6, 1.08, 19],
    [6.5, -7.7, 1.24, 20],
    [10.4, -7.0, 1.12, 21],
    // Far right woodland cluster
    [14.2, -4.8, 1.22, 22],
    [15.8, -1.6, 1.3, 23],
    [14.8, 2.4, 1.08, 24],
    [12.6, 5.6, 0.92, 25],
  ];
  for (const [tx, tz, sc, sd] of treeSpecs) {
    const tree = createGhibliTree(mats, sc, sd);
    tree.position.set(tx, 0, tz);
    group.add(tree);
  }

  // Bushes, scattered boulders, stumps, and wildflowers
  const bushCoords = [
    [-13.2, -1.6, 1.0], [-11.8, 4.2, 0.85], [-8.8, -6.4, 1.1],
    [-1.4, -6.4, 0.9], [4.2, -6.6, 1.05], [12.4, -4.6, 0.95],
    [13.4, 3.8, 0.9], [10.6, 5.4, 0.78], [-6.2, 6.2, 0.82], [2.4, 6.4, 0.76],
  ];
  bushCoords.forEach(([bx, bz, sc], idx) => {
    const b = createBush(mats, sc, 40 + idx);
    b.position.set(bx, 0, bz);
    group.add(b);
  });

  const boulderCoords = [
    [-13.8, 3.6, 0.85], [-9.4, -5.8, 0.65], [3.6, -6.0, 0.72],
    [13.8, -2.5, 0.92], [11.6, 4.6, 0.62], [-2.2, 5.8, 0.55],
  ];
  boulderCoords.forEach(([rx, rz, sc], idx) => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(sc, 0), mats.boulder);
    rock.scale.set(1.25, 0.75, 1.05);
    rock.position.set(rx, sc * 0.34, rz);
    rock.rotation.set(idx * 0.5, idx * 1.1, idx * 0.3);
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);
  });

  // Decorative stumps & wildflower clusters
  for (const [sx, sz] of [[-12.2, -3.4], [12.8, 1.2], [-7.0, 6.0]]) {
    const st = createStump(mats, false);
    st.scale.setScalar(0.75);
    st.position.set(sx, 0, sz);
    group.add(st);
  }

  for (const [fx, fz, sd] of [
    [-6.2, 2.8, 91], [-2.2, 4.8, 92], [3.2, 4.4, 93],
    [8.8, -2.8, 94], [-8.8, -2.2, 95], [11.2, 3.4, 96],
  ]) {
    const flowers = createWildflowerPatch(mats, sd);
    flowers.position.set(fx, 0, fz);
    group.add(flowers);
  }

  // Campfire centerpiece
  const campfire = createCampfire(mats);
  group.add(campfire.group);

  return {
    group,
    campfire,
    update(elapsed) {
      campfire.update(elapsed);
    },
  };
}
