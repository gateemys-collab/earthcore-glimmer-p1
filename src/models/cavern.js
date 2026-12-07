import * as THREE from 'three';
import { LAYER_Y } from '../config.js';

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

function createGiantRoot(mats, controlPoints, radius = 0.55) {
  const curve = new THREE.CatmullRomCurve3(controlPoints.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const tubularSegments = 22;
  const radialSegments = 7;
  const geo = new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);

  // Taper root thickness along its length from thick ceiling anchor to slender ground tip
  const pos = geo.attributes.position;
  const ringVerts = radialSegments + 1;
  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const center = curve.getPointAt(t);
    const taper = 1.25 - 0.72 * t;
    for (let j = 0; j < ringVerts; j++) {
      const idx = i * ringVerts + j;
      const vx = pos.getX(idx) - center.x;
      const vy = pos.getY(idx) - center.y;
      const vz = pos.getZ(idx) - center.z;
      pos.setXYZ(idx, center.x + vx * taper, center.y + vy * taper, center.z + vz * taper);
    }
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mats.rootWood);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createHangingVine(mats, length = 3.2, seed = 1) {
  const rand = seeded(seed);
  const g = new THREE.Group();

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.015, length, 4), mats.vineLeaf);
  stem.position.y = -length * 0.5;
  g.add(stem);

  const leafCount = Math.floor(length * 2.4);
  const leafGeo = new THREE.ConeGeometry(0.14, 0.34, 4);
  for (let i = 1; i <= leafCount; i++) {
    const y = -(i / (leafCount + 1)) * length;
    const leaf = new THREE.Mesh(leafGeo, mats.vineLeaf);
    const side = i % 2 === 0 ? 1 : -1;
    leaf.position.set(side * 0.11, y, (rand() - 0.5) * 0.1);
    leaf.rotation.z = side * 0.85;
    leaf.rotation.y = rand() * 1.2;
    g.add(leaf);
  }
  return g;
}

function createMiniGlowingMushroom(mats, height = 0.5, capRadius = 0.3, isAmber = false) {
  const g = new THREE.Group();

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(capRadius * 0.22, capRadius * 0.34, height, 6),
    mats.mushroomStem
  );
  stem.position.y = height * 0.5;
  g.add(stem);

  const capMat = (isAmber ? mats.mushroomCapAmber : mats.mushroomCapJade).clone();
  const capGeo = new THREE.ConeGeometry(capRadius, capRadius * 0.68, 8);
  const cap = new THREE.Mesh(capGeo, capMat);
  cap.position.y = height + capRadius * 0.22;
  g.add(cap);

  // Soft pale spots on cap
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const spot = new THREE.Mesh(new THREE.SphereGeometry(capRadius * 0.11, 5, 5), mats.mushroomSpot);
    spot.position.set(
      Math.cos(a) * capRadius * 0.48,
      height + capRadius * 0.24,
      Math.sin(a) * capRadius * 0.48
    );
    g.add(spot);
  }

  g.userData.capMat = capMat;
  g.userData.baseEmissive = isAmber ? 1.2 : 1.05;
  return g;
}

/**
 * -1F Buildable: 荧光菌圃
 * Wooden cultivation bed, dark humus soil, 5 staggered umbrella bioluminescent mushrooms
 * with gentle breathing glow + warm local PointLight.
 */
export function createMushroomBed(mats) {
  const group = new THREE.Group();

  // Raised timber frame planter box
  const frameOuter = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.44, 2.25), mats.woodDark);
  frameOuter.position.y = 0.22;
  group.add(frameOuter);

  // Corner wooden pegs
  for (const [px, pz] of [[-1.3, -1.1], [1.3, -1.1], [-1.3, 1.1], [1.3, 1.1]]) {
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.62, 6), mats.woodWarm);
    peg.position.set(px, 0.31, pz);
    group.add(peg);
  }

  // Dark rich humus soil mound inside bed
  const soil = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.36, 1.98), mats.cavernSoil);
  soil.position.y = 0.32;
  group.add(soil);

  // Mossy tufts on bed edges
  for (const [mx, mz] of [[-0.95, 0.72], [0.92, -0.68], [-0.85, -0.74]]) {
    const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), mats.cavernMossBright);
    tuft.scale.set(1.3, 0.55, 1.1);
    tuft.position.set(mx, 0.52, mz);
    group.add(tuft);
  }

  // 5 staggered umbrella-shaped glowing mushrooms (honey-amber & pale seafoam-jade)
  const specs = [
    [-0.12, 0.05, 1.05, 0.54, true, 0.0, 0.08],
    [-0.68, 0.28, 0.72, 0.38, false, 1.2, -0.14],
    [0.58, -0.22, 0.84, 0.44, false, 2.4, 0.12],
    [0.54, 0.42, 0.56, 0.3, true, 3.5, -0.1],
    [-0.45, -0.45, 0.64, 0.34, true, 4.7, 0.06],
  ];

  const mushrooms = [];
  for (const [x, z, h, r, isAmber, phase, tilt] of specs) {
    const m = createMiniGlowingMushroom(mats, h, r, isAmber);
    m.position.set(x, 0.48, z);
    m.rotation.z = tilt;
    m.rotation.x = tilt * 0.5;
    group.add(m);
    mushrooms.push({ node: m, phase });
  }

  // Small wooden harvest basket beside the planter
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.32, 7), mats.woodPale);
  basket.position.set(1.55, 0.16, 0.78);
  group.add(basket);

  // Warm healing amber-white local PointLight
  const bedLight = new THREE.PointLight(0xffcf82, 6.2, 14, 1.55);
  bedLight.position.set(0, 1.65, 0.2);
  group.add(bedLight);

  group.userData.update = (elapsed) => {
    for (const item of mushrooms) {
      const wave = 0.86 + 0.28 * Math.sin(elapsed * 2.1 + item.phase);
      item.node.userData.capMat.emissiveIntensity = item.node.userData.baseEmissive * wave;
      item.node.scale.y = 0.97 + 0.04 * Math.sin(elapsed * 2.1 + item.phase);
    }
    bedLight.intensity = 5.8 + 0.9 * Math.sin(elapsed * 1.9);
  };

  return enableShadows(group, true, true);
}

/**
 * -1F Buildable: 树根采集器
 * Curving ancient tree root section, strapped wooden sap trough, glowing amber glass collection jar
 * with animated falling glowing sap droplet.
 */
export function createRootCollector(mats) {
  const group = new THREE.Group();

  // Mossy stone pad
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.92, 0.22, 8), mats.cavernRockMid);
  pad.position.y = 0.11;
  group.add(pad);

  // Thick gnarled tree root arching down into the pad
  const rootArch = createGiantRoot(
    mats,
    [
      [-0.85, 3.9, -0.85],
      [-0.65, 2.35, -0.45],
      [-0.45, 1.05, -0.15],
      [-0.82, 0.15, 0.35],
    ],
    0.42
  );
  group.add(rootArch);

  // Secondary root brace
  const rootBranch = createGiantRoot(
    mats,
    [
      [-0.55, 1.6, -0.3],
      [0.25, 0.65, -0.65],
      [0.95, 0.12, -0.78],
    ],
    0.22
  );
  group.add(rootBranch);

  // Rope lashings around the root
  for (const ry of [1.45, 1.65]) {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.045, 5, 10), mats.rope);
    strap.rotation.x = Math.PI / 2 + 0.15;
    strap.position.set(-0.52, ry, -0.25);
    group.add(strap);
  }

  // Carved wooden sap drip trough extending from the root
  const trough = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.12, 0.28), mats.woodWarm);
  trough.position.set(0.05, 1.42, -0.02);
  trough.rotation.z = -0.28;
  group.add(trough);

  // Side walls of V-channel
  for (const tz of [-0.12, 0.12]) {
    const lip = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.12, 0.045), mats.woodDark);
    lip.position.set(0.05, 1.48, tz - 0.02);
    lip.rotation.z = -0.28;
    group.add(lip);
  }

  // Wooden support tripod cradle holding the glowing amber glass jar
  const cradle = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.62, 0.24, 8), mats.woodDark);
  cradle.position.set(0.58, 0.32, 0.12);
  group.add(cradle);

  // Glowing faceted amber glass collection jar
  const jarBody = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.86, 8), mats.amberGlass);
  jarBody.position.set(0.58, 0.86, 0.12);
  group.add(jarBody);

  const jarRim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 6, 10), mats.woodWarm);
  jarRim.rotation.x = Math.PI / 2;
  jarRim.position.set(0.58, 1.28, 0.12);
  group.add(jarRim);

  // Animated falling amber sap droplet
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), mats.flameCore);
  drop.scale.set(0.85, 1.35, 0.85);
  drop.position.set(0.56, 1.25, 0.12);
  group.add(drop);

  // Spare small amber flask beside cradle
  const smallFlask = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.42, 7), mats.amberGlass);
  smallFlask.position.set(-0.22, 0.42, 0.86);
  group.add(smallFlask);

  // Rich warm amber glow from the sap jar
  const sapLight = new THREE.PointLight(0xffb552, 6.8, 14, 1.55);
  sapLight.position.set(0.58, 1.15, 0.25);
  group.add(sapLight);

  group.userData.update = (elapsed) => {
    const cycle = (elapsed * 0.85) % 1;
    drop.position.y = 1.28 - cycle * 0.46;
    drop.scale.y = 1.15 + cycle * 0.45;
    sapLight.intensity = 6.4 + 0.8 * Math.sin(elapsed * 2.4);
  };

  return enableShadows(group, true, true);
}

/**
 * -1F Buildable: 苔藓树洞屋
 * Cozy Hobbit/Ghibli earthen-mound hollow with arched wood door, entwined leafy vines,
 * thick moss roof with tiny mushrooms, and warm amber-glowing round window.
 */
export function createMossHollow(mats) {
  const group = new THREE.Group();

  // Earthen mound base half-buried in moss
  const moundGeo = new THREE.SphereGeometry(1.75, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.56);
  moundGeo.scale(1.18, 0.96, 1.05);
  const mound = new THREE.Mesh(moundGeo, mats.cavernSoil);
  mound.position.y = 0.05;
  group.add(mound);

  // Thick velvety moss dome roof cap draping over the mound
  const mossCapGeo = new THREE.SphereGeometry(1.82, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.45);
  mossCapGeo.scale(1.19, 0.95, 1.06);
  const mossCap = new THREE.Mesh(mossCapGeo, mats.cavernMoss);
  mossCap.position.y = 0.22;
  group.add(mossCap);

  // Recessed timber facade wall cleanly projecting out of the front of the mossy mound
  const facade = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.32, 0.65), mats.woodWarm);
  facade.position.set(0, 0.68, 1.42);
  group.add(facade);

  // Cozy miniature overhanging timber brow above facade
  const brow = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.14, 0.56), mats.cavernMoss);
  brow.position.set(0, 1.34, 1.56);
  brow.rotation.x = 0.18;
  group.add(brow);

  // Rounded arched wooden doorway + timber arch frame
  const doorArch = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.14, 10), mats.woodDark);
  doorArch.rotation.x = Math.PI / 2;
  doorArch.position.set(-0.36, 0.72, 1.74);
  group.add(doorArch);

  const doorRect = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.68, 0.14), mats.woodDark);
  doorRect.position.set(-0.36, 0.38, 1.74);
  group.add(doorRect);

  const doorRim = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.07, 6, 12, Math.PI), mats.woodPale);
  doorRim.position.set(-0.36, 0.72, 1.8);
  group.add(doorRim);

  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), mats.brass);
  knob.position.set(-0.1, 0.58, 1.84);
  group.add(knob);

  // Glowing warm round porthole window with wooden crossbars!
  const winFrame = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.065, 6, 12), mats.woodDark);
  winFrame.position.set(0.56, 0.76, 1.76);
  group.add(winFrame);

  const winPane = new THREE.Mesh(new THREE.CircleGeometry(0.34, 12), mats.windowGlow);
  winPane.position.set(0.56, 0.76, 1.77);
  group.add(winPane);

  const winCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.055, 0.06), mats.woodDark);
  winCrossH.position.set(0.56, 0.76, 1.8);
  group.add(winCrossH);

  const winCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.68, 0.06), mats.woodDark);
  winCrossV.position.set(0.56, 0.76, 1.8);
  group.add(winCrossV);

  // Entwined leafy vines around the doorway arch & mossy roof edge
  for (let i = 0; i < 8; i++) {
    const a = (i / 7) * Math.PI;
    const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13, 0), mats.cavernMossBright);
    leaf.position.set(-0.36 + Math.cos(a) * 0.54, 0.76 + Math.sin(a) * 0.5, 1.84);
    group.add(leaf);
  }

  // Tiny glowing roof mushrooms & cobblestone stepping stones
  const roofM1 = createMiniGlowingMushroom(mats, 0.28, 0.16, true);
  roofM1.position.set(-0.62, 1.56, 0.35);
  roofM1.rotation.z = 0.22;
  group.add(roofM1);

  const roofM2 = createMiniGlowingMushroom(mats, 0.22, 0.13, false);
  roofM2.position.set(0.52, 1.62, -0.2);
  roofM2.rotation.z = -0.18;
  group.add(roofM2);

  // Cozy wooden chimney pipe poking through moss roof
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.72, 7), mats.cobbleWarm);
  pipe.position.set(0.85, 1.72, -0.35);
  pipe.rotation.z = -0.12;
  group.add(pipe);

  // Front doorstep stone & warm porch lantern post
  const step = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.54, 0.1, 7), mats.cobbleWarm);
  step.position.set(-0.36, 0.06, 2.15);
  group.add(step);

  const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 1.05, 6), mats.woodDark);
  lampPost.position.set(-1.18, 0.52, 1.88);
  group.add(lampPost);

  const porchLamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 7, 7), mats.lanternGlow);
  porchLamp.position.set(-1.18, 1.1, 1.88);
  group.add(porchLamp);

  // Strong cozy warm amber refuge light spilling out of the round window!
  const hollowLight = new THREE.PointLight(0xffbe6b, 8.6, 16, 1.5);
  hollowLight.position.set(0.25, 1.15, 2.35);
  group.add(hollowLight);

  group.userData.update = (elapsed) => {
    hollowLight.intensity = 7.8 + 0.75 * Math.sin(elapsed * 2.3 + 0.6);
  };

  return enableShadows(group, true, true);
}

/**
 * Creates the wide -1F Root & Moss Cavern horizontal diorama cross-section at y = -45.
 */
export function createCavernEnvironment(mats) {
  const group = new THREE.Group();
  group.position.y = LAYER_Y['-1'];

  // Wide polygonal mossy cavern rock platform (~36w x 22d)
  const floorGeo = new THREE.CylinderGeometry(11.6, 10.4, 2.2, 22, 2);
  floorGeo.scale(1.62, 1.0, 0.96);
  const fpos = floorGeo.attributes.position;
  for (let i = 0; i < fpos.count; i++) {
    const x = fpos.getX(i);
    const y = fpos.getY(i);
    const z = fpos.getZ(i);
    const ang = Math.atan2(z, x);
    const jag = 1 + 0.06 * Math.sin(ang * 6) + 0.035 * Math.cos(ang * 4 + 1.1);
    fpos.setX(i, x * jag);
    fpos.setZ(i, z * jag);
  }
  floorGeo.computeVertexNormals();
  const floor = new THREE.Mesh(floorGeo, mats.cavernFloor);
  floor.position.y = -1.1;
  floor.receiveShadow = true;
  group.add(floor);

  // Deep faceted cavern rock underside
  const underGeo = new THREE.ConeGeometry(11.2, 5.2, 16, 2);
  underGeo.rotateX(Math.PI);
  underGeo.scale(1.54, 1.0, 0.9);
  const under = new THREE.Mesh(underGeo, mats.cavernRockDark);
  under.position.y = -4.6;
  group.add(under);

  // Stepped rock strata & rear cavern cutaway ridge (frames left, back, and right without blocking front camera!)
  const strataSpecs = [
    [-14.8, 0.9, -4.4, 3.8, 2.2, 3.0],
    [-16.4, 1.6, -1.0, 3.4, 3.5, 4.2],
    [-13.8, 1.2, 3.2, 2.8, 2.1, 2.6],
    [-10.2, 1.5, -7.8, 4.6, 3.6, 2.8],
    [-4.8, 1.8, -8.4, 4.4, 4.2, 2.6],
    [0.8, 1.4, -8.6, 4.2, 3.2, 2.4],
    [6.2, 1.8, -8.2, 4.6, 4.0, 2.8],
    [11.4, 1.5, -7.2, 4.2, 3.4, 3.0],
    [15.4, 1.4, -3.2, 3.6, 3.2, 3.8],
    [15.8, 1.1, 1.4, 3.2, 2.4, 3.4],
    [13.4, 0.7, 4.8, 2.6, 1.5, 2.4],
  ];
  strataSpecs.forEach(([x, y, z, sx, sy, sz], i) => {
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1, 0),
      i % 2 === 0 ? mats.cavernRockMid : mats.cavernRockDark
    );
    rock.scale.set(sx, sy, sz);
    rock.position.set(x, y, z);
    rock.rotation.set(0.1 * i, 0.45 * i, 0.08 * i);
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);

    // Moss cap resting on top of the rock terrace
    const moss = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), mats.cavernMoss);
    moss.scale.set(sx * 0.85, 0.42, sz * 0.82);
    moss.position.set(x, y + sy * 0.68, z);
    moss.receiveShadow = true;
    group.add(moss);
  });

  // Cohesive sculpted rear cliff-arch cornice anchoring the hanging roots & vines
  const rearArchSpecs = [
    [-12.4, 6.2, -7.6, 4.2, 3.8, 2.6],
    [-6.6, 7.6, -8.8, 4.6, 4.2, 2.6],
    [6.8, 7.4, -8.6, 4.6, 4.0, 2.6],
    [12.6, 6.0, -7.4, 4.2, 3.6, 2.6],
  ];
  for (const [x, y, z, sx, sy, sz] of rearArchSpecs) {
    const crag = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), mats.cavernRockMid);
    crag.scale.set(sx, sy, sz);
    crag.position.set(x, y, z);
    group.add(crag);
  }

  // Soft glowing subterranean moss-teal water puddle in front-right clearing
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.4, 0.06, 12), mats.cavernPool);
  pool.scale.set(1.35, 1, 0.78);
  pool.position.set(3.4, 0.04, 4.9);
  group.add(pool);

  // Winding flat mossy stepping stones connecting central shaft to left & right wings
  const cavernSteps = [
    [-3.4, 0.8], [-5.0, 1.1], [-8.8, 0.2],
    [3.4, 0.8], [5.0, 1.1], [8.8, 0.2],
    [-2.0, -2.8], [2.2, -2.8],
  ];
  for (const [sx, sz] of cavernSteps) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.08, 7), mats.cavernRockMid);
    st.scale.set(1.2, 1, 0.85);
    st.position.set(sx, 0.04, sz);
    st.receiveShadow = true;
    group.add(st);
  }

  // Thick intertwined giant tree roots descending from ceiling and sprawling left & right
  const giantRootPaths = [
    [[-12.0, 11.8, -6.2], [-12.8, 7.2, -4.6], [-13.6, 3.1, -2.2], [-14.4, 0.4, 1.5]],
    [[-5.2, 12.2, -7.6], [-6.8, 8.0, -6.4], [-8.8, 3.6, -5.8], [-11.8, 0.5, -4.4]],
    [[-2.6, 12.4, -7.2], [-3.4, 7.5, -6.8], [-4.2, 2.4, -6.6], [-6.2, 0.3, -5.8]],
    [[3.8, 12.2, -7.4], [5.4, 7.8, -6.5], [7.8, 3.4, -5.8], [11.2, 0.4, -4.5]],
    [[11.8, 11.6, -6.0], [13.2, 6.8, -4.0], [14.2, 2.6, -1.2], [14.8, 0.3, 2.4]],
    [[7.4, 11.6, -6.8], [9.2, 6.6, -5.8], [11.4, 2.2, -3.8], [12.6, 0.3, -1.8]],
  ];
  for (const path of giantRootPaths) {
    group.add(createGiantRoot(mats, path, 0.62));
  }

  // Swaying hanging vines along ceiling rim & giant roots
  const vines = [];
  const vineCoords = [
    [-12.2, 10.6, -5.2, 3.8], [-9.4, 10.8, -6.6, 4.4], [-6.2, 11.2, -7.0, 3.5],
    [-2.2, 11.0, -6.8, 3.2], [2.8, 11.2, -6.8, 3.9], [6.8, 11.0, -6.6, 4.2],
    [10.2, 10.6, -5.8, 3.6], [13.2, 10.2, -4.2, 3.4],
  ];
  vineCoords.forEach(([vx, vy, vz, len], idx) => {
    const v = createHangingVine(mats, len, 100 + idx);
    v.position.set(vx, vy, vz);
    group.add(v);
    vines.push({ node: v, phase: idx * 0.85 });
  });

  // Ambient wild glowing mini mushroom clusters along cavern rock edges (gives cool/warm depth even before building!)
  const wildClusters = [
    [-11.8, 0.25, 3.2, true],
    [-9.2, 0.2, -5.4, false],
    [9.4, 0.2, -5.2, true],
    [11.4, 0.25, 3.6, false],
    [-2.4, 0.15, 5.2, false],
    [5.8, 0.15, 5.1, true],
  ];
  const wildMushrooms = [];
  wildClusters.forEach(([mx, my, mz, isAmber], idx) => {
    const m1 = createMiniGlowingMushroom(mats, 0.52, 0.28, isAmber);
    m1.position.set(mx, my, mz);
    const m2 = createMiniGlowingMushroom(mats, 0.34, 0.19, !isAmber);
    m2.position.set(mx + 0.36, my, mz + 0.18);
    m2.rotation.z = -0.18;
    group.add(m1, m2);
    wildMushrooms.push({ node: m1, phase: idx * 1.1 }, { node: m2, phase: idx * 1.1 + 1.5 });
  });

  // Subtle warm accent lights near left & right wild mushroom clusters for cavern readability
  const leftAmbient = new THREE.PointLight(0x88dfc2, 2.8, 13, 1.6);
  leftAmbient.position.set(-10.5, 2.2, 1.2);
  const rightAmbient = new THREE.PointLight(0xffcb78, 3.2, 14, 1.6);
  rightAmbient.position.set(10.2, 2.2, 1.0);
  group.add(leftAmbient, rightAmbient);

  return {
    group,
    update(elapsed) {
      for (const v of vines) {
        v.node.rotation.z = Math.sin(elapsed * 0.9 + v.phase) * 0.06;
        v.node.rotation.x = Math.cos(elapsed * 0.7 + v.phase) * 0.035;
      }
      for (const wm of wildMushrooms) {
        const pulse = 0.85 + 0.25 * Math.sin(elapsed * 1.8 + wm.phase);
        wm.node.userData.capMat.emissiveIntensity = wm.node.userData.baseEmissive * pulse;
      }
    },
  };
}
