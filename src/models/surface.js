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
 * Applies warm sunlit crown -> cool shaded jade underside vertex colors to a foliage puff
 * for authentic Ghibli painted volume.
 */
function paintFoliageGeometry(geo, topHex, midHex, botHex) {
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cTop = new THREE.Color(topHex);
  const cMid = new THREE.Color(midHex);
  const cBot = new THREE.Color(botHex);
  const tmp = new THREE.Color();

  geo.computeBoundingBox();
  const minY = geo.boundingBox.min.y;
  const maxY = geo.boundingBox.max.y;
  const span = Math.max(0.001, maxY - minY);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Bias slightly toward warm sun (+X, +Y, +Z) vs cool shadow (-X, -Y, -Z)
    const h = THREE.MathUtils.clamp((y - minY) / span + (x * 0.14 + z * 0.1), 0, 1);
    if (h > 0.5) {
      tmp.copy(cMid).lerp(cTop, (h - 0.5) * 2);
    } else {
      tmp.copy(cBot).lerp(cMid, h * 2);
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

/**
 * Vertex-colored Ghibli broadleaf cluster tree with warm sunlit crown & cool jade underside.
 */
export function createGhibliTree(mats, scale = 1, seed = 1) {
  const rand = seeded(seed);
  const tree = new THREE.Group();

  const trunkH = 2.0 + rand() * 0.75;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, trunkH, 6), mats.bark);
  trunk.position.y = trunkH * 0.5;
  trunk.rotation.z = (rand() - 0.5) * 0.14;
  trunk.rotation.x = (rand() - 0.5) * 0.1;
  tree.add(trunk);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + rand() * 0.6;
    const root = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.65, 5), mats.bark);
    root.position.set(Math.cos(a) * 0.24, 0.18, Math.sin(a) * 0.24);
    root.rotation.z = -Math.cos(a) * 0.85;
    root.rotation.x = Math.sin(a) * 0.85;
    tree.add(root);
  }

  // Subtle tree-to-tree Ghibli palette shift (olive gold / spring meadow / lush sage)
  const palettes = [
    [0xb2d166, 0x79aa57, 0x3f6e59],
    [0xa4c960, 0x6ea058, 0x3b6c5a],
    [0xc1d56e, 0x85b158, 0x467456],
  ];
  const [topC, midC, botC] = palettes[Math.floor(rand() * palettes.length)];

  const puffs = [
    { x: -0.58, y: trunkH + 0.14, z: 0.28, r: 0.92 },
    { x: 0.56, y: trunkH + 0.12, z: -0.25, r: 0.88 },
    { x: 0.08, y: trunkH + 0.26, z: -0.52, r: 0.85 },
    { x: -0.18, y: trunkH + 0.58, z: 0.34, r: 0.96 },
    { x: 0.44, y: trunkH + 0.72, z: 0.18, r: 0.86 },
    { x: -0.02, y: trunkH + 1.12, z: -0.02, r: 0.96 },
  ];

  for (const p of puffs) {
    const geo = new THREE.IcosahedronGeometry(p.r, 1);
    geo.scale(1.08 + rand() * 0.14, 0.82 + rand() * 0.12, 1.05 + rand() * 0.14);
    paintFoliageGeometry(geo, topC, midC, botC);
    const mesh = new THREE.Mesh(geo, mats.foliageVC);
    mesh.position.set(
      p.x + (rand() - 0.5) * 0.18,
      p.y + (rand() - 0.5) * 0.12,
      p.z + (rand() - 0.5) * 0.18
    );
    mesh.rotation.set(rand() * 0.4, rand() * 2, rand() * 0.4);
    tree.add(mesh);
  }

  tree.scale.setScalar(scale);
  return enableShadows(tree, true, true);
}

/**
 * Tiered Low-Poly woodland pine tree for distant hills & treeline silhouette variety.
 */
export function createGhibliPine(mats, scale = 1, seed = 55) {
  const rand = seeded(seed);
  const g = new THREE.Group();

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 1.8, 6), mats.bark);
  trunk.position.y = 0.9;
  g.add(trunk);

  const tiers = [
    { y: 1.9, r: 1.38, h: 1.75 },
    { y: 3.05, r: 1.08, h: 1.6 },
    { y: 4.1, r: 0.76, h: 1.45 },
  ];
  for (const t of tiers) {
    const geo = new THREE.ConeGeometry(t.r, t.h, 7);
    paintFoliageGeometry(geo, 0x8db664, 0x56885d, 0x335d56);
    const cone = new THREE.Mesh(geo, mats.foliageVC);
    cone.position.y = t.y;
    cone.rotation.y = rand() * Math.PI;
    g.add(cone);
  }

  g.scale.setScalar(scale);
  return enableShadows(g, true, true);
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

function createRusticFence(mats, length = 3.2) {
  const g = new THREE.Group();
  const posts = Math.max(2, Math.round(length / 1.4) + 1);
  for (let i = 0; i < posts; i++) {
    const x = -length * 0.5 + (i / (posts - 1)) * length;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.88, 6), mats.woodDark);
    post.position.set(x, 0.44, 0);
    post.rotation.z = ((i % 2) - 0.5) * 0.06;
    g.add(post);
  }
  for (const ry of [0.34, 0.66]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(length + 0.2, 0.08, 0.065), mats.woodWarm);
    rail.position.y = ry;
    g.add(rail);
  }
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

  const stoneCount = 9;
  for (let i = 0; i < stoneCount; i++) {
    const a = (i / stoneCount) * Math.PI * 2;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22 + (i % 2) * 0.05, 0), mats.boulder);
    stone.scale.set(1.15, 0.72, 1.0);
    stone.position.set(Math.cos(a) * 0.78, 0.12, Math.sin(a) * 0.78);
    stone.rotation.set(i * 0.4, a, i * 0.2);
    group.add(stone);
  }

  const ash = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.08, 8), mats.cavernSoil);
  ash.position.y = 0.04;
  group.add(ash);

  for (let i = 0; i < 4; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 1.05, 6), mats.woodDark);
    const a = (i / 4) * Math.PI + 0.3;
    log.position.set(Math.cos(a) * 0.12, 0.22, Math.sin(a) * 0.12);
    log.rotation.z = Math.PI / 2 - 0.32;
    log.rotation.y = a;
    group.add(log);
  }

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

  const fireLight = new THREE.PointLight(0xff9d47, 5.2, 13, 1.6);
  fireLight.position.set(0, 1.05, 0);
  group.add(fireLight);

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
 */
export function createLumberCamp(mats) {
  const group = new THREE.Group();

  const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.5, 0.14, 9), mats.earthCliff);
  pad.position.y = 0.07;
  group.add(pad);

  const shed = new THREE.Group();
  shed.position.set(-0.55, 0.12, -0.45);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 1.85), mats.woodDark);
  deck.position.y = 0.08;
  shed.add(deck);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.65, 0.14), mats.woodWarm);
  backWall.position.set(0, 0.96, -0.82);
  shed.add(backWall);

  const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.85, 1.75), mats.woodWarm);
  sideWall.position.set(-1.1, 1.06, 0);
  shed.add(sideWall);

  for (const [px, pz, h] of [[-1.06, 0.82, 2.25], [1.06, 0.82, 2.25], [1.06, -0.82, 1.75]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, h, 6), mats.woodDark);
    post.position.set(px, h * 0.5 + 0.1, pz);
    shed.add(post);
  }

  // Dual-tone layered wooden shingle roof
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.82, 0.16, 2.38), mats.roofCedar);
  roof.position.set(0, 2.18, 0.02);
  roof.rotation.x = -0.25;
  shed.add(roof);

  for (const rz of [-0.55, 0.45]) {
    const course = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.08, 0.72), mats.roofCedarLight);
    course.position.set(0, 2.26 + rz * 0.25, rz);
    course.rotation.x = -0.25;
    shed.add(course);
  }

  const benchTop = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.1, 0.62), mats.woodPale);
  benchTop.position.set(0.05, 0.78, -0.35);
  shed.add(benchTop);
  for (const bx of [-0.62, 0.72]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.7, 0.5), mats.woodDark);
    leg.position.set(bx, 0.42, -0.35);
    shed.add(leg);
  }

  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.24, 6), mats.lanternGlow);
  lamp.position.set(1.06, 1.98, 0.96);
  shed.add(lamp);

  group.add(shed);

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

  const chopStump = createStump(mats, true);
  chopStump.position.set(0.35, 0.12, 1.25);
  group.add(chopStump);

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
 */
export function createCurioShop(mats) {
  const group = new THREE.Group();

  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.6, 0.2, 9), mats.cobbleWarm);
  base.position.y = 0.1;
  group.add(base);

  const porch = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 2.75), mats.woodDark);
  porch.position.set(0, 0.24, 0.12);
  group.add(porch);

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.85, 2.05), mats.plasterWarm);
  body.position.set(0, 1.24, -0.18);
  group.add(body);

  for (const [cx, cz] of [[-1.32, -1.2], [1.32, -1.2], [-1.32, 0.84], [1.32, 0.84]]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.95, 0.18), mats.woodDark);
    beam.position.set(cx, 1.26, cz);
    group.add(beam);
  }

  // Layered sage shingle pitched roof + warm timber ridge
  for (const side of [-1, 1]) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.16, 2.7), mats.roofSage);
    roof.position.set(side * 0.76, 2.66, -0.16);
    roof.rotation.z = -side * 0.56;
    group.add(roof);

    const upperTier = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 2.74), mats.roofSageLight);
    upperTier.position.set(side * 0.44, 2.9, -0.16);
    upperTier.rotation.z = -side * 0.56;
    group.add(upperTier);
  }

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 2.82), mats.woodDark);
  ridge.position.set(0, 3.2, -0.16);
  group.add(ridge);

  const gableGeo = new THREE.ConeGeometry(1.36, 1.05, 4);
  gableGeo.rotateY(Math.PI / 4);
  const gable = new THREE.Mesh(gableGeo, mats.woodPale);
  gable.scale.set(1.35, 1.0, 1.02);
  gable.position.set(0, 2.6, -0.18);
  group.add(gable);

  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.08, 1.18), mats.awningStripe);
  awning.position.set(0, 1.92, 1.24);
  awning.rotation.x = 0.34;
  group.add(awning);

  const valance = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.22, 0.06), mats.awningStripe);
  valance.position.set(0, 1.64, 1.78);
  group.add(valance);

  for (const sx of [-1.26, 1.26]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.55, 6), mats.woodDark);
    strut.position.set(sx, 1.05, 1.56);
    group.add(strut);
  }

  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.72, 0.58), mats.woodWarm);
  counter.position.set(0, 0.68, 1.18);
  group.add(counter);

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.09, 0.68), mats.woodPale);
  counterTop.position.set(0, 1.06, 1.18);
  group.add(counterTop);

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

  const win = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.66, 0.68), mats.windowGlow);
  win.position.set(-1.33, 1.32, -0.15);
  group.add(win);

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
 * 0F Buildable: 营地木屋 (with layered dual-tone terracotta roof shingles & chimney smoke)
 */
export function createCampCabin(mats) {
  const group = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.28, 2.35), mats.cobbleWarm);
  plinth.position.y = 0.14;
  group.add(plinth);

  const walls = new THREE.Mesh(new THREE.BoxGeometry(2.25, 1.52, 2.02), mats.woodWarm);
  walls.position.y = 1.02;
  group.add(walls);

  for (const cx of [-1.14, 1.14]) {
    for (const cy of [0.55, 0.95, 1.35]) {
      const notch = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.28, 6), mats.woodDark);
      notch.rotation.x = Math.PI / 2;
      notch.position.set(cx, cy, 0);
      group.add(notch);
    }
  }

  // Dual-tone steep terracotta shingle roof + timber ridge
  for (const side of [-1, 1]) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.16, 2.58), mats.roofTerracotta);
    roof.position.set(side * 0.68, 2.46, 0);
    roof.rotation.z = -side * 0.72;
    group.add(roof);

    const eaveBand = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 2.62), mats.roofTerracottaDark);
    eaveBand.position.set(side * 0.96, 2.19, 0);
    eaveBand.rotation.z = -side * 0.72;
    group.add(eaveBand);
  }

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 2.68), mats.woodDark);
  ridge.position.set(0, 3.16, 0);
  group.add(ridge);

  const gableGeo = new THREE.ConeGeometry(1.18, 1.32, 4);
  gableGeo.rotateY(Math.PI / 4);
  const gable = new THREE.Mesh(gableGeo, mats.woodPale);
  gable.scale.set(1.32, 1.0, 1.18);
  gable.position.set(0, 2.42, 0);
  group.add(gable);

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.06, 0.1), mats.woodDark);
  door.position.set(-0.34, 0.82, 1.02);
  group.add(door);

  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), mats.brass);
  knob.position.set(-0.14, 0.8, 1.1);
  group.add(knob);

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

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.55, 0.46), mats.boulder);
  chimney.position.set(0.66, 2.75, -0.45);
  group.add(chimney);

  const chimneyRim = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.56), mats.cobbleWarm);
  chimneyRim.position.set(0.66, 3.55, -0.45);
  group.add(chimneyRim);

  const cabinLight = new THREE.PointLight(0xffc978, 2.0, 7.5, 1.6);
  cabinLight.position.set(0.45, 1.15, 1.45);
  group.add(cabinLight);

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
 * Evaluates rolling 0F hillside terrain height at world (x, z).
 * - Playable clearing (elliptical r <= 14.8): strictly flat y = 0.0
 * - Central shaft mouth (r < 2.0): depressed into the open vertical rock shaft
 * - Outer rolling hills (r > 15): gentle Low-Poly hills rising higher behind & beside camp,
 *   staying low in front so the camera never gets obstructed!
 */
export function sampleSurfaceHeight(x, z) {
  const ds = Math.hypot(x - SHAFT_POS.x, z - SHAFT_POS.z);
  if (ds < 1.95) {
    return -2.4 * (1 - ds / 1.95);
  }
  const rEllip = Math.hypot(x / 16.5, z / 10.5);
  if (rEllip <= 0.95) return 0;

  const t = Math.min(1, (rEllip - 0.95) / 1.85);
  const smooth = t * t * (3 - 2 * t);
  // Keep front foreground (+Z) low and gentle; build lush hills in rear (-Z) and flanks (+/-X)
  const dirWeight = z > 10 ? 0.24 : z < -6 ? 1.35 : 0.85;
  const wave =
    Math.sin(x * 0.055 + 0.5) * Math.cos(z * 0.065) * 4.5 +
    Math.sin(x * 0.11 - z * 0.09) * 2.2 +
    5.4;
  return Math.max(-0.4, smooth * dirWeight * wave);
}

/**
 * Creates the infinite rolling 0F Surface Woodland Earth (300x300 radius 150),
 * far misty hills & pine/broadleaf forests, rustic wooden fences, grass tufts,
 * pebbles, paths & campfire.
 */
export function createSurfaceEnvironment(mats) {
  const group = new THREE.Group();

  // Vast infinite-horizon terrain mesh (300 x 300) with vertex colors
  const terrainGeo = new THREE.PlaneGeometry(300, 300, 108, 108);
  terrainGeo.rotateX(-Math.PI / 2);
  const pos = terrainGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cClearing = new THREE.Color(0xf6f6e6); // Warm sunlit meadow tint
  const cMidGrass = new THREE.Color(0xdbe8cc); // Lush mid-meadow
  const cHill = new THREE.Color(0xb6d3ba); // Cooler sage hillside
  const cFar = new THREE.Color(0x9bc4c4); // Misty teal-sage distant ridge
  const tmpC = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = sampleSurfaceHeight(x, z);
    pos.setY(i, y);

    const dist = Math.hypot(x, z);
    if (dist < 14) {
      const sunPatch = 0.5 + 0.5 * Math.sin(x * 0.22 + z * 0.18);
      tmpC.copy(cMidGrass).lerp(cClearing, 0.45 + 0.4 * sunPatch);
    } else if (dist < 42) {
      tmpC.copy(cMidGrass).lerp(cHill, (dist - 14) / 28);
    } else {
      tmpC.copy(cHill).lerp(cFar, Math.min(1, (dist - 42) / 55));
    }
    colors[i * 3] = tmpC.r;
    colors[i * 3 + 1] = tmpC.g;
    colors[i * 3 + 2] = tmpC.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrain = new THREE.Mesh(terrainGeo, mats.grassTop);
  terrain.receiveShadow = true;
  group.add(terrain);

  // Central stone plaza ring around the open shaft mouth (4 wide stone slabs leaving shaft open!)
  const plazaSlabs = [
    [0, SHAFT_POS.z + 2.75, 4.8, 0.08, 1.7],
    [0, SHAFT_POS.z - 2.75, 4.8, 0.08, 1.5],
    [-2.85, SHAFT_POS.z, 1.7, 0.08, 4.6],
    [2.85, SHAFT_POS.z, 1.7, 0.08, 4.6],
  ];
  for (const [px, pz, w, h, d] of plazaSlabs) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.cobbleStone);
    slab.position.set(px, 0.035, pz);
    slab.receiveShadow = true;
    group.add(slab);
  }

  // Winding stepping-stone cobblestone path spanning left camp -> center shaft -> right curio shop
  const pathPoints = [
    [-9.2, 1.2], [-7.8, 1.5], [-6.4, 1.4], [-4.9, 1.2], [-3.5, 0.9],
    [3.4, 0.9], [4.9, 1.3], [6.4, 1.5], [7.9, 1.4], [9.3, 1.1],
    [-2.5, 2.2], [-3.2, 2.8],
    [-1.4, -3.5], [1.4, -3.5],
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

  // Rustic split-rail wooden fences framing meadow edges
  const fenceSpecs = [
    [-12.4, 5.4, 3.0, 0.32],
    [-5.8, 7.6, 3.6, 0.06],
    [4.4, 7.5, 3.4, -0.1],
    [12.4, 5.6, 2.8, -0.36],
    [-10.2, -6.5, 3.2, -0.22],
    [9.8, -6.4, 3.2, 0.24],
  ];
  for (const [fx, fz, len, rot] of fenceSpecs) {
    const f = createRusticFence(mats, len);
    f.position.set(fx, sampleSurfaceHeight(fx, fz), fz);
    f.rotation.y = rot;
    group.add(f);
  }

  // Close camp framing woodland (mix of Ghibli broadleaf trees & slender pines)
  const nearTrees = [
    [-15.4, -3.8, 1.28, 11, false],
    [-14.6, 1.4, 1.12, 12, false],
    [-13.5, -6.6, 1.15, 13, true],
    [-13.2, 5.4, 0.96, 14, false],
    [-17.0, -0.8, 1.25, 15, true],
    [-9.8, -7.8, 1.18, 16, false],
    [-6.2, -8.5, 1.28, 17, true],
    [-2.2, -8.2, 1.02, 18, false],
    [2.6, -8.4, 1.15, 19, true],
    [6.5, -8.2, 1.24, 20, false],
    [10.6, -7.5, 1.18, 21, true],
    [14.2, -4.8, 1.22, 22, false],
    [16.0, -1.4, 1.32, 23, true],
    [14.8, 2.6, 1.08, 24, false],
    [13.4, 5.8, 0.94, 25, false],
  ];
  for (const [tx, tz, sc, sd, isPine] of nearTrees) {
    const tree = isPine ? createGhibliPine(mats, sc, sd) : createGhibliTree(mats, sc, sd);
    tree.position.set(tx, sampleSurfaceHeight(tx, tz) - 0.12, tz);
    group.add(tree);
  }

  // Distant hillside forest silhouettes melting naturally into Shinkai sky-cyan fog!
  const hillRand = seeded(909);
  const farPineGeo = paintFoliageGeometry(new THREE.ConeGeometry(1.5, 4.4, 7), 0x8eb868, 0x55875e, 0x35615a);
  const farCrownGeo = paintFoliageGeometry(new THREE.IcosahedronGeometry(1.55, 1), 0xa8cc66, 0x6ea05b, 0x3f6e5c);
  const farTrunkGeo = new THREE.CylinderGeometry(0.18, 0.3, 2.2, 5);

  for (let i = 0; i < 42; i++) {
    const ang = -Math.PI * 1.12 + hillRand() * Math.PI * 1.24;
    const dist = 20 + hillRand() * 52;
    const tx = Math.cos(ang) * dist * 1.22;
    const tz = Math.sin(ang) * dist;
    if (tz > 12) continue;
    const ty = sampleSurfaceHeight(tx, tz);
    const sc = 1.05 + hillRand() * 1.15;

    const tree = new THREE.Group();
    const tr = new THREE.Mesh(farTrunkGeo, mats.bark);
    tr.position.y = 1.1;
    tree.add(tr);

    const isPine = hillRand() > 0.4;
    const crown = new THREE.Mesh(isPine ? farPineGeo : farCrownGeo, mats.foliageVC);
    crown.position.y = isPine ? 3.2 : 2.9;
    crown.scale.set(1, isPine ? 1 : 0.85, 1);
    tree.add(crown);

    tree.scale.setScalar(sc);
    tree.position.set(tx, ty - 0.25, tz);
    tree.rotation.y = hillRand() * Math.PI * 2;
    group.add(tree);
  }

  // Low instanced grass tufts across the meadow clearing (1 draw call!)
  const tuftGeo = new THREE.ConeGeometry(0.11, 0.34, 4);
  tuftGeo.translate(0, 0.17, 0);
  const tuftCount = 140;
  const tuftInst = new THREE.InstancedMesh(tuftGeo, mats.grassBlade, tuftCount);
  const dummy = new THREE.Object3D();
  const tRand = seeded(615);
  let placed = 0;
  for (let i = 0; i < 220 && placed < tuftCount; i++) {
    const gx = (tRand() - 0.5) * 32;
    const gz = (tRand() - 0.5) * 20;
    if (Math.hypot(gx - SHAFT_POS.x, gz - SHAFT_POS.z) < 4.2) continue;
    const gy = sampleSurfaceHeight(gx, gz);
    dummy.position.set(gx, gy, gz);
    dummy.rotation.set((tRand() - 0.5) * 0.28, tRand() * Math.PI * 2, (tRand() - 0.5) * 0.28);
    const s = 0.75 + tRand() * 0.85;
    dummy.scale.set(s, s * (0.8 + tRand() * 0.5), s);
    dummy.updateMatrix();
    tuftInst.setMatrixAt(placed++, dummy.matrix);
  }
  tuftInst.count = placed;
  tuftInst.receiveShadow = true;
  group.add(tuftInst);

  // Scattered small meadow pebbles (1 instanced draw call)
  const pebGeo = new THREE.DodecahedronGeometry(0.16, 0);
  const pebCount = 44;
  const pebInst = new THREE.InstancedMesh(pebGeo, mats.pebbleLight, pebCount);
  for (let i = 0; i < pebCount; i++) {
    const px = (tRand() - 0.5) * 30;
    const pz = (tRand() - 0.5) * 18;
    const py = sampleSurfaceHeight(px, pz);
    dummy.position.set(px, py + 0.04, pz);
    dummy.rotation.set(tRand() * 3, tRand() * 3, tRand() * 3);
    dummy.scale.set(0.9 + tRand() * 0.9, 0.45 + tRand() * 0.35, 0.8 + tRand() * 0.8);
    dummy.updateMatrix();
    pebInst.setMatrixAt(i, dummy.matrix);
  }
  pebInst.receiveShadow = true;
  group.add(pebInst);

  // Bushes, boulders, stumps, and wildflowers
  const bushCoords = [
    [-13.2, -1.6, 1.0], [-11.8, 4.2, 0.85], [-8.8, -6.4, 1.1],
    [-1.4, -6.8, 0.9], [4.2, -6.8, 1.05], [12.4, -4.6, 0.95],
    [13.4, 3.8, 0.9], [10.6, 5.8, 0.78], [-6.2, 6.6, 0.82], [2.4, 6.8, 0.76],
  ];
  bushCoords.forEach(([bx, bz, sc], idx) => {
    const b = createBush(mats, sc, 40 + idx);
    b.position.set(bx, sampleSurfaceHeight(bx, bz), bz);
    group.add(b);
  });

  const boulderCoords = [
    [-13.8, 3.6, 0.85], [-9.4, -5.8, 0.65], [3.6, -6.2, 0.72],
    [13.8, -2.5, 0.92], [11.6, 4.6, 0.62], [-2.2, 6.2, 0.55],
  ];
  boulderCoords.forEach(([rx, rz, sc], idx) => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(sc, 0), mats.boulder);
    rock.scale.set(1.25, 0.75, 1.05);
    rock.position.set(rx, sampleSurfaceHeight(rx, rz) + sc * 0.32, rz);
    rock.rotation.set(idx * 0.5, idx * 1.1, idx * 0.3);
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);
  });

  for (const [sx, sz] of [[-12.2, -3.4], [12.8, 1.2], [-7.0, 6.4]]) {
    const st = createStump(mats, false);
    st.scale.setScalar(0.75);
    st.position.set(sx, sampleSurfaceHeight(sx, sz), sz);
    group.add(st);
  }

  for (const [fx, fz, sd] of [
    [-6.2, 2.8, 91], [-2.2, 4.8, 92], [3.2, 4.4, 93],
    [8.8, -2.8, 94], [-8.8, -2.2, 95], [11.2, 3.4, 96],
    [-4.8, -5.6, 97], [4.6, -5.4, 98], [-11.0, 6.2, 99],
  ]) {
    const flowers = createWildflowerPatch(mats, sd);
    flowers.position.set(fx, sampleSurfaceHeight(fx, fz), fz);
    group.add(flowers);
  }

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
