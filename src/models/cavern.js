import * as THREE from 'three';
import { LAYER_Y, SHAFT_POS } from '../config.js';
import { createWaterRippleTexture } from '../textures.js';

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
 * Builds an organic sinuous variable-radius gnarled tree root using CatmullRomCurve3
 * with knotted radius undulation, bark-to-moss vertex colors, and optional forked sub-roots.
 */
function createOrganicRootSegment(mats, controlPoints, startRadius = 0.72, endRadius = 0.14, seed = 1) {
  const curve = new THREE.CatmullRomCurve3(
    controlPoints.map((p) => new THREE.Vector3(p[0], p[1], p[2]))
  );
  const tubularSegments = 28;
  const radialSegments = 8;
  const geo = new THREE.TubeGeometry(curve, tubularSegments, 1.0, radialSegments, false);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const ringVerts = radialSegments + 1;

  const cBarkLight = new THREE.Color(0x9b7554);
  const cBarkDark = new THREE.Color(0x523b2a);
  const cMossTint = new THREE.Color(0x4b7757);
  const tmpC = new THREE.Color();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const center = curve.getPointAt(t);
    // Flared thick upper crown -> organic sinuous taper -> slender soil tip
    const flare = Math.pow(1 - t, 1.55);
    const knot = 1 + 0.14 * Math.sin(t * 14.0 + seed * 2.1) + 0.08 * Math.cos(t * 23.0 + seed);
    const baseR = THREE.MathUtils.lerp(endRadius, startRadius, flare) * knot;

    for (let j = 0; j < ringVerts; j++) {
      const idx = i * ringVerts + j;
      const ang = (j / radialSegments) * Math.PI * 2;
      // Bark ridge fluting around circumference
      const ridge = 1 + 0.11 * Math.sin(ang * 3 + t * 8 + seed);
      const vx = pos.getX(idx) - center.x;
      const vy = pos.getY(idx) - center.y;
      const vz = pos.getZ(idx) - center.z;
      const r = baseR * ridge;
      pos.setXYZ(idx, center.x + vx * r, center.y + vy * r, center.z + vz * r);

      // Bark color variation + damp green moss clinging near ground & upper faces
      const ridgeShade = 0.45 + 0.45 * Math.sin(ang * 2 + seed + t * 5);
      tmpC.copy(cBarkDark).lerp(cBarkLight, ridgeShade);
      const mossMix = THREE.MathUtils.clamp((t - 0.52) * 0.95 + (vy > 0.25 ? 0.22 : 0), 0, 0.55);
      tmpC.lerp(cMossTint, mossMix);

      colors[idx * 3] = tmpC.r;
      colors[idx * 3 + 1] = tmpC.g;
      colors[idx * 3 + 2] = tmpC.b;
    }
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mats.rootWoodVC);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createOrganicGnarledRootTree(mats, mainPts, branches = [], startR = 0.85, seed = 1) {
  const g = new THREE.Group();
  g.add(createOrganicRootSegment(mats, mainPts, startR, startR * 0.18, seed));
  branches.forEach((bPts, idx) => {
    g.add(createOrganicRootSegment(mats, bPts, startR * 0.48, startR * 0.1, seed + 17 * (idx + 1)));
  });
  return g;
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
 * Refined -1F Subterranean Grotto Pond:
 * low-glare matte translucent emerald water, mossy boulder shoreline, lily pads,
 * aquatic grass reeds, and gently breathing concentric ripples.
 */
function createCavernPond(mats) {
  const group = new THREE.Group();
  group.position.set(3.4, 0, 5.2);

  // Dark recessed basin bed
  const bed = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.55, 0.05, 14), mats.cavernPoolBed);
  bed.scale.set(1.32, 1, 0.8);
  bed.position.y = 0.025;
  group.add(bed);

  // Matte-translucent emerald water sheet (no harsh white specular!)
  const water = new THREE.Mesh(new THREE.CylinderGeometry(2.18, 2.25, 0.05, 14), mats.cavernPool);
  water.scale.set(1.32, 1, 0.8);
  water.position.y = 0.075;
  group.add(water);

  // Organic ring of varied mossy shore stones
  const rand = seeded(404);
  const rockCount = 15;
  for (let i = 0; i < rockCount; i++) {
    const a = (i / rockCount) * Math.PI * 2 + (rand() - 0.5) * 0.18;
    const rx = Math.cos(a) * (2.88 + (rand() - 0.5) * 0.26);
    const rz = Math.sin(a) * (1.76 + (rand() - 0.5) * 0.2);
    const s = 0.24 + rand() * 0.26;
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(s, 0),
      i % 3 === 0 ? mats.cavernMoss : mats.cavernRockMid
    );
    rock.scale.set(1.25, 0.58 + rand() * 0.22, 1.05);
    rock.position.set(rx, s * 0.34, rz);
    rock.rotation.set(rand(), rand() * 3, rand());
    rock.receiveShadow = true;
    rock.castShadow = true;
    group.add(rock);
  }

  // Floating notched lily pads
  const lilySpecs = [
    [-1.15, 0.11, -0.35, 0.34, 0.6],
    [-0.65, 0.11, -0.62, 0.24, 2.1],
    [1.1, 0.11, 0.32, 0.32, 3.8],
    [1.52, 0.11, -0.1, 0.22, 1.2],
    [-0.1, 0.11, 0.72, 0.27, 4.9],
  ];
  const lilies = [];
  for (const [lx, ly, lz, lr, rot] of lilySpecs) {
    const padGeo = new THREE.CylinderGeometry(lr, lr, 0.03, 9, 1, false, 0.28, Math.PI * 1.85);
    const pad = new THREE.Mesh(padGeo, mats.lilyPad);
    pad.position.set(lx, ly, lz);
    pad.rotation.y = rot;
    group.add(pad);
    lilies.push({ node: pad, baseY: ly, phase: rot });
  }

  // Slender aquatic reeds along far pond shore
  const reedClusters = [
    [-2.1, -0.95], [-1.75, -1.25], [1.95, -0.85], [2.35, 0.25],
  ];
  for (const [rx, rz] of reedClusters) {
    for (let k = 0; k < 4; k++) {
      const h = 0.45 + rand() * 0.4;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.055, h, 4), mats.reedGreen);
      blade.position.set(rx + (rand() - 0.5) * 0.28, h * 0.46, rz + (rand() - 0.5) * 0.28);
      blade.rotation.z = (rand() - 0.5) * 0.32;
      blade.rotation.x = (rand() - 0.5) * 0.28;
      group.add(blade);
    }
  }

  // Animated soft breathing concentric ripples
  const rippleTex = createWaterRippleTexture();
  const ripples = [];
  const rippleOffsets = [[-0.25, -0.05, 0.0], [0.65, 0.22, 0.5]];
  for (const [rx, rz, ph] of rippleOffsets) {
    const mat = new THREE.MeshBasicMaterial({
      map: rippleTex,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.1), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(rx, 0.115, rz);
    group.add(mesh);
    ripples.push({ mesh, mat, phase: ph });
  }

  return {
    group,
    update(elapsed) {
      for (const l of lilies) {
        l.node.position.y = l.baseY + Math.sin(elapsed * 1.4 + l.phase) * 0.014;
        l.node.rotation.y = l.phase + Math.sin(elapsed * 0.6 + l.phase) * 0.05;
      }
      for (const r of ripples) {
        const t = (elapsed * 0.28 + r.phase) % 1;
        const sc = 0.42 + t * 1.35;
        r.mesh.scale.set(sc, sc, 1);
        r.mat.opacity = Math.sin(t * Math.PI) * 0.42;
      }
    },
  };
}

/**
 * -1F Buildable: 荧光菌圃
 */
export function createMushroomBed(mats) {
  const group = new THREE.Group();

  const frameOuter = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.44, 2.25), mats.woodDark);
  frameOuter.position.y = 0.22;
  group.add(frameOuter);

  for (const [px, pz] of [[-1.3, -1.1], [1.3, -1.1], [-1.3, 1.1], [1.3, 1.1]]) {
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.62, 6), mats.woodWarm);
    peg.position.set(px, 0.31, pz);
    group.add(peg);
  }

  const soil = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.36, 1.98), mats.cavernSoil);
  soil.position.y = 0.32;
  group.add(soil);

  for (const [mx, mz] of [[-0.95, 0.72], [0.92, -0.68], [-0.85, -0.74]]) {
    const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), mats.cavernMossBright);
    tuft.scale.set(1.3, 0.55, 1.1);
    tuft.position.set(mx, 0.52, mz);
    group.add(tuft);
  }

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

  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.32, 7), mats.woodPale);
  basket.position.set(1.55, 0.16, 0.78);
  group.add(basket);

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
 * -1F Buildable: 树根采集器 (upgraded with organic sinuous gnarled root + amber sap jar)
 */
export function createRootCollector(mats) {
  const group = new THREE.Group();

  const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.92, 0.22, 8), mats.cavernRockMid);
  pad.position.y = 0.11;
  group.add(pad);

  // Organic gnarled arched root with side claw tendrils
  const rootTree = createOrganicGnarledRootTree(
    mats,
    [
      [-1.05, 4.1, -0.95],
      [-0.58, 2.75, -0.58],
      [-0.72, 1.65, -0.22],
      [-0.42, 0.78, -0.05],
      [-0.95, 0.12, 0.55],
    ],
    [
      [[-0.62, 1.85, -0.28], [0.15, 0.85, -0.68], [0.98, 0.1, -0.78]],
      [[-0.55, 1.15, -0.14], [-1.12, 0.52, -0.52], [-1.45, 0.1, -0.2]],
    ],
    0.46,
    73
  );
  group.add(rootTree);

  for (const ry of [1.45, 1.65]) {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 5, 10), mats.rope);
    strap.rotation.x = Math.PI / 2 + 0.15;
    strap.position.set(-0.62, ry, -0.2);
    group.add(strap);
  }

  const trough = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.12, 0.28), mats.woodWarm);
  trough.position.set(0.02, 1.42, 0.0);
  trough.rotation.z = -0.28;
  group.add(trough);

  for (const tz of [-0.12, 0.12]) {
    const lip = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.12, 0.045), mats.woodDark);
    lip.position.set(0.02, 1.48, tz);
    lip.rotation.z = -0.28;
    group.add(lip);
  }

  const cradle = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.62, 0.24, 8), mats.woodDark);
  cradle.position.set(0.58, 0.32, 0.12);
  group.add(cradle);

  const jarBody = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.86, 8), mats.amberGlass);
  jarBody.position.set(0.58, 0.86, 0.12);
  group.add(jarBody);

  const jarRim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 6, 10), mats.woodWarm);
  jarRim.rotation.x = Math.PI / 2;
  jarRim.position.set(0.58, 1.28, 0.12);
  group.add(jarRim);

  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), mats.flameCore);
  drop.scale.set(0.85, 1.35, 0.85);
  drop.position.set(0.56, 1.25, 0.12);
  group.add(drop);

  const smallFlask = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.42, 7), mats.amberGlass);
  smallFlask.position.set(-0.22, 0.42, 0.86);
  group.add(smallFlask);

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
 */
export function createMossHollow(mats) {
  const group = new THREE.Group();

  const moundGeo = new THREE.SphereGeometry(1.75, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.56);
  moundGeo.scale(1.18, 0.96, 1.05);
  const mound = new THREE.Mesh(moundGeo, mats.cavernSoil);
  mound.position.y = 0.05;
  group.add(mound);

  const mossCapGeo = new THREE.SphereGeometry(1.82, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.45);
  mossCapGeo.scale(1.19, 0.95, 1.06);
  const mossCap = new THREE.Mesh(mossCapGeo, mats.cavernMoss);
  mossCap.position.y = 0.22;
  group.add(mossCap);

  const facade = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.32, 0.65), mats.woodWarm);
  facade.position.set(0, 0.68, 1.42);
  group.add(facade);

  const brow = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.14, 0.56), mats.cavernMoss);
  brow.position.set(0, 1.34, 1.56);
  brow.rotation.x = 0.18;
  group.add(brow);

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

  for (let i = 0; i < 8; i++) {
    const a = (i / 7) * Math.PI;
    const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13, 0), mats.cavernMossBright);
    leaf.position.set(-0.36 + Math.cos(a) * 0.54, 0.76 + Math.sin(a) * 0.5, 1.84);
    group.add(leaf);
  }

  const roofM1 = createMiniGlowingMushroom(mats, 0.28, 0.16, true);
  roofM1.position.set(-0.62, 1.56, 0.35);
  roofM1.rotation.z = 0.22;
  group.add(roofM1);

  const roofM2 = createMiniGlowingMushroom(mats, 0.22, 0.13, false);
  roofM2.position.set(0.52, 1.62, -0.2);
  roofM2.rotation.z = -0.18;
  group.add(roofM2);

  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.72, 7), mats.cobbleWarm);
  pipe.position.set(0.85, 1.72, -0.35);
  pipe.rotation.z = -0.12;
  group.add(pipe);

  const step = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.54, 0.1, 7), mats.cobbleWarm);
  step.position.set(-0.36, 0.06, 2.15);
  group.add(step);

  const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 1.05, 6), mats.woodDark);
  lampPost.position.set(-1.18, 0.52, 1.88);
  group.add(lampPost);

  const porchLamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 7, 7), mats.lanternGlow);
  porchLamp.position.set(-1.18, 1.1, 1.88);
  group.add(porchLamp);

  const hollowLight = new THREE.PointLight(0xffbe6b, 8.6, 16, 1.5);
  hollowLight.position.set(0.25, 1.15, 2.35);
  group.add(hollowLight);

  group.userData.update = (elapsed) => {
    hollowLight.intensity = 8.2 + 0.75 * Math.sin(elapsed * 2.3 + 0.6);
  };

  return enableShadows(group, true, true);
}

function sampleCavernHeight(x, z) {
  const rEllip = Math.hypot(x / 16.5, z / 11.2);
  if (rEllip <= 0.94) return 0;
  const t = Math.min(1, (rEllip - 0.94) / 1.7);
  const smooth = t * t * (3 - 2 * t);
  const dirWeight = z > 10 ? 0.2 : z < -6 ? 1.55 : 1.0;
  const strata =
    Math.sin(x * 0.09 + 1.1) * Math.cos(z * 0.08) * 3.8 +
    Math.sin(x * 0.16 - z * 0.14) * 1.9 +
    5.6;
  return smooth * dirWeight * strata;
}

/**
 * Creates the vast enclosed -1F Root & Moss Cavern at y = -32:
 * continuous mossy rock floor fading into deep teal fog, surrounding multi-layered
 * rock pillars/walls, sinuous branched organic giant roots, refined grotto pond,
 * hanging vines & cavern micro-details.
 */
export function createCavernEnvironment(mats) {
  const group = new THREE.Group();
  group.position.y = LAYER_Y['-1'];

  // Vast continuous mossy cavern terrain (260 x 260) — zero floating disc edges!
  const floorGeo = new THREE.PlaneGeometry(260, 260, 88, 88);
  floorGeo.rotateX(-Math.PI / 2);
  const fpos = floorGeo.attributes.position;
  const fcol = new Float32Array(fpos.count * 3);

  const cMossCenter = new THREE.Color(0xcde2d5);
  const cRockMid = new THREE.Color(0x9ab4a9);
  const cRockDeep = new THREE.Color(0x526b64);
  const tmpC = new THREE.Color();

  for (let i = 0; i < fpos.count; i++) {
    const x = fpos.getX(i);
    const z = fpos.getZ(i);
    const y = sampleCavernHeight(x, z);
    fpos.setY(i, y);

    const dist = Math.hypot(x, z);
    if (dist < 15) {
      const m = 0.5 + 0.5 * Math.sin(x * 0.25 - z * 0.2);
      tmpC.copy(cRockMid).lerp(cMossCenter, 0.4 + 0.5 * m);
    } else {
      tmpC.copy(cRockMid).lerp(cRockDeep, Math.min(1, (dist - 15) / 36));
    }
    fcol[i * 3] = tmpC.r;
    fcol[i * 3 + 1] = tmpC.g;
    fcol[i * 3 + 2] = tmpC.b;
  }
  floorGeo.setAttribute('color', new THREE.BufferAttribute(fcol, 3));
  floorGeo.computeVertexNormals();

  const floor = new THREE.Mesh(floorGeo, mats.cavernFloor);
  floor.receiveShadow = true;
  group.add(floor);

  // Inner terraced moss boulders framing the cavern clearing
  const strataSpecs = [
    [-14.8, 0.9, -4.4, 3.8, 2.4, 3.0],
    [-16.4, 1.8, -0.8, 3.6, 3.8, 4.2],
    [-14.2, 1.2, 3.4, 2.8, 2.2, 2.6],
    [-10.4, 1.8, -8.2, 4.8, 4.2, 3.0],
    [-4.8, 2.1, -9.0, 4.4, 4.6, 2.8],
    [1.0, 1.8, -9.2, 4.2, 3.8, 2.6],
    [6.4, 2.1, -8.8, 4.8, 4.4, 3.0],
    [11.6, 1.7, -7.6, 4.4, 3.8, 3.0],
    [15.4, 1.6, -3.2, 3.8, 3.5, 3.8],
    [16.0, 1.2, 1.6, 3.2, 2.6, 3.4],
    [13.8, 0.8, 5.2, 2.6, 1.7, 2.4],
  ];
  strataSpecs.forEach(([x, y, z, sx, sy, sz], i) => {
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1, 0),
      i % 3 === 0 ? mats.cavernRockWarm : i % 2 === 0 ? mats.cavernRockMid : mats.cavernRockDark
    );
    rock.scale.set(sx, sy, sz);
    rock.position.set(x, y, z);
    rock.rotation.set(0.1 * i, 0.45 * i, 0.08 * i);
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);

    const moss = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), mats.cavernMoss);
    moss.scale.set(sx * 0.85, 0.42, sz * 0.82);
    moss.position.set(x, y + sy * 0.68, z);
    moss.receiveShadow = true;
    group.add(moss);
  });

  // Outer ring of towering subterranean cavern rock columns & dark silhouette cliffs (enclosed grotto feel!)
  const wallRand = seeded(551);
  for (let i = 0; i < 32; i++) {
    const ang = -Math.PI * 1.08 + (i / 31) * Math.PI * 1.16;
    const dist = 20 + wallRand() * 24;
    const rx = Math.cos(ang) * dist * 1.2;
    const rz = Math.sin(ang) * dist;
    if (rz > 12) continue;

    const colH = 8 + wallRand() * 14;
    const colR = 2.6 + wallRand() * 3.8;
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(colR * 0.72, colR * 1.18, colH, 7),
      i % 2 === 0 ? mats.cavernRockDark : mats.cavernRockMid
    );
    col.position.set(rx, colH * 0.42, rz);
    col.rotation.set((wallRand() - 0.5) * 0.14, wallRand() * Math.PI, (wallRand() - 0.5) * 0.14);
    group.add(col);
  }

  // Organic gnarled giant tree roots curving down from upper cavern rock & branching into the earth!
  const gnarledRootSpecs = [
    {
      seed: 11,
      startR: 0.92,
      main: [
        [-11.8, 13.8, -7.8], [-12.6, 10.2, -5.8], [-11.5, 6.8, -4.4],
        [-12.8, 3.6, -2.5], [-13.6, 1.2, 0.2], [-14.2, -0.2, 2.8],
      ],
      branches: [
        [[-12.2, 4.4, -3.1], [-10.6, 2.1, -3.5], [-9.2, 0.4, -4.2], [-7.8, -0.2, -4.8]],
        [[-13.0, 2.4, -1.2], [-14.2, 0.9, 1.1], [-15.2, -0.2, 3.2]],
      ],
    },
    {
      seed: 22,
      startR: 0.86,
      main: [
        [-6.2, 14.4, -8.8], [-5.2, 10.6, -7.5], [-7.1, 7.1, -6.6],
        [-8.6, 3.7, -5.9], [-10.4, 1.1, -5.1], [-12.2, -0.2, -3.8],
      ],
      branches: [
        [[-7.8, 5.2, -6.2], [-5.9, 2.6, -6.4], [-4.5, 0.6, -6.8], [-3.2, -0.2, -6.4]],
        [[-9.5, 2.1, -5.4], [-9.8, 0.6, -3.6], [-9.4, -0.2, -2.2]],
      ],
    },
    {
      seed: 33,
      startR: 0.88,
      main: [
        [5.6, 14.4, -8.8], [4.6, 10.8, -7.4], [6.6, 7.2, -6.5],
        [8.4, 3.8, -5.8], [10.3, 1.2, -4.8], [12.0, -0.2, -3.4],
      ],
      branches: [
        [[7.4, 5.1, -6.1], [5.4, 2.5, -6.3], [3.8, 0.5, -6.6], [2.6, -0.2, -6.0]],
        [[9.4, 2.0, -5.2], [9.8, 0.6, -3.4], [9.2, -0.2, -2.1]],
      ],
    },
    {
      seed: 44,
      startR: 0.94,
      main: [
        [11.6, 13.6, -7.4], [12.9, 9.8, -5.4], [11.9, 6.4, -3.9],
        [13.4, 3.2, -1.8], [14.2, 1.0, 0.9], [14.8, -0.2, 3.5],
      ],
      branches: [
        [[12.6, 4.1, -2.5], [11.0, 1.9, -2.9], [9.6, 0.4, -3.8], [8.2, -0.2, -4.4]],
        [[13.8, 1.8, -0.2], [12.6, 0.5, 2.0], [11.8, -0.2, 3.6]],
      ],
    },
  ];
  for (const r of gnarledRootSpecs) {
    group.add(createOrganicGnarledRootTree(mats, r.main, r.branches, r.startR, r.seed));
  }

  // Refined low-glare grotto pond with mossy boulders, lily pads, reeds & breathing ripples
  const pond = createCavernPond(mats);
  group.add(pond.group);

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

  // Instanced low cavern moss tufts & mossy pebbles to break up flat cavern ground (2 draw calls!)
  const dRand = seeded(722);
  const dummy = new THREE.Object3D();
  const mossTuftGeo = new THREE.DodecahedronGeometry(0.18, 0);
  const mossTuftInst = new THREE.InstancedMesh(mossTuftGeo, mats.cavernMossBright, 70);
  let mIdx = 0;
  for (let i = 0; i < 110 && mIdx < 70; i++) {
    const x = (dRand() - 0.5) * 30;
    const z = (dRand() - 0.5) * 18;
    if (Math.hypot(x - SHAFT_POS.x, z - SHAFT_POS.z) < 4.0) continue;
    if (Math.hypot(x - 3.4, z - 5.2) < 3.4) continue; // keep out of pond
    const y = sampleCavernHeight(x, z);
    dummy.position.set(x, y + 0.05, z);
    dummy.rotation.set(dRand(), dRand() * 3, dRand());
    dummy.scale.set(1.1 + dRand() * 1.1, 0.4 + dRand() * 0.35, 1.0 + dRand() * 1.0);
    dummy.updateMatrix();
    mossTuftInst.setMatrixAt(mIdx++, dummy.matrix);
  }
  mossTuftInst.count = mIdx;
  mossTuftInst.receiveShadow = true;
  group.add(mossTuftInst);

  const pebGeo = new THREE.DodecahedronGeometry(0.16, 0);
  const pebInst = new THREE.InstancedMesh(pebGeo, mats.pebbleMoss, 48);
  for (let i = 0; i < 48; i++) {
    const x = (dRand() - 0.5) * 28;
    const z = (dRand() - 0.5) * 17;
    const y = sampleCavernHeight(x, z);
    dummy.position.set(x, y + 0.04, z);
    dummy.rotation.set(dRand() * 3, dRand() * 3, dRand() * 3);
    dummy.scale.set(0.85 + dRand() * 0.9, 0.45 + dRand() * 0.35, 0.8 + dRand() * 0.9);
    dummy.updateMatrix();
    pebInst.setMatrixAt(i, dummy.matrix);
  }
  pebInst.receiveShadow = true;
  group.add(pebInst);

  // Swaying hanging vines along upper roots & rock arches
  const vines = [];
  const vineCoords = [
    [-12.0, 10.6, -5.2, 3.8], [-9.2, 10.8, -6.6, 4.4], [-6.2, 11.2, -7.0, 3.5],
    [-2.4, 11.0, -6.8, 3.2], [2.8, 11.2, -6.8, 3.9], [6.8, 11.0, -6.6, 4.2],
    [10.2, 10.6, -5.8, 3.6], [13.2, 10.2, -4.2, 3.4],
  ];
  vineCoords.forEach(([vx, vy, vz, len], idx) => {
    const v = createHangingVine(mats, len, 100 + idx);
    v.position.set(vx, vy, vz);
    group.add(v);
    vines.push({ node: v, phase: idx * 0.85 });
  });

  // Ambient wild glowing mini mushroom clusters
  const wildClusters = [
    [-11.8, 0.1, 3.2, true],
    [-9.2, 0.1, -5.4, false],
    [9.4, 0.1, -5.2, true],
    [11.4, 0.1, 3.6, false],
    [-2.4, 0.08, 5.4, false],
    [-6.6, 0.08, 5.8, true],
    [7.4, 0.08, 5.1, true],
    [-1.2, 0.08, -5.8, false],
  ];
  const wildMushrooms = [];
  wildClusters.forEach(([mx, my, mz, isAmber], idx) => {
    const groundY = sampleCavernHeight(mx, mz) + my;
    const m1 = createMiniGlowingMushroom(mats, 0.52, 0.28, isAmber);
    m1.position.set(mx, groundY, mz);
    const m2 = createMiniGlowingMushroom(mats, 0.34, 0.19, !isAmber);
    m2.position.set(mx + 0.36, groundY, mz + 0.18);
    m2.rotation.z = -0.18;
    group.add(m1, m2);
    wildMushrooms.push({ node: m1, phase: idx * 1.1 }, { node: m2, phase: idx * 1.1 + 1.5 });
  });

  const leftAmbient = new THREE.PointLight(0x88dfc2, 3.0, 14, 1.6);
  leftAmbient.position.set(-10.5, 2.2, 1.2);
  const rightAmbient = new THREE.PointLight(0xffcb78, 3.2, 14, 1.6);
  rightAmbient.position.set(10.2, 2.2, 1.0);
  group.add(leftAmbient, rightAmbient);

  return {
    group,
    update(elapsed) {
      pond.update(elapsed);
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
