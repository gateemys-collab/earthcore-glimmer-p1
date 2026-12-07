import * as THREE from 'three';
import { LAYER_Y } from '../config.js';
import { createSoftGlowTexture, createWaterRippleTexture } from '../textures.js';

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
 * Evaluates the meandering centerline Z of the -2F subterranean river at world X.
 */
export function sampleRiverCenterZ(x) {
  return 4.8 + Math.sin(x * 0.14) * 1.15;
}

/**
 * Faceted hexagonal translucent ice-blue & frost-white crystal cluster (strictly zero purple!).
 */
export function createCrystalCluster(mats, scale = 1, seed = 1) {
  const rand = seeded(seed);
  const g = new THREE.Group();
  const prismSpecs = [
    [0, 0, 0, 0.34, 1.85, 0.06, -0.05, true],
    [-0.32, 0, 0.18, 0.24, 1.32, -0.24, 0.2, false],
    [0.34, 0, -0.14, 0.26, 1.44, 0.26, -0.18, true],
    [-0.14, 0, -0.32, 0.2, 1.05, -0.18, -0.28, false],
    [0.18, 0, 0.3, 0.18, 0.92, 0.22, 0.28, false],
  ];

  const clonedMats = [];
  for (const [x, y, z, r, h, rz, rx, isIce] of prismSpecs) {
    const mat = (isIce ? mats.crystalIce : mats.crystalWhite).clone();
    const crystal = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r, h, 6), mat);
    shaft.position.y = h * 0.5;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(r * 0.72, r * 1.35, 6), mat);
    tip.position.y = h + r * 0.675;
    crystal.add(shaft, tip);
    crystal.position.set(x, y, z);
    crystal.rotation.set(rx + (rand() - 0.5) * 0.1, rand() * Math.PI, rz + (rand() - 0.5) * 0.1);
    g.add(crystal);
    clonedMats.push({ mat, base: isIce ? 1.05 : 1.15, ph: rand() * 6 });
  }

  g.scale.setScalar(scale);
  g.userData.crystalMats = clonedMats;
  return enableShadows(g, true, true);
}

/**
 * -2F Buildable: 声波水晶工棚 (Sonic Crystal Mining Shelter)
 * Wooden mining frame, glowing ice-blue crystal vein, warm amber mining lantern & ore cart.
 */
export function createCrystalMine(mats) {
  const group = new THREE.Group();

  const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.38, 0.18, 9), mats.riverSlateMid);
  pad.position.y = 0.09;
  group.add(pad);

  // Glowing ice-blue crystal vein erupting from slate rock
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.92, 0), mats.riverSlateDark);
  rock.scale.set(1.2, 0.72, 1.05);
  rock.position.set(-0.45, 0.44, -0.28);
  group.add(rock);

  const cluster = createCrystalCluster(mats, 0.74, 81);
  cluster.position.set(-0.42, 0.46, -0.14);
  group.add(cluster);

  // Wooden mining timber A-frame gantry over the crystal vein
  for (const [px, pz] of [[-1.35, -0.85], [0.55, -0.85], [-1.35, 0.75], [0.55, 0.75]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 2.38, 6), mats.woodDark);
    post.position.set(px, 1.32, pz);
    group.add(post);
  }
  const topRoof = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.14, 1.95), mats.roofCedar);
  topRoof.position.set(-0.4, 2.56, -0.05);
  topRoof.rotation.x = -0.15;
  group.add(topRoof);

  // Warm amber miner's lantern creating stark warm-vs-ice contrast!
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.25, 6), mats.lanternGlow);
  lamp.position.set(0.55, 2.08, 0.85);
  group.add(lamp);

  // Miniature wooden ore cart loaded with harvested glowing crystal shards
  const cart = new THREE.Group();
  cart.position.set(1.05, 0.18, 0.52);
  cart.rotation.y = -0.4;

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.46, 0.64), mats.woodWarm);
  box.position.y = 0.36;
  cart.add(box);
  for (const [wx, wz] of [[-0.32, 0.34], [0.32, 0.34], [-0.32, -0.34], [0.32, -0.34]]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 8), mats.ironDark);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(wx, 0.14, wz);
    cart.add(wheel);
  }
  const miniCrystal = createCrystalCluster(mats, 0.38, 92);
  miniCrystal.position.set(0, 0.52, 0);
  cart.add(miniCrystal);
  group.add(cart);

  group.userData.update = (elapsed) => {
    for (const c of cluster.userData.crystalMats) {
      c.mat.emissiveIntensity = c.base * (0.86 + 0.26 * Math.sin(elapsed * 2.2 + c.ph));
    }
  };

  return enableShadows(group, true, true);
}

/**
 * -2F Buildable: 水力水晶工坊 (Hydraulic Waterwheel Crystal Mill)
 * Continuously rotating wooden waterwheel, sluice flume, timber millhouse & glowing polished crystal prism.
 */
export function createWaterwheelMill(mats) {
  const group = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.24, 2.35), mats.riverSlateMid);
  plinth.position.y = 0.12;
  group.add(plinth);

  // Timber mill workshop body
  const walls = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.55, 1.85), mats.woodWarm);
  walls.position.set(-0.3, 1.0, -0.08);
  group.add(walls);

  // Pitched sage-slate workshop roof
  for (const side of [-1, 1]) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.15, 2.28), mats.roofSage);
    roof.position.set(-0.3 + side * 0.58, 2.28, -0.08);
    roof.rotation.z = -side * 0.64;
    group.add(roof);
  }
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 2.36), mats.woodDark);
  ridge.position.set(-0.3, 2.86, -0.08);
  group.add(ridge);

  // Warm amber workshop window
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 0.1), mats.windowGlow);
  win.position.set(-0.3, 1.15, 0.86);
  group.add(win);

  // Spinning Wooden Waterwheel mounted on the right side!
  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(1.06, 1.08, 0.0);

  const outerRim = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.08, 6, 14), mats.woodDark);
  outerRim.rotation.y = Math.PI / 2;
  wheelPivot.add(outerRim);

  const innerRim = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.05, 5, 12), mats.woodWarm);
  innerRim.rotation.y = Math.PI / 2;
  wheelPivot.add(innerRim);

  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.72, 7), mats.ironDark);
  axle.rotation.z = Math.PI / 2;
  wheelPivot.add(axle);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.72, 0.08), mats.woodWarm);
    spoke.rotation.x = a;
    wheelPivot.add(spoke);

    const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.26), mats.woodPale);
    paddle.position.set(0, Math.sin(a) * 0.86, Math.cos(a) * 0.86);
    paddle.rotation.x = -a;
    wheelPivot.add(paddle);
  }
  group.add(wheelPivot);

  // Wooden overhead sluice trough feeding luminous cerulean water onto the wheel
  const flume = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 1.35), mats.woodDark);
  flume.position.set(1.06, 2.02, -0.58);
  flume.rotation.x = 0.18;
  group.add(flume);

  const waterStream = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 0.92, 6), mats.crystalIce);
  waterStream.position.set(1.06, 1.56, 0.04);
  group.add(waterStream);

  // Polished glowing crystal centerpiece on front wooden display stand
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.48, 7), mats.woodDark);
  stand.position.set(-1.18, 0.44, 0.92);
  group.add(stand);

  const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mats.crystalWhite);
  prism.scale.set(0.75, 1.45, 0.75);
  prism.position.set(-1.18, 1.08, 0.92);
  group.add(prism);

  group.userData.update = (elapsed, dt) => {
    wheelPivot.rotation.x += dt * 1.65;
    prism.rotation.y = elapsed * 1.1;
    prism.position.y = 1.08 + Math.sin(elapsed * 2.2) * 0.06;
  };

  return enableShadows(group, true, true);
}

/**
 * -2F Buildable: 河狸船屋 (Beaver Boathouse & Pier)
 * Stilt timber cabin with cantilevered dock pier, warm beacon lantern, and cozy beaver home.
 */
export function createBeaverDock(mats) {
  const group = new THREE.Group();

  // Timber deck supported on corner pilings
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.18, 2.45), mats.woodDark);
  deck.position.y = 0.34;
  group.add(deck);

  for (const [px, pz] of [[-1.28, -1.08], [1.28, -1.08], [-1.28, 1.08], [1.28, 1.08]]) {
    const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.55, 6), mats.bark);
    piling.position.set(px, 0.24, pz);
    group.add(piling);
  }

  // Cozy boathouse cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.38, 1.75), mats.woodWarm);
  cabin.position.set(0, 1.12, -0.2);
  group.add(cabin);

  for (const side of [-1, 1]) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.15, 2.2), mats.roofTerracotta);
    roof.position.set(side * 0.62, 2.26, -0.2);
    roof.rotation.z = -side * 0.62;
    group.add(roof);
  }
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 2.28), mats.woodDark);
  ridge.position.set(0, 2.84, -0.2);
  group.add(ridge);

  // Round warm porthole window & arched door
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.96, 0.1), mats.woodDark);
  door.position.set(-0.36, 0.92, 0.7);
  group.add(door);

  const win = new THREE.Mesh(new THREE.CircleGeometry(0.28, 10), mats.windowGlow);
  win.position.set(0.48, 1.12, 0.7);
  group.add(win);

  // Front mooring post with warm amber beacon lantern + coiled rope
  const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.25, 6), mats.woodDark);
  bollard.position.set(1.15, 0.95, 1.05);
  group.add(bollard);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.15, 7, 7), mats.lanternGlow);
  beacon.position.set(1.15, 1.65, 1.05);
  group.add(beacon);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.055, 6, 10), mats.roofTerracotta);
  ring.position.set(-1.1, 1.12, 0.65);
  group.add(ring);

  return enableShadows(group, true, true);
}

/**
 * Interactive Wooden Riverboat + Cute Chibi Beaver Captain patrolling the -2F subterranean river!
 */
export function createRiverBoatWithBeaver(mats) {
  const root = new THREE.Group();
  const boatPivot = new THREE.Group();
  root.add(boatPivot);

  // Curved Low-Poly wooden hull
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.34, 0.86), mats.woodWarm);
  hull.position.y = 0.2;
  boatPivot.add(hull);

  for (const sx of [-1, 1]) {
    const prow = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.62, 4), mats.woodDark);
    prow.rotation.z = -sx * (Math.PI / 2);
    prow.rotation.y = Math.PI / 4;
    prow.scale.set(0.55, 1.0, 0.95);
    prow.position.set(sx * 1.12, 0.22, 0);
    boatPivot.add(prow);
  }

  // Interior wooden bench & glowing harvested crystal crate
  const bench = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.78), mats.woodPale);
  bench.position.set(-0.1, 0.36, 0);
  boatPivot.add(bench);

  const cargo = createCrystalCluster(mats, 0.34, 505);
  cargo.position.set(-0.56, 0.34, 0);
  boatPivot.add(cargo);

  // Warm bow lantern pole on prow!
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.82, 5), mats.woodDark);
  pole.position.set(0.82, 0.62, 0);
  boatPivot.add(pole);

  const bowLamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 7), mats.lanternGlow);
  bowLamp.position.set(0.95, 0.96, 0);
  boatPivot.add(bowLamp);

  // Cute Chibi Beaver Captain seated in the boat!
  const beaver = new THREE.Group();
  beaver.position.set(0.12, 0.4, 0);
  beaver.rotation.y = Math.PI / 2;

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), mats.beaverFur);
  torso.scale.set(1, 1.05, 0.95);
  torso.position.y = 0.24;
  beaver.add(torso);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.17, 7, 7), mats.beaverBelly);
  belly.position.set(0, 0.22, 0.14);
  beaver.add(belly);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 9, 8), mats.beaverFur);
  head.position.y = 0.56;
  beaver.add(head);

  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), mats.beaverFur);
    ear.position.set(sx * 0.17, 0.72, -0.02);
    beaver.add(ear);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), mats.eyeDark);
    eye.position.set(sx * 0.085, 0.59, 0.21);
    beaver.add(eye);
  }

  // Cute beaver buck-tooth smile & captain cap
  const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.04), mats.plasterWarm);
  tooth.position.set(0, 0.49, 0.23);
  beaver.add(tooth);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.12, 8), mats.captainCap);
  cap.position.y = 0.78;
  beaver.add(cap);

  // Flat beaver paddle tail
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.34, 6), mats.beaverTail);
  tail.rotation.x = 1.2;
  tail.scale.set(1.2, 1, 0.35);
  tail.position.set(0, 0.12, -0.28);
  beaver.add(tail);
  boatPivot.add(beaver);

  // Animated wooden rowing oar
  const oarPivot = new THREE.Group();
  oarPivot.position.set(0.18, 0.42, 0.42);
  const oarShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.1, 5), mats.woodPale);
  oarShaft.position.set(0, -0.25, 0.22);
  oarShaft.rotation.x = 0.75;
  oarPivot.add(oarShaft);
  boatPivot.add(oarPivot);

  // Generous invisible hitbox so clicking the riverboat triggers "暗河打捞"
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 1.4, 1.4),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 0.6;
  root.add(hit);

  root.userData.boat = { boatPivot, oarPivot };
  return enableShadows(root, true, true);
}

function sampleRiverFloorHeight(x, z) {
  const riverZ = sampleRiverCenterZ(x);
  const distRiver = Math.abs(z - riverZ);
  // Carve smooth recessed riverbed channel across the cavern!
  if (distRiver < 2.25) {
    const t = distRiver / 2.25;
    return -0.52 * (1 - t * t);
  }
  const rEllip = Math.hypot(x / 17.0, z / 11.8);
  if (rEllip <= 0.94) return 0;
  const t = Math.min(1, (rEllip - 0.94) / 1.65);
  const smooth = t * t * (3 - 2 * t);
  const dirWeight = z > 10 ? 0.2 : z < -6 ? 1.55 : 1.0;
  const ridge =
    Math.sin(x * 0.095 + 2.0) * Math.cos(z * 0.085) * 3.8 +
    Math.sin(x * 0.17 - z * 0.12) * 1.9 +
    5.8;
  return smooth * dirWeight * ridge;
}

/**
 * Creates the vast enclosed -2F Subterranean River & Crystal Cavern at y = -64.
 */
export function createRiverCavernEnvironment(mats) {
  const group = new THREE.Group();
  group.position.y = LAYER_Y['-2'];

  // Vast continuous slate-blue cavern terrain (260 x 260) fading into #102833 fog
  const floorGeo = new THREE.PlaneGeometry(260, 260, 96, 96);
  floorGeo.rotateX(-Math.PI / 2);
  const fpos = floorGeo.attributes.position;
  const fcol = new Float32Array(fpos.count * 3);

  const cShore = new THREE.Color(0x9dc4cf);
  const cBed = new THREE.Color(0x3a6f78);
  const cMid = new THREE.Color(0x6c8d99);
  const cFar = new THREE.Color(0x344c57);
  const tmpC = new THREE.Color();

  for (let i = 0; i < fpos.count; i++) {
    const x = fpos.getX(i);
    const z = fpos.getZ(i);
    const y = sampleRiverFloorHeight(x, z);
    fpos.setY(i, y);

    const dist = Math.hypot(x, z);
    if (y < -0.08) {
      tmpC.copy(cBed);
    } else if (dist < 16) {
      tmpC.copy(cMid).lerp(cShore, 0.45 + 0.35 * Math.sin(x * 0.2 + z * 0.25));
    } else {
      tmpC.copy(cMid).lerp(cFar, Math.min(1, (dist - 16) / 36));
    }
    fcol[i * 3] = tmpC.r;
    fcol[i * 3 + 1] = tmpC.g;
    fcol[i * 3 + 2] = tmpC.b;
  }
  floorGeo.setAttribute('color', new THREE.BufferAttribute(fcol, 3));
  floorGeo.computeVertexNormals();

  const floor = new THREE.Mesh(floorGeo, mats.riverCavernFloor);
  floor.receiveShadow = true;
  group.add(floor);

  // Flowing Cerulean-Jade Underground River Ribbon spanning x = -90 .. +90!
  const riverSegs = 48;
  const riverGeo = new THREE.PlaneGeometry(180, 4.4, riverSegs, 3);
  riverGeo.rotateX(-Math.PI / 2);
  const rpos = riverGeo.attributes.position;
  for (let i = 0; i < rpos.count; i++) {
    const rx = rpos.getX(i);
    const rz = rpos.getZ(i);
    rpos.setZ(i, rz + sampleRiverCenterZ(rx));
  }
  riverGeo.computeVertexNormals();
  const riverMesh = new THREE.Mesh(riverGeo, mats.riverWater);
  riverMesh.position.y = -0.06;
  group.add(riverMesh);

  // Animated luminous flowing river ripples drifting gently downstream (+X)
  const rippleTex = createWaterRippleTexture();
  const riverRipples = [];
  for (let i = 0; i < 6; i++) {
    const rMat = new THREE.MeshBasicMaterial({
      map: rippleTex,
      color: 0xaef4ff,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const rMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), rMat);
    rMesh.rotation.x = -Math.PI / 2;
    const startX = -15 + i * 6;
    rMesh.position.set(startX, -0.02, sampleRiverCenterZ(startX));
    group.add(rMesh);
    riverRipples.push({ mesh: rMesh, mat: rMat, offset: i * 5.2 });
  }

  // Charming High-Arched Wooden Footbridge crossing the underground river south of the shaft
  // Arch apex (~1.56) clears the Riverboat bow lantern & Beaver Captain cap (~1.16) cleanly!
  const bridgeZ = sampleRiverCenterZ(0);
  const bridge = new THREE.Group();
  bridge.position.set(0, 0.08, bridgeZ);
  const bridgeSteps = 4;
  for (let i = -bridgeSteps; i <= bridgeSteps; i++) {
    const t = i / bridgeSteps;
    const archY = (1 - t * t) * 1.46;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.12, 0.62), mats.woodWarm);
    plank.position.set(0, archY, i * 0.58);
    plank.rotation.x = t * 0.52;
    bridge.add(plank);
  }
  for (const sx of [-1.04, 1.04]) {
    const railPts = [];
    for (let i = -bridgeSteps; i <= bridgeSteps; i++) {
      const t = i / bridgeSteps;
      const archY = (1 - t * t) * 1.46;
      railPts.push(new THREE.Vector3(sx, archY + 0.72, i * 0.58));
      if (i % 2 === 0) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.78, 6), mats.woodDark);
        post.position.set(sx, archY + 0.38, i * 0.58);
        bridge.add(post);
      }
    }
    const railCurve = new THREE.CatmullRomCurve3(railPts);
    const rail = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 14, 0.055, 6, false), mats.woodDark);
    bridge.add(rail);

    const lan = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), mats.lanternGlow);
    lan.position.set(sx, 1.46 + 0.92, 0);
    bridge.add(lan);
  }
  enableShadows(bridge, true, true);
  group.add(bridge);

  // Towering Ice-Blue & Frost-White Crystal Clusters framing left, rear & right cavern ridges!
  const crystalPositions = [
    [-14.2, 0.6, -5.2, 1.85, 11],
    [-10.4, 0.8, -7.8, 1.65, 12],
    [-4.2, 0.9, -8.5, 1.5, 13],
    [4.4, 0.9, -8.4, 1.6, 14],
    [10.8, 0.7, -7.2, 1.75, 15],
    [14.6, 0.5, -4.4, 1.8, 16],
    [-13.5, 0.2, 2.2, 1.15, 17],
    [13.8, 0.2, 2.0, 1.2, 18],
    [-8.6, 0.1, 8.2, 1.05, 19],
    [8.8, 0.1, 8.0, 1.1, 20],
  ];
  const crystalClusters = [];
  for (const [cx, cy, cz, sc, sd] of crystalPositions) {
    const cl = createCrystalCluster(mats, sc, sd);
    cl.position.set(cx, sampleRiverFloorHeight(cx, cz) + cy * 0.4, cz);
    group.add(cl);
    crystalClusters.push(cl);
  }

  // Surrounding towering wet slate rock pillars & cavern walls
  const wallRand = seeded(884);
  for (let i = 0; i < 30; i++) {
    const ang = -Math.PI * 1.08 + (i / 29) * Math.PI * 1.16;
    const dist = 19 + wallRand() * 24;
    const rx = Math.cos(ang) * dist * 1.22;
    const rz = Math.sin(ang) * dist;
    if (rz > 12) continue;

    const colH = 9 + wallRand() * 14;
    const colR = 2.6 + wallRand() * 3.6;
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(colR * 0.72, colR * 1.15, colH, 7),
      i % 2 === 0 ? mats.riverSlateDark : mats.riverSlateMid
    );
    col.position.set(rx, colH * 0.42, rz);
    col.rotation.set((wallRand() - 0.5) * 0.14, wallRand() * Math.PI, (wallRand() - 0.5) * 0.14);
    group.add(col);
  }

  // Shoreline wet boulders & small glowing crystal buds lining the riverbanks
  const sRand = seeded(312);
  const dummy = new THREE.Object3D();
  const pebGeo = new THREE.DodecahedronGeometry(0.28, 0);
  const shoreInst = new THREE.InstancedMesh(pebGeo, mats.riverSlateMid, 52);
  for (let i = 0; i < 52; i++) {
    const sx = -18 + (i / 51) * 36;
    const side = i % 2 === 0 ? -1 : 1;
    const sz = sampleRiverCenterZ(sx) + side * (2.2 + sRand() * 0.55);
    dummy.position.set(sx, 0.08, sz);
    dummy.rotation.set(sRand() * 3, sRand() * 3, sRand() * 3);
    dummy.scale.set(1.1 + sRand() * 1.0, 0.55 + sRand() * 0.4, 0.9 + sRand() * 0.9);
    dummy.updateMatrix();
    shoreInst.setMatrixAt(i, dummy.matrix);
  }
  shoreInst.receiveShadow = true;
  group.add(shoreInst);

  // Balanced warm amber shoreline glow (left shore + bridge + boat) & cool glacial crystal accent (right shore)
  const warmShoreLight = new THREE.PointLight(0xffc670, 9.8, 25, 1.4);
  warmShoreLight.position.set(-5.8, 3.8, 1.8);
  const coolCrystalLight = new THREE.PointLight(0x7ee3f5, 5.8, 25, 1.4);
  coolCrystalLight.position.set(8.8, 3.8, -1.8);
  group.add(warmShoreLight, coolCrystalLight);

  return {
    group,
    update(elapsed) {
      // Animate downstream river shimmer ripples
      for (const r of riverRipples) {
        const x = ((elapsed * 1.45 + r.offset) % 34) - 17;
        r.mesh.position.set(x, -0.02, sampleRiverCenterZ(x));
        const edgeFade = 1 - Math.abs(x) / 17.5;
        r.mat.opacity = Math.max(0, edgeFade * (0.28 + 0.14 * Math.sin(elapsed * 2.2 + r.offset)));
      }
      // Subtle breathing crystal resonance
      for (const cl of crystalClusters) {
        for (const c of cl.userData.crystalMats) {
          c.mat.emissiveIntensity = c.base * (0.88 + 0.2 * Math.sin(elapsed * 1.6 + c.ph));
        }
      }
    },
  };
}

/**
 * -2F Atmosphere: Slanted ice-cyan Tyndall light beams through crystal fissures +
 * floating frost-white & warm-gold water-mist sparkles.
 */
export function createRiverAtmosphere() {
  const group = new THREE.Group();
  group.position.y = LAYER_Y['-2'];

  const beamGeo = new THREE.CylinderGeometry(1.2, 3.6, 18, 18, 1, true);
  const beams = [];
  const beamConfigs = [
    { pos: [0.2, 8.8, -1.2], rot: [0.06, 0, -0.14], col: 0xc2f5ff, op: 0.2, ph: 0.4 },
    { pos: [-8.2, 8.5, -2.5], rot: [0.1, 0, -0.3], col: 0x8be6fa, op: 0.16, ph: 2.0 },
    { pos: [8.4, 8.5, -2.2], rot: [0.08, 0, 0.28], col: 0xffe8ba, op: 0.14, ph: 3.9 },
  ];

  for (const cfg of beamConfigs) {
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(cfg.col) },
        uOpacity: { value: cfg.op },
        uTime: { value: 0 },
        uPhase: { value: cfg.ph },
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
        uniform float uOpacity;
        uniform float uTime;
        uniform float uPhase;
        varying vec2 vUv;
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          float vFade = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
          float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.75);
          float breathe = 0.85 + 0.15 * sin(uTime * 0.75 + uPhase);
          gl_FragColor = vec4(uColor, vFade * edge * breathe * uOpacity);
        }
      `,
    });
    const m = new THREE.Mesh(beamGeo, mat);
    m.position.set(...cfg.pos);
    m.rotation.set(...cfg.rot);
    m.renderOrder = 5;
    group.add(m);
    beams.push(mat);
  }

  // Floating frost-blue & warm-white water-mist crystal sparkles
  const glowTex = createSoftGlowTexture();
  const count = 84;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const meta = [];
  const cIce = new THREE.Color(0xa6f0ff);
  const cWarm = new THREE.Color(0xfff1cc);

  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 32;
    pos[i * 3 + 1] = 0.4 + Math.random() * 11.5;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 18;
    const c = i % 3 === 0 ? cWarm : cIce;
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
    meta.push({ spd: 0.22 + Math.random() * 0.26, ph: Math.random() * 6.28 });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      map: glowTex,
      size: 0.46,
      vertexColors: true,
      transparent: true,
      opacity: 0.86,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  group.add(pts);

  return {
    group,
    update(elapsed, dt) {
      for (const m of beams) m.uniforms.uTime.value = elapsed;
      const p = geo.attributes.position;
      for (let i = 0; i < count; i++) {
        const m = meta[i];
        let x = p.getX(i) + Math.sin(elapsed * 0.8 + m.ph) * 0.28 * dt;
        let y = p.getY(i) + m.spd * dt;
        if (y > 12.2) y = 0.4 + Math.random() * 0.8;
        p.setXY(i, x, y);
      }
      p.needsUpdate = true;
    },
  };
}
