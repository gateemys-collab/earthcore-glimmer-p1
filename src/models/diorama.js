import * as THREE from 'three';
import { CAMPFIRE_POS, CAVE_LIGHTS, LAYER_Y } from '../config.js';
import { createSoftGlowTexture } from '../textures.js';
import { createCrystalCluster, createRiverBoatWithBeaver } from './river_cavern.js';
import { createMossHollow, createMushroomBed, createRootCollector } from './cavern.js';
import { createCampCabin, createCampfire, createCurioShop } from './surface.js';

function seeded(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function setShadows(obj, cast = true, receive = true) {
  obj.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = cast;
      c.receiveShadow = receive;
    }
  });
  return obj;
}

export function sampleDioramaRiverZ(x) {
  return 3.15 + Math.sin(x * 0.24) * 0.68;
}

/**
 * Create a sculpted 3D rounded-rectangle cross-section slab with a hollow central shaft cutout
 * so the ladder & winch elevator visibly pierce straight through every floor!
 */
function createSlottedSlab(width, depth, thickness, mat, holeW = 3.9, holeD = 2.9, holeZ = -0.6) {
  const g = new THREE.Group();
  const halfW = width * 0.5;
  const halfD = depth * 0.5;
  const hMinX = -holeW * 0.5;
  const hMaxX = holeW * 0.5;
  const hMinZ = holeZ - holeD * 0.5;
  const hMaxZ = holeZ + holeD * 0.5;

  // Left solid wing
  const leftW = hMinX - (-halfW);
  const leftMesh = new THREE.Mesh(new THREE.BoxGeometry(leftW, thickness, depth), mat);
  leftMesh.position.set(-halfW + leftW * 0.5, -thickness * 0.5, 0);
  g.add(leftMesh);

  // Right solid wing
  const rightW = halfW - hMaxX;
  const rightMesh = new THREE.Mesh(new THREE.BoxGeometry(rightW, thickness, depth), mat);
  rightMesh.position.set(hMaxX + rightW * 0.5, -thickness * 0.5, 0);
  g.add(rightMesh);

  // Back center bridge behind shaft
  const backD = hMinZ - (-halfD);
  if (backD > 0.1) {
    const backMesh = new THREE.Mesh(new THREE.BoxGeometry(holeW, thickness, backD), mat);
    backMesh.position.set(0, -thickness * 0.5, -halfD + backD * 0.5);
    g.add(backMesh);
  }

  // Front center bridge in front of shaft
  const frontD = halfD - hMaxZ;
  if (frontD > 0.1) {
    const frontMesh = new THREE.Mesh(new THREE.BoxGeometry(holeW, thickness, frontD), mat);
    frontMesh.position.set(0, -thickness * 0.5, hMaxZ + frontD * 0.5);
    g.add(frontMesh);
  }

  return setShadows(g, true, true);
}

/**
 * Sculpted tapered CatmullRomCurve3 root geometry (organic gnarled Ghibli roots).
 */
function createTaperedRootMesh(curve, mat, rStart, rEnd, segs = 16, radSegs = 7) {
  const frames = curve.computeFrenetFrames(segs, false);
  const positions = [];
  const uvs = [];
  const indices = [];
  const pt = new THREE.Vector3();
  const n = new THREE.Vector3();

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    curve.getPointAt(t, pt);
    const radius = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(t, 0.85));
    const N = frames.normals[i];
    const B = frames.binormals[i];
    for (let j = 0; j <= radSegs; j++) {
      const a = (j / radSegs) * Math.PI * 2;
      const sin = Math.sin(a);
      const cos = Math.cos(a);
      n.set(
        cos * N.x + sin * B.x,
        cos * N.y + sin * B.y,
        cos * N.z + sin * B.z
      ).normalize();
      positions.push(pt.x + n.x * radius, pt.y + n.y * radius, pt.z + n.z * radius);
      uvs.push(j / radSegs, t * 3);
    }
  }

  const stride = radSegs + 1;
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * 0F Landmark: Giant Mother Tree whose trunk crowns 0F while its gnarled roots visibly punch into -1F!
 */
export function createSunMotherTree(mats) {
  const g = new THREE.Group();

  // Wide buttress root base on 0F
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 1.18, 3.2, 8), mats.bark);
  trunk.position.y = 1.55;
  g.add(trunk);

  // Layered lush Ghibli foliage crown
  const canopySpecs = [
    [0, 3.85, 0, 2.25, mats.foliageLight],
    [-1.4, 3.3, 0.75, 1.48, mats.foliageMid],
    [1.45, 3.45, 0.65, 1.52, mats.foliageLight],
    [-0.75, 3.5, -1.25, 1.5, mats.foliageDeep],
    [0.95, 3.25, -1.15, 1.42, mats.foliageMid],
    [0, 5.15, -0.15, 1.45, mats.foliageLight],
  ];
  for (const [cx, cy, cz, cr, mat] of canopySpecs) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 1), mat);
    puff.scale.set(1.08, 0.86, 1.05);
    puff.position.set(cx, cy, cz);
    g.add(puff);
  }

  // Hanging golden sun-fruit / lanterns nestled in branches
  const orbs = [];
  for (const [ox, oy, oz] of [[-1.3, 2.6, 1.15], [1.25, 2.75, 1.05], [0.1, 2.5, 1.4]]) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 7), mats.sunSapGlow);
    orb.position.set(ox, oy, oz);
    g.add(orb);
    orbs.push(orb);
  }

  // Cozy stump bench & stacked timber next to the Mother Tree
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.45, 7), mats.bark);
  stump.position.set(1.65, 0.22, 1.1);
  g.add(stump);

  g.userData.update = (elapsed) => {
    g.rotation.z = Math.sin(elapsed * 0.9) * 0.012;
    orbs.forEach((o, i) => {
      o.scale.setScalar(0.92 + 0.16 * Math.sin(elapsed * 2.4 + i * 1.4));
    });
  };
  return setShadows(g, true, true);
}

/**
 * 0F Buildable: 阳光引光亭 (Sunlight Refraction Glass Pavilion)
 * Refracts daylight into -1F to permanently boost subterranean growth!
 */
export function createSunGreenhouse(mats) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.92, 0.24, 8), mats.stoneLight);
  base.position.y = 0.12;
  g.add(base);

  const frame = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.48, 1.65, 6), mats.clearGlass);
  frame.position.y = 1.06;
  g.add(frame);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 1.75, 5), mats.woodWarm);
    post.position.set(Math.cos(a) * 1.42, 1.1, Math.sin(a) * 1.42);
    g.add(post);
  }

  const dome = new THREE.Mesh(new THREE.ConeGeometry(1.72, 1.15, 6), mats.clearGlass);
  dome.position.y = 2.45;
  g.add(dome);
  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), mats.brass);
  finial.position.y = 3.15;
  g.add(finial);

  // Floating golden sun-prism inside
  const sunPrism = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), mats.sunSapGlow);
  sunPrism.position.y = 1.35;
  g.add(sunPrism);

  // Potted sprouts around interior
  for (const [px, pz] of [[-0.65, 0.55], [0.68, 0.5], [0, -0.7]]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.28, 6), mats.terracottaPot);
    pot.position.set(px, 0.38, pz);
    const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), mats.foliageLight);
    leaf.position.set(px, 0.66, pz);
    g.add(pot, leaf);
  }

  g.userData.update = (elapsed) => {
    sunPrism.rotation.y = elapsed * 1.25;
    sunPrism.position.y = 1.35 + Math.sin(elapsed * 2.1) * 0.1;
  };
  return setShadows(g, true, true);
}

/**
 * -2F Landmark: 冰蓝晶脉矿棚 (Crystal Vein Mine — clean ceiling clearance)
 */
export function createCrystalVeinMine(mats) {
  const g = new THREE.Group();
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.22, 0.18, 8), mats.riverSlateMid);
  pad.position.y = 0.09;
  g.add(pad);

  const cluster = createCrystalCluster(mats, 0.78, 88);
  cluster.position.set(-0.38, 0.32, -0.15);
  g.add(cluster);

  for (const [px, pz] of [[-1.25, -0.8], [0.55, -0.8], [-1.25, 0.72], [0.55, 0.72]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 2.35, 6), mats.woodDark);
    post.position.set(px, 1.28, pz);
    g.add(post);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.14, 1.85), mats.roofCedar);
  roof.position.set(-0.35, 2.52, -0.04);
  roof.rotation.x = -0.14;
  g.add(roof);

  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), mats.lanternGlow);
  lamp.position.set(0.55, 2.12, 0.78);
  g.add(lamp);

  // Miniature crystal ore cart
  const cart = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.44, 0.62), mats.woodWarm);
  cart.position.set(1.05, 0.44, 0.45);
  cart.rotation.y = -0.35;
  g.add(cart);
  const shard = createCrystalCluster(mats, 0.34, 93);
  shard.position.set(1.05, 0.64, 0.45);
  g.add(shard);

  g.userData.update = (elapsed) => {
    for (const c of cluster.userData.crystalMats) {
      c.mat.emissiveIntensity = c.base * (0.86 + 0.25 * Math.sin(elapsed * 2.2 + c.ph));
    }
  };
  return setShadows(g, true, true);
}

/**
 * -2F Core Cross-Layer Synergy Building: 水力水车水泵 (Hydraulic Waterwheel Pump)
 * Spins continuously in the cerulean river & visibly drives water UP the copper pipe to -1F!
 */
export function createWaterwheelPump(mats) {
  const g = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.24, 2.25), mats.riverSlateMid);
  plinth.position.y = 0.12;
  g.add(plinth);

  const mill = new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.52, 1.75), mats.woodWarm);
  mill.position.set(-0.28, 0.98, -0.08);
  g.add(mill);

  for (const side of [-1, 1]) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 2.18), mats.roofSage);
    roof.position.set(-0.28 + side * 0.56, 2.24, -0.08);
    roof.rotation.z = -side * 0.64;
    g.add(roof);
  }
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 0.1), mats.windowGlow);
  win.position.set(-0.28, 1.12, 0.82);
  g.add(win);

  // Brass Hydraulic Pressure Cylinder pumping upward
  const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 1.35, 8), mats.copperPipe);
  cylinder.position.set(-1.35, 0.88, -0.15);
  g.add(cylinder);
  const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.72, 8), mats.brass);
  piston.position.set(-1.35, 1.68, -0.15);
  g.add(piston);
  const gaugeOrb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), mats.waterPulse);
  gaugeOrb.position.set(-1.35, 2.18, -0.15);
  g.add(gaugeOrb);

  // Giant Spinning Wooden Waterwheel
  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(1.05, 1.15, 0.2);

  const outerRim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.085, 6, 14), mats.woodDark);
  outerRim.rotation.y = Math.PI / 2;
  wheelPivot.add(outerRim);
  const innerRim = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.055, 5, 12), mats.woodWarm);
  innerRim.rotation.y = Math.PI / 2;
  wheelPivot.add(innerRim);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.9, 0.08), mats.woodWarm);
    spoke.rotation.x = a;
    wheelPivot.add(spoke);
    const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.28), mats.woodPale);
    paddle.position.set(0, Math.sin(a) * 0.95, Math.cos(a) * 0.95);
    paddle.rotation.x = -a;
    wheelPivot.add(paddle);
  }
  g.add(wheelPivot);

  g.userData.update = (elapsed, dt) => {
    wheelPivot.rotation.x += dt * 1.9;
    piston.position.y = 1.62 + Math.sin(elapsed * 4.2) * 0.18;
    gaugeOrb.scale.setScalar(0.9 + 0.18 * Math.sin(elapsed * 4.2));
  };
  return setShadows(g, true, true);
}

/**
 * -2F Buildable: 河狸船屋 (Cozy Stilt Beaver Boathouse)
 */
export function createBeaverBoathouse(mats) {
  const g = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.16, 2.25), mats.woodDark);
  deck.position.y = 0.34;
  g.add(deck);

  for (const [px, pz] of [[-1.18, -0.98], [1.18, -0.98], [-1.18, 0.98], [1.18, 0.98]]) {
    const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.52, 6), mats.bark);
    piling.position.set(px, 0.24, pz);
    g.add(piling);
  }
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.32, 1.65), mats.woodWarm);
  cabin.position.set(0, 1.08, -0.15);
  g.add(cabin);

  for (const side of [-1, 1]) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.14, 2.08), mats.roofTerracotta);
    roof.position.set(side * 0.58, 2.18, -0.15);
    roof.rotation.z = -side * 0.62;
    g.add(roof);
  }
  const porthole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.1, 10), mats.windowGlow);
  porthole.rotation.x = Math.PI / 2;
  porthole.position.set(0.42, 1.15, 0.68);
  g.add(porthole);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.05, 6, 10), mats.roofTerracotta);
  ring.position.set(-1.05, 1.08, 0.55);
  g.add(ring);

  return setShadows(g, true, true);
}

/**
 * Unified builder factory for all differentiated buildings across 0F / -1F / -2F
 */
export function createFacilityMesh(type, mats) {
  switch (type) {
    case 'sun_tree':
      return createSunMotherTree(mats);
    case 'curio_shop':
      return createCurioShop(mats);
    case 'camp_cabin':
      return createCampCabin(mats);
    case 'sun_greenhouse':
      return createSunGreenhouse(mats);
    case 'root_tap':
      return createRootCollector(mats);
    case 'mushroom_bed':
      return createMushroomBed(mats);
    case 'moss_hollow':
      return createMossHollow(mats);
    case 'crystal_vein':
      return createCrystalVeinMine(mats);
    case 'waterwheel_pump':
      return createWaterwheelPump(mats);
    case 'beaver_dock':
      return createBeaverBoathouse(mats);
    default:
      return createCampCabin(mats);
  }
}

/**
 * Organic plot marker tailored to each floor (grassy pebble ring on 0F, mossy ring on -1F, wooden pier ring on -2F)
 */
export function createOrganicPlotMarker(layer, radius, mats) {
  const g = new THREE.Group();

  const padMat = layer === 0 ? mats.plotSoilSurface : layer === -1 ? mats.plotSoilCavern : mats.plotSoilRiver;
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.88, radius * 0.94, 0.08, 12), padMat);
  pad.position.y = 0.04;
  pad.receiveShadow = true;
  g.add(pad);

  const stoneMat = layer === 0 ? mats.pebbleLight : layer === -1 ? mats.pebbleMoss : mats.riverSlateMid;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.17, 0), stoneMat);
    pebble.scale.set(1.15, 0.55, 1.0);
    pebble.position.set(Math.cos(a) * radius * 0.9, 0.08, Math.sin(a) * radius * 0.9);
    g.add(pebble);
  }

  // Soft warm/cyan inviting halo ring
  const haloMat = new THREE.MeshBasicMaterial({
    color: layer === -2 ? 0x8deaff : 0xffe4a8,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const halo = new THREE.Mesh(new THREE.RingGeometry(radius * 0.72, radius * 0.94, 24), haloMat);
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.095;
  g.add(halo);

  // Cute wooden signpost
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.65, 5), mats.woodDark);
  post.position.set(radius * 0.74, 0.34, radius * 0.44);
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.28, 0.06), mats.woodPale);
  board.position.set(radius * 0.74, 0.6, radius * 0.44);
  board.rotation.y = -0.35;
  g.add(post, board);

  const hit = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.05, radius * 1.05, 0.45, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 0.22;
  g.add(hit);

  g.userData.haloMat = haloMat;
  return g;
}

/**
 * Clickable floating Drift Crate for -2F River Salvage!
 */
export function createDriftCrate(mats) {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.48, 0.68), mats.woodWarm);
  box.position.y = 0.22;
  g.add(box);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.09, 0.72), mats.woodDark);
  strap.position.y = 0.24;
  g.add(strap);

  // Glowing ice-blue crystal peeking out of the drift crate so it's irresistibly clickable!
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mats.crystalIce);
  crystal.scale.set(0.85, 1.35, 0.85);
  crystal.position.set(0, 0.58, 0);
  g.add(crystal);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.48, 0.64, 16),
    new THREE.MeshBasicMaterial({
      color: 0x99f2ff,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.08;
  g.add(ring);

  const hit = new THREE.Mesh(
    new THREE.SphereGeometry(0.82, 8, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 0.35;
  g.add(hit);

  g.userData.crystal = crystal;
  g.userData.ring = ring;
  return setShadows(g, true, true);
}

/**
 * Interactive 3D Cave Lighting Fixtures (Hanging Amber Lanterns in -1F & Crystal Beacons in -2F)
 * Always keeps PointLight.visible = true and smoothly lerps intensity 0 <-> target so ZERO shader recompiles occur!
 */
export function createCaveLightFixtures(mats) {
  const group = new THREE.Group();
  const fixtures = new Map();

  for (const cfg of CAVE_LIGHTS) {
    const node = new THREE.Group();
    node.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);

    const bulbMat = mats.lampUnlit.clone();
    const isCyan = cfg.style === 'cyan';

    if (cfg.layer === -1) {
      // Ornate hanging ceiling lantern suspended from -1F cave roof
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.8, 5), mats.ironDark);
      chain.position.y = 1.85;
      node.add(chain);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.36, 7), mats.ironDark);
      cap.position.y = 0.45;
      node.add(cap);

      const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 1), bulbMat);
      bulb.scale.set(0.95, 1.25, 0.95);
      bulb.position.y = -0.05;
      node.add(bulb);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.16, 7), mats.ironDark);
      base.position.y = -0.52;
      node.add(base);
    } else {
      // Sculpted pedestal Crystal Beacon standing on -2F cavern shelf
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.56, 3.8, 7), mats.riverSlateMid);
      ped.position.y = -2.2;
      node.add(ped);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 6, 10), mats.brass);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = -0.32;
      node.add(collar);

      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), bulbMat);
      crystal.scale.set(0.85, 1.48, 0.85);
      crystal.position.y = 0.25;
      node.add(crystal);
    }

    // Inviting pulsing ring when OFF (beckons player to click and switch the light ON!)
    const cueMat = new THREE.MeshBasicMaterial({
      color: isCyan ? 0x8ef2ff : 0xffd27a,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const cueRing = new THREE.Mesh(new THREE.RingGeometry(0.58, 0.78, 22), cueMat);
    cueRing.position.y = 0.05;
    node.add(cueRing);

    // Expanding burst wave played when turning a light ON
    const waveMat = new THREE.MeshBasicMaterial({
      color: isCyan ? 0x9cf4ff : 0xffe29c,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const waveRing = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.05, 24), waveMat);
    waveRing.rotation.x = -Math.PI / 2;
    waveRing.position.y = cfg.layer === -1 ? -4.2 : -3.4;
    waveRing.visible = false;
    node.add(waveRing);

    // Real PointLight (ALWAYS visible = true! Only intensity animates 0 <-> targetIntensity!)
    const light = new THREE.PointLight(cfg.color, 0, cfg.distance, 1.2);
    light.position.set(0, cfg.layer === -1 ? -1.4 : 0.4, 0.8);
    node.add(light);

    // Generous clickable hitbox
    const hit = new THREE.Mesh(
      new THREE.SphereGeometry(1.45, 8, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    node.add(hit);

    node.traverse((c) => {
      if (c.isMesh) c.userData.interactive = { kind: 'cave_light', lightId: cfg.id, layer: cfg.layer };
    });

    group.add(node);
    fixtures.set(cfg.id, {
      cfg,
      node,
      bulbMat,
      light,
      cueRing,
      cueMat,
      waveRing,
      waveMat,
      isOn: false,
      currentIntensity: 0,
      burstTimer: 0,
    });
  }

  function syncLightState(id, isOn, triggerBurst = false) {
    const f = fixtures.get(id);
    if (!f) return;
    f.isOn = Boolean(isOn);
    if (triggerBurst && f.isOn) {
      f.burstTimer = 0.55;
      f.waveRing.visible = true;
    }
  }

  function update(elapsed, dt, camera) {
    const colUnlit = new THREE.Color(0x4f6166);
    const colEmissiveOff = new THREE.Color(0x2c4248);
    const colAmber = new THREE.Color(0xfff2cc);
    const colAmberEm = new THREE.Color(0xffb84d);
    const colCyan = new THREE.Color(0xe6feff);
    const colCyanEm = new THREE.Color(0x64e6ff);

    for (const f of fixtures.values()) {
      const targetInt = f.isOn
        ? f.cfg.intensity * (0.95 + 0.07 * Math.sin(elapsed * 2.3 + f.cfg.pos[0]))
        : 0.0;
      f.currentIntensity = THREE.MathUtils.lerp(f.currentIntensity, targetInt, Math.min(1, dt * 6.0));
      f.light.intensity = f.currentIntensity;

      const litRatio = Math.min(1, f.currentIntensity / Math.max(f.cfg.intensity, 1));
      const isCyan = f.cfg.style === 'cyan';
      f.bulbMat.color.copy(colUnlit).lerp(isCyan ? colCyan : colAmber, litRatio);
      f.bulbMat.emissive.copy(colEmissiveOff).lerp(isCyan ? colCyanEm : colAmberEm, litRatio);
      f.bulbMat.emissiveIntensity = THREE.MathUtils.lerp(0.32, 2.75, litRatio);

      // Billboard pulsing invitation ring when OFF so player immediately spots switchable lamps!
      f.cueRing.visible = !f.isOn;
      if (!f.isOn) {
        if (camera) f.cueRing.quaternion.copy(camera.quaternion);
        const pulse = 0.88 + 0.24 * Math.sin(elapsed * 3.1 + f.cfg.pos[0]);
        f.cueRing.scale.setScalar(pulse);
        f.cueMat.opacity = 0.48 + 0.35 * Math.sin(elapsed * 3.1 + f.cfg.pos[0]);
      }

      // Crisp expanding warm/cyan light ripple when turned ON
      if (f.burstTimer > 0) {
        f.burstTimer = Math.max(0, f.burstTimer - dt);
        const p = 1 - f.burstTimer / 0.55;
        f.waveRing.visible = true;
        f.waveRing.scale.setScalar(1 + p * 7.5);
        f.waveMat.opacity = (1 - p) * 0.55;
      } else {
        f.waveRing.visible = false;
        f.waveMat.opacity = 0;
      }

      // Gentle sway on -1F hanging lanterns
      if (f.cfg.layer === -1) {
        f.node.rotation.z = Math.sin(elapsed * 1.3 + f.cfg.pos[0]) * 0.045;
      }
    }
  }

  return { group, fixtures, syncLightState, update };
}

/**
 * Complete 3-Story Sculpted 3D Cross-Section Earthcore Diorama!
 * All 3 layers (0F, -1F, -2F) are compactly stacked and ALWAYS visible simultaneously from 360°!
 */
export function createCrossSectionDiorama(mats) {
  const root = new THREE.Group();
  const W = 25.4;
  const D = 15.6;
  const y0 = LAYER_Y[0];
  const y1 = LAYER_Y['-1'];
  const y2 = LAYER_Y['-2'];

  // =========================================================================
  // 1. 0F SUNLIT MEADOW CROWN & TOPSOIL CUTAWAY SLAB (y = 0 down to y = -2.3)
  // =========================================================================
  const surfaceGroup = new THREE.Group();
  surfaceGroup.position.y = y0;

  // Lush meadow turf cap (0.48 thick) + warm brown topsoil strata (1.85 thick)
  const grassCap = createSlottedSlab(W + 0.55, D + 0.55, 0.48, mats.dioramaGrass);
  grassCap.position.y = 0.02;
  surfaceGroup.add(grassCap);

  const topsoilSlab = createSlottedSlab(W, D, 1.85, mats.strataTopsoil);
  topsoilSlab.position.y = -0.45;
  surfaceGroup.add(topsoilSlab);

  // Decorative Low-Poly Woodland Trees around the back rim (keeping 360° open & clean)
  const treeSpecs = [
    [-10.8, -5.6, 1.05, 'pine'],
    [-8.6, -6.2, 0.92, 'broad'],
    [-3.2, -6.4, 0.88, 'pine'],
    [3.4, -6.3, 0.95, 'broad'],
    [9.2, -5.8, 1.02, 'pine'],
    [11.2, -4.4, 0.82, 'broad'],
    [-11.2, 2.2, 0.85, 'broad'],
    [11.0, 2.4, 0.84, 'pine'],
  ];
  for (const [tx, tz, sc, kind] of treeSpecs) {
    const tr = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.5, 6), mats.bark);
    trunk.position.y = 0.75;
    tr.add(trunk);
    if (kind === 'pine') {
      for (let k = 0; k < 3; k++) {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(1.18 - k * 0.26, 1.35, 7),
          k === 2 ? mats.foliageLight : mats.foliageDeep
        );
        cone.position.y = 1.65 + k * 0.85;
        tr.add(cone);
      }
    } else {
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.18, 1), mats.foliageMid);
      crown.scale.set(1.1, 0.88, 1.05);
      crown.position.y = 2.15;
      tr.add(crown);
    }
    tr.position.set(tx, 0, tz);
    tr.scale.setScalar(sc);
    surfaceGroup.add(setShadows(tr, true, true));
  }

  // Crackling 0F Campfire
  const campfire = createCampfire(mats);
  campfire.group.position.set(CAMPFIRE_POS.x, 0, CAMPFIRE_POS.z);
  surfaceGroup.add(campfire.group);

  // Cute Low-Poly grass tufts & wildflowers via InstancedMesh (only 2 draw calls!)
  const rand0 = seeded(101);
  const dummy = new THREE.Object3D();
  const tuftGeo = new THREE.ConeGeometry(0.14, 0.36, 4);
  const tuftInst = new THREE.InstancedMesh(tuftGeo, mats.grassBlade, 68);
  for (let i = 0; i < 68; i++) {
    let gx = (rand0() - 0.5) * (W - 2.2);
    let gz = (rand0() - 0.5) * (D - 2.0);
    if (Math.abs(gx) < 2.6 && Math.abs(gz + 0.6) < 2.2) gx += gx >= 0 ? 3.5 : -3.5;
    dummy.position.set(gx, 0.14, gz);
    dummy.rotation.set((rand0() - 0.5) * 0.25, rand0() * 6.28, (rand0() - 0.5) * 0.25);
    dummy.scale.setScalar(0.75 + rand0() * 0.7);
    dummy.updateMatrix();
    tuftInst.setMatrixAt(i, dummy.matrix);
  }
  surfaceGroup.add(tuftInst);

  // Soft Ghibli drifting clouds around the floating diorama crown
  const clouds = [];
  const cloudSpecs = [
    [-16.5, 4.8, -5.5, 1.1],
    [16.8, 5.4, -3.2, 1.25],
    [2.5, 7.6, -11.5, 1.35],
    [-12.5, 6.2, 7.5, 0.9],
  ];
  for (const [cx, cy, cz, sc] of cloudSpecs) {
    const cl = new THREE.Group();
    for (const [ox, oy, oz, r] of [[-0.9, 0, 0, 0.95], [0, 0.3, 0, 1.25], [1.0, -0.05, 0.1, 0.9]]) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mats.cloudSoft);
      puff.scale.set(1.2, 0.72, 0.92);
      puff.position.set(ox, oy, oz);
      cl.add(puff);
    }
    cl.position.set(cx, cy, cz);
    cl.scale.setScalar(sc);
    surfaceGroup.add(cl);
    clouds.push({ node: cl, baseX: cx, ph: cx * 0.3 });
  }
  root.add(surfaceGroup);

  // =========================================================================
  // 2. -1F OPEN-SIDED ROOT & MOSS CAVERN (y = -13.5, ceiling at y = -2.3)
  // =========================================================================
  const cavernGroup = new THREE.Group();
  cavernGroup.position.y = y1;

  // Sculpted Moss Floor Cap + Stratified Damp Rock Cutaway Slab (2.4 thick)
  const mossCap = createSlottedSlab(W + 0.3, D + 0.3, 0.42, mats.cavernMoss);
  mossCap.position.y = 0.02;
  cavernGroup.add(mossCap);

  const rockStrata1 = createSlottedSlab(W, D, 2.05, mats.strataMossRock);
  rockStrata1.position.y = -0.38;
  cavernGroup.add(rockStrata1);

  // 4 Sculptural Corner Rock Pillars framing open 360° views into -1F!
  const pillarH1 = Math.abs(y1) - 2.2; // ~11.3
  const corners = [
    [-11.4, -6.3],
    [11.4, -6.3],
    [-11.4, 6.2],
    [11.4, 6.2],
  ];
  for (let i = 0; i < corners.length; i++) {
    const [px, pz] = corners[i];
    const pil = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.72, pillarH1, 7),
      i % 2 === 0 ? mats.cavernRockDark : mats.cavernRockMid
    );
    pil.position.set(px, pillarH1 * 0.5, pz);
    pil.rotation.y = i * 0.9;
    cavernGroup.add(setShadows(pil, true, true));

    // Upper arch corbel connecting pillar organically into the topsoil ceiling
    const arch = new THREE.Mesh(new THREE.DodecahedronGeometry(2.05, 0), mats.strataSubsoil);
    arch.scale.set(1.25, 0.72, 1.15);
    arch.position.set(px * 0.92, pillarH1 - 0.55, pz * 0.9);
    cavernGroup.add(arch);
  }

  // GIANT MOTHER TREE ROOTS visibly punching down from 0F (-6.8, -1.6) through ceiling into -1F!
  const rootCurves = [
    [
      new THREE.Vector3(-6.8, pillarH1 + 0.3, -1.6),
      new THREE.Vector3(-6.6, pillarH1 * 0.65, -1.1),
      new THREE.Vector3(-7.4, pillarH1 * 0.28, -0.7),
      new THREE.Vector3(-6.8, -0.1, -0.8),
    ],
    [
      new THREE.Vector3(-6.5, pillarH1 + 0.2, -1.5),
      new THREE.Vector3(-8.4, pillarH1 * 0.68, -2.5),
      new THREE.Vector3(-9.8, pillarH1 * 0.3, -1.2),
      new THREE.Vector3(-9.4, -0.1, 1.2),
    ],
    [
      new THREE.Vector3(-6.4, pillarH1 + 0.2, -1.4),
      new THREE.Vector3(-4.6, pillarH1 * 0.66, -2.4),
      new THREE.Vector3(-3.8, pillarH1 * 0.25, -3.4),
      new THREE.Vector3(-4.2, -0.1, -4.6),
    ],
    [
      new THREE.Vector3(5.6, pillarH1 + 0.2, -3.4),
      new THREE.Vector3(7.4, pillarH1 * 0.62, -3.8),
      new THREE.Vector3(8.8, pillarH1 * 0.26, -2.8),
      new THREE.Vector3(9.4, -0.1, -1.2),
    ],
  ];
  const sunRootCurve = new THREE.CatmullRomCurve3(rootCurves[0]);
  for (let i = 0; i < rootCurves.length; i++) {
    const curve = new THREE.CatmullRomCurve3(rootCurves[i]);
    const rMesh = createTaperedRootMesh(curve, mats.rootWood, i === 0 ? 0.82 : 0.54, 0.22);
    cavernGroup.add(rMesh);
  }

  // Animated Golden Sun-Sap Beads sliding down the Mother Tree's main root when 0F Sunlight Buff is active!
  const sunSapBeads = [];
  const beadGeo = new THREE.SphereGeometry(0.16, 7, 7);
  for (let i = 0; i < 8; i++) {
    const bead = new THREE.Mesh(beadGeo, mats.sunSapGlow);
    bead.visible = false;
    cavernGroup.add(bead);
    sunSapBeads.push({ mesh: bead, offset: i / 8 });
  }

  // Matte Low-Glare Mossy Grotto Pond (mid-front left/right) with lily pads & breathing ripple
  const pondGroup = new THREE.Group();
  pondGroup.position.set(-4.2, 0.04, 3.6);
  const pondBed = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.35, 0.08, 16), mats.cavernPoolBed);
  const pondWater = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.06, 16), mats.cavernPool);
  pondWater.position.y = 0.04;
  pondGroup.add(pondBed, pondWater);

  const pondRippleMat = new THREE.MeshBasicMaterial({
    color: 0x9cf0d6,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const pondRipple = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 20), pondRippleMat);
  pondRipple.rotation.x = -Math.PI / 2;
  pondRipple.position.y = 0.09;
  pondGroup.add(pondRipple);

  for (const [lx, lz, lr] of [[-0.8, 0.4, 0.35], [0.75, -0.5, 0.3], [0.2, 0.85, 0.26]]) {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(lr, lr, 0.04, 8), mats.lilyPad);
    pad.position.set(lx, 0.09, lz);
    pondGroup.add(pad);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), mats.pebbleMoss);
    st.scale.set(1.2, 0.55, 1.0);
    st.position.set(Math.cos(a) * 2.2, 0.1, Math.sin(a) * 2.2);
    pondGroup.add(st);
  }
  cavernGroup.add(pondGroup);

  // Moss tufts via InstancedMesh
  const rand1 = seeded(202);
  const mossTuftGeo = new THREE.ConeGeometry(0.18, 0.32, 5);
  const mossInst = new THREE.InstancedMesh(mossTuftGeo, mats.cavernMossBright, 56);
  for (let i = 0; i < 56; i++) {
    let mx = (rand1() - 0.5) * (W - 3.2);
    let mz = (rand1() - 0.5) * (D - 2.8);
    if (Math.abs(mx) < 2.8 && Math.abs(mz + 0.6) < 2.2) mx += mx >= 0 ? 3.5 : -3.5;
    dummy.position.set(mx, 0.14, mz);
    dummy.rotation.set(0, rand1() * 6.28, 0);
    dummy.scale.setScalar(0.8 + rand1() * 0.8);
    dummy.updateMatrix();
    mossInst.setMatrixAt(i, dummy.matrix);
  }
  cavernGroup.add(mossInst);
  root.add(cavernGroup);

  // =========================================================================
  // 3. -2F SUBTERRANEAN RIVER & CRYSTAL CAVERN (y = -27.0, ceiling y = -15.9)
  // =========================================================================
  const riverGroup = new THREE.Group();
  riverGroup.position.y = y2;

  // Wet Slate Floor Slab + Tapered Sculpted Terracotta-Slate Bedrock Base!
  const slateFloor = new THREE.Mesh(new THREE.BoxGeometry(W, 1.6, D), mats.riverSlateDark);
  slateFloor.position.y = -0.82;
  riverGroup.add(setShadows(slateFloor, true, true));

  // Tapered rugged geological underside with subtle warm geothermal ember hint
  const bedrockUpper = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 8.2, 2.4, 8), mats.strataSlateRock);
  bedrockUpper.rotation.y = Math.PI / 8;
  bedrockUpper.scale.set(1.22, 1, 0.78);
  bedrockUpper.position.y = -2.6;
  riverGroup.add(bedrockUpper);

  const bedrockTip = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 2.8, 2.2, 8), mats.strataBedrock);
  bedrockTip.rotation.y = Math.PI / 8;
  bedrockTip.scale.set(1.18, 1, 0.76);
  bedrockTip.position.y = -4.6;
  riverGroup.add(bedrockTip);

  // Subtle geothermal warm ember slivers peeking out of the deepest bedrock (teasing future -3F!)
  for (const [ex, ey, ez] of [[-3.6, -4.1, 3.8], [3.2, -4.4, 3.5], [0.2, -5.0, 2.6]]) {
    const emb = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), mats.emberCrevice);
    emb.scale.set(1.8, 0.42, 0.6);
    emb.position.set(ex, ey, ez);
    riverGroup.add(emb);
  }

  // 4 Wet Slate Stalactite Corner Pillars framing open 360° views into -2F
  const pillarH2 = Math.abs(y2 - y1) - 2.3; // ~11.2
  for (let i = 0; i < corners.length; i++) {
    const [px, pz] = corners[i];
    const pil = new THREE.Mesh(
      new THREE.CylinderGeometry(1.3, 1.65, pillarH2, 7),
      i % 2 === 0 ? mats.riverSlateDark : mats.riverSlateMid
    );
    pil.position.set(px, pillarH2 * 0.5, pz);
    riverGroup.add(setShadows(pil, true, true));

    // Hanging ice-cyan stalactite crystals from the upper arch
    const stal = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.2, 5), mats.crystalIce);
    stal.rotation.x = Math.PI;
    stal.position.set(px * 0.85, pillarH2 - 0.9, pz * 0.85);
    riverGroup.add(stal);
  }

  // Meandering Translucent Cerulean Underground River Ribbon across the cross-section!
  const rSegs = 32;
  const rPos = [];
  const rIdx = [];
  const riverHalfW = 2.05;
  for (let i = 0; i <= rSegs; i++) {
    const rx = -W * 0.5 + (i / rSegs) * W;
    const rz = sampleDioramaRiverZ(rx);
    rPos.push(rx, 0.08, rz - riverHalfW);
    rPos.push(rx, 0.08, rz + riverHalfW);
    if (i < rSegs) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      rIdx.push(a, b, c, b, d, c);
    }
  }
  const riverGeo = new THREE.BufferGeometry();
  riverGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
  riverGeo.setIndex(rIdx);
  riverGeo.computeVertexNormals();
  const riverMesh = new THREE.Mesh(riverGeo, mats.riverWater);
  riverMesh.receiveShadow = true;
  riverGroup.add(riverMesh);

  // Riverbank pebbles via InstancedMesh
  const rand2 = seeded(303);
  const shorePebGeo = new THREE.DodecahedronGeometry(0.24, 0);
  const shoreInst = new THREE.InstancedMesh(shorePebGeo, mats.riverSlateMid, 44);
  for (let i = 0; i < 44; i++) {
    const sx = -W * 0.46 + (i / 43) * (W * 0.92);
    const side = i % 2 === 0 ? -1 : 1;
    const sz = sampleDioramaRiverZ(sx) + side * (riverHalfW + 0.15 + rand2() * 0.3);
    dummy.position.set(sx, 0.1, sz);
    dummy.rotation.set(rand2() * 3, rand2() * 3, rand2() * 3);
    dummy.scale.set(1.1 + rand2() * 0.8, 0.55 + rand2() * 0.3, 0.95 + rand2() * 0.8);
    dummy.updateMatrix();
    shoreInst.setMatrixAt(i, dummy.matrix);
  }
  riverGroup.add(shoreInst);

  // Animated downstream river shimmer rings
  const riverRipples = [];
  for (let i = 0; i < 5; i++) {
    const rMat = new THREE.MeshBasicMaterial({
      color: 0xaef6ff,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const rMesh = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.64, 16), rMat);
    rMesh.rotation.x = -Math.PI / 2;
    rMesh.scale.set(1.7, 0.8, 1);
    riverGroup.add(rMesh);
    riverRipples.push({ mesh: rMesh, mat: rMat, offset: i * 5.0 });
  }

  // Mini Cascading Waterfall pouring off the right cutaway edge into mist!
  const wfZ = sampleDioramaRiverZ(W * 0.5);
  const waterfall = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 3.6, 3.2),
    mats.riverWater
  );
  waterfall.position.set(W * 0.5 + 0.12, -1.65, wfZ);
  riverGroup.add(waterfall);
  const wfMist = [];
  for (let i = 0; i < 5; i++) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), mats.crystalWhite);
    puff.position.set(W * 0.5 + 0.35, -3.2 + i * 0.15, wfZ + (i - 2) * 0.6);
    riverGroup.add(puff);
    wfMist.push({ mesh: puff, ph: i * 1.3 });
  }

  // High-Arched Wooden Footbridge at x = 0 clearing the Riverboat & Beaver Captain!
  const bridgeZ = sampleDioramaRiverZ(0);
  const bridge = new THREE.Group();
  bridge.position.set(0, 0.08, bridgeZ);
  const bSteps = 4;
  for (let i = -bSteps; i <= bSteps; i++) {
    const t = i / bSteps;
    const archY = (1 - t * t) * 1.48;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.12, 0.62), mats.woodWarm);
    plank.position.set(0, archY, i * 0.56);
    plank.rotation.x = t * 0.52;
    bridge.add(plank);
  }
  for (const sx of [-1.0, 1.0]) {
    const railPts = [];
    for (let i = -bSteps; i <= bSteps; i++) {
      const t = i / bSteps;
      const archY = (1 - t * t) * 1.48;
      railPts.push(new THREE.Vector3(sx, archY + 0.7, i * 0.56));
      if (i % 2 === 0) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.74, 6), mats.woodDark);
        post.position.set(sx, archY + 0.36, i * 0.56);
        bridge.add(post);
      }
    }
    const rail = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 12, 0.05, 6, false),
      mats.woodDark
    );
    bridge.add(rail);
    const lan = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), mats.lanternGlow);
    lan.position.set(sx, 1.48 + 0.9, 0);
    bridge.add(lan);
  }
  riverGroup.add(setShadows(bridge, true, true));

  // Ice-Blue & Frost-White Crystal Clusters framing -2F
  const crystalPositions = [
    [-10.6, -5.2, 1.45, 11],
    [-3.8, -6.2, 1.25, 12],
    [4.0, -6.0, 1.35, 13],
    [10.8, -4.8, 1.48, 14],
    [-10.8, 5.8, 0.95, 15],
    [10.6, 5.8, 1.0, 16],
  ];
  const crystalClusters = [];
  for (const [cx, cz, sc, sd] of crystalPositions) {
    const cl = createCrystalCluster(mats, sc, sd);
    cl.position.set(cx, 0.02, cz);
    riverGroup.add(cl);
    crystalClusters.push(cl);
  }
  root.add(riverGroup);

  // =========================================================================
  // 4. UNIFIED ATMOSPHERE PARTICLES (SUNLIGHT DUST + SPORES + RIVER MIST)
  // =========================================================================
  const glowTex = createSoftGlowTexture();
  const pCount = 110;
  const pPos = new Float32Array(pCount * 3);
  const pCol = new Float32Array(pCount * 3);
  const pMeta = [];
  const cSun = new THREE.Color(0xfff0be);
  const cSpore = new THREE.Color(0x9cf0cf);
  const cMist = new THREE.Color(0x9df0ff);

  for (let i = 0; i < pCount; i++) {
    const tier = i % 3; // 0 -> 0F, 1 -> -1F, 2 -> -2F
    const baseY = tier === 0 ? y0 : tier === 1 ? y1 : y2;
    pPos[i * 3] = (Math.random() - 0.5) * 24;
    pPos[i * 3 + 1] = baseY + 0.8 + Math.random() * 8.2;
    pPos[i * 3 + 2] = (Math.random() - 0.5) * 14;
    const c = tier === 0 ? cSun : tier === 1 ? cSpore : cMist;
    pCol[i * 3] = c.r;
    pCol[i * 3 + 1] = c.g;
    pCol[i * 3 + 2] = c.b;
    pMeta.push({ baseY, spd: 0.22 + Math.random() * 0.28, ph: Math.random() * 6.28 });
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const particles = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({
      map: glowTex,
      size: 0.44,
      vertexColors: true,
      transparent: true,
      opacity: 0.84,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  root.add(particles);

  // Slanted Makoto Shinkai Sunbeams illuminating 0F meadow & top shaft
  const beamGeo = new THREE.CylinderGeometry(1.4, 3.8, 16, 16, 1, true);
  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(0xfff0c4) },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float vFade = smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
        float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.75);
        float breathe = 0.86 + 0.14 * sin(uTime * 0.7);
        gl_FragColor = vec4(uColor, vFade * edge * breathe * 0.15);
      }
    `,
  });
  const beam1 = new THREE.Mesh(beamGeo, beamMat);
  beam1.position.set(-4.5, 6.8, -1.0);
  beam1.rotation.set(0.08, 0, -0.34);
  const beam2 = new THREE.Mesh(beamGeo, beamMat);
  beam2.position.set(4.8, 6.6, -1.5);
  beam2.rotation.set(0.06, 0, -0.3);
  root.add(beam1, beam2);

  // =========================================================================
  // 5. INTERACTIVE CAVE LIGHTING FIXTURES
  // =========================================================================
  const caveLights = createCaveLightFixtures(mats);
  root.add(caveLights.group);

  // Content groups per floor for dynamic buildings, critters & riverboat
  const layerGroups = {
    0: surfaceGroup,
    '-1': cavernGroup,
    '-2': riverGroup,
  };

  const tmpPt = new THREE.Vector3();

  function update(elapsed, dt, camera, sunBuffActive) {
    if (campfire.update) campfire.update(elapsed);
    beamMat.uniforms.uTime.value = elapsed;

    // Gentle cloud drift
    for (const cl of clouds) {
      cl.node.position.x = cl.baseX + Math.sin(elapsed * 0.18 + cl.ph) * 1.4;
    }

    // Golden Sun-Sap beads flowing down Mother Tree roots into -1F when 0F Sunlight Buff is active!
    for (const b of sunSapBeads) {
      b.mesh.visible = sunBuffActive;
      if (sunBuffActive) {
        const t = (elapsed * 0.45 + b.offset) % 1;
        sunRootCurve.getPointAt(t, tmpPt);
        b.mesh.position.copy(tmpPt);
        b.mesh.scale.setScalar(0.85 + 0.3 * Math.sin(t * Math.PI));
      }
    }

    // -1F pond ripple breathing
    const pr = (elapsed * 0.42) % 1;
    pondRipple.scale.setScalar(0.65 + pr * 1.65);
    pondRippleMat.opacity = (1 - pr) * 0.36;

    // -2F river ripples & waterfall mist
    for (const r of riverRipples) {
      const rx = ((elapsed * 1.6 + r.offset) % (W - 2)) - (W - 2) * 0.5;
      r.mesh.position.set(rx, 0.12, sampleDioramaRiverZ(rx));
      const fade = 1 - Math.abs(rx) / (W * 0.48);
      r.mat.opacity = Math.max(0, fade * 0.34);
    }
    for (const m of wfMist) {
      const t = (elapsed * 1.3 + m.ph) % 1;
      m.mesh.scale.setScalar(0.65 + 0.45 * Math.sin(t * Math.PI));
      m.mesh.position.y = -3.35 + Math.sin(elapsed * 2.2 + m.ph) * 0.16;
    }
    for (const cl of crystalClusters) {
      for (const c of cl.userData.crystalMats) {
        c.mat.emissiveIntensity = c.base * (0.86 + 0.22 * Math.sin(elapsed * 1.6 + c.ph));
      }
    }

    // Unified atmospheric sparkles
    const pa = pGeo.attributes.position;
    for (let i = 0; i < pCount; i++) {
      const m = pMeta[i];
      let y = pa.getY(i) + m.spd * dt;
      if (y > m.baseY + 9.2) y = m.baseY + 0.8;
      pa.setXY(i, pa.getX(i) + Math.sin(elapsed * 0.7 + m.ph) * 0.2 * dt, y);
    }
    pa.needsUpdate = true;

    caveLights.update(elapsed, dt, camera);
  }

  return {
    root,
    layerGroups,
    caveLights,
    createRiverBoat: () => createRiverBoatWithBeaver(mats),
    update,
  };
}
