import * as THREE from 'three';
import { LAYER_STEP, SHAFT_POS } from '../config.js';

function setShadows(obj, cast = true, receive = true) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
  return obj;
}

function createHangingLantern(mats, withPointLight = false, lightIntensity = 4.2, lightDistance = 12) {
  const pivot = new THREE.Group();

  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 6), mats.rope);
  cord.position.y = -0.21;
  pivot.add(cord);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 6), mats.ironDark);
  cap.position.y = -0.45;
  pivot.add(cap);

  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.28, 6), mats.lanternGlow);
  core.position.y = -0.66;
  pivot.add(core);

  const bottom = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.06, 6), mats.ironDark);
  bottom.position.y = -0.82;
  pivot.add(bottom);

  if (withPointLight) {
    const light = new THREE.PointLight(0xffbe6b, lightIntensity, lightDistance, 1.55);
    light.position.set(0, -0.75, 0);
    pivot.add(light);
    pivot.userData.light = light;
    pivot.userData.baseIntensity = lightIntensity;
  }

  return pivot;
}

function createCrate(mats, filled = false) {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.48, 0.56), mats.woodPale);
  base.position.y = 0.24;
  group.add(base);

  const frameMat = mats.woodDark;
  const slatGeo = new THREE.BoxGeometry(0.72, 0.065, 0.055);
  for (const zSign of [-1, 1]) {
    for (const yOff of [0.1, 0.41]) {
      const slat = new THREE.Mesh(slatGeo, frameMat);
      slat.position.set(0, yOff, zSign * 0.27);
      group.add(slat);
    }
  }

  if (filled) {
    const shroomPositions = [
      [-0.16, 0.52, 0.04, 0.17, true],
      [0.05, 0.55, -0.05, 0.2, false],
      [0.18, 0.51, 0.1, 0.15, true],
      [-0.04, 0.52, 0.12, 0.14, false],
    ];
    for (const [x, y, z, r, isJade] of shroomPositions) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.24, r * 0.32, r * 1.1, 6), mats.mushroomStem);
      stem.position.set(x, y - r * 0.35, z);
      group.add(stem);

      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(r, r * 0.72, 7),
        isJade ? mats.mushroomCapJade : mats.mushroomCapAmber
      );
      cap.position.set(x, y + r * 0.15, z);
      group.add(cap);
    }

    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.24, 7), mats.amberGlass);
    jar.position.set(-0.2, 0.55, -0.12);
    group.add(jar);
  }

  return group;
}

function createStrataWall(mats, width, height, segW, segH, seedOffset = 0, theme = 'earth_moss') {
  const geo = new THREE.PlaneGeometry(width, height, segW, segH);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cTop = new THREE.Color(theme === 'crystal_water' ? 0x26443d : 0x6e533c);
  const cMid = new THREE.Color(theme === 'crystal_water' ? 0x213d48 : 0x414946);
  const cBot = new THREE.Color(theme === 'crystal_water' ? 0x1c4554 : 0x28433c);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = 1 - (y + height * 0.5) / height;

    const bulge =
      Math.sin(x * 1.15 + y * 0.42 + seedOffset) * 0.36 +
      Math.cos(y * 0.85 - x * 0.7 + seedOffset * 1.7) * 0.22;
    pos.setZ(i, bulge);

    if (t < 0.45) tmp.copy(cTop).lerp(cMid, t / 0.45);
    else tmp.copy(cMid).lerp(cBot, (t - 0.45) / 0.55);

    const vJitter = 0.92 + 0.16 * Math.sin(x * 2.3 + y * 1.7 + seedOffset);
    colors[i * 3] = tmp.r * vJitter;
    colors[i * 3 + 1] = tmp.g * vJitter;
    colors[i * 3 + 2] = tmp.b * vJitter;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mats.shaftStrataVC);
  mesh.receiveShadow = true;
  return mesh;
}

function createShaftRootTendril(mats, points, radius = 0.14) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const segs = 20;
  const radSegs = 6;
  const geo = new THREE.TubeGeometry(curve, segs, radius, radSegs, false);
  const pos = geo.attributes.position;
  const ring = radSegs + 1;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const center = curve.getPointAt(t);
    const taper = 1.25 - 0.82 * t;
    for (let j = 0; j < ring; j++) {
      const idx = i * ring + j;
      pos.setXYZ(
        idx,
        center.x + (pos.getX(idx) - center.x) * taper,
        center.y + (pos.getY(idx) - center.y) * taper,
        center.z + (pos.getZ(idx) - center.z) * taper
      );
    }
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mats.rootWood);
}

/**
 * Builds a single modular vertical rock-strata tunnel segment between upperY and lowerY.
 * Supports themed strata ('earth_moss' for 0F->-1F, 'crystal_water' for -1F->-2F).
 */
function buildTunnelSegment(mats, upperY, lowerY, lanterns, tunnelLights, theme = 'earth_moss') {
  const segGroup = new THREE.Group();
  const span = Math.abs(upperY - lowerY);
  const tunnelH = Math.max(10, span - 12);
  const tunnelMidY = upperY - 1.5 - tunnelH * 0.5;
  const halfSpan = 2.35;

  const backWall = createStrataWall(mats, halfSpan * 2.15, tunnelH, 7, 15, 0.5 + Math.abs(upperY), theme);
  backWall.position.set(0, tunnelMidY, -halfSpan);
  segGroup.add(backWall);

  const leftWall = createStrataWall(mats, halfSpan * 1.95, tunnelH, 6, 15, 2.2 + Math.abs(upperY), theme);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-halfSpan, tunnelMidY, -0.25);
  segGroup.add(leftWall);

  const rightWall = createStrataWall(mats, halfSpan * 1.95, tunnelH, 6, 15, 4.1 + Math.abs(upperY), theme);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(halfSpan, tunnelMidY, -0.25);
  segGroup.add(rightWall);

  // 4 vertical timber guide rails spanning the full floor-to-floor drop
  for (const [gx, gz] of [[-1.65, -1.48], [1.65, -1.48], [-1.65, 1.48], [1.65, 1.48]]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, span, 6), mats.woodDark);
    rail.position.set(gx, (upperY + lowerY) * 0.5, gz);
    segGroup.add(rail);
  }

  // Horizontal timber cribbing rings + knee braces every 4.5 units
  for (let offset = 3.5; offset <= tunnelH + 1.5; offset += 4.5) {
    const ry = upperY - offset;
    const beamBack = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.28, 0.28), mats.woodWarm);
    beamBack.position.set(0, ry, -2.0);
    segGroup.add(beamBack);

    const beamFront = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.22, 0.22), mats.woodDark);
    beamFront.position.set(0, ry, 1.52);
    segGroup.add(beamFront);

    for (const sx of [-1, 1]) {
      const sideBeam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 4.0), mats.woodWarm);
      sideBeam.position.set(sx * 2.0, ry, -0.22);
      segGroup.add(sideBeam);

      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.15, 0.15), mats.woodDark);
      brace.position.set(sx * 1.75, ry - 0.5, -1.85);
      brace.rotation.z = sx * 0.65;
      segGroup.add(brace);
    }
  }

  if (theme === 'crystal_water') {
    // Embedded glowing ice-blue crystal shards piercing out of the wet slate shaft walls!
    const shards = [
      [-2.05, upperY - 5.2, -0.8, 0.24, 1.1, 0.65, mats.crystalIce],
      [2.05, upperY - 9.4, -1.0, 0.28, 1.35, -0.7, mats.crystalWhite],
      [-1.1, upperY - 13.8, -2.05, 0.26, 1.2, 0.35, mats.crystalIce],
      [1.95, upperY - 17.6, -0.6, 0.25, 1.25, -0.78, mats.crystalIce],
      [-1.95, upperY - 20.2, -1.1, 0.3, 1.4, 0.72, mats.crystalWhite],
    ];
    for (const [cx, cy, cz, r, h, rz, mat] of shards) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mat);
      sp.position.set(cx, cy, cz);
      sp.rotation.z = rz;
      sp.rotation.x = 0.22;
      segGroup.add(sp);
    }
  } else {
    // Dangling organic roots for upper earth/moss shaft
    const shaftRoots = [
      [[-1.95, upperY - 1.8, -1.5], [-2.15, upperY - 6.2, -1.0], [-1.85, upperY - 11.5, -1.6], [-2.05, upperY - 17.5, -1.1]],
      [[1.95, upperY - 2.4, -1.1], [2.1, upperY - 7.8, -1.6], [1.8, upperY - 13.2, -1.3], [2.05, upperY - 19.2, -0.8]],
      [[-0.75, upperY - 4.5, -2.1], [-1.15, upperY - 10.8, -1.9], [-0.55, upperY - 16.8, -2.05], [-0.95, upperY - 21.4, -1.7]],
    ];
    for (const pts of shaftRoots) {
      segGroup.add(createShaftRootTendril(mats, pts, 0.14));
    }
  }

  // Warm hanging lanterns (use intensity modulation instead of .visible to avoid shader recompiles)
  const specs = [
    [-1.75, upperY - 6.4, 1.32, 1.1, theme !== 'crystal_water'],
    [1.75, upperY - 12.6, -1.35, 2.7, true],
    [-1.75, upperY - 18.6, 1.32, 4.2, false],
  ];
  for (const [lx, ly, lz, ph, hasLight] of specs) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.1), mats.woodDark);
    bracket.position.set(lx > 0 ? lx + 0.18 : lx - 0.18, ly, lz);
    segGroup.add(bracket);

    const lan = createHangingLantern(mats, hasLight, 11.5, 18);
    lan.position.set(lx, ly, lz);
    segGroup.add(lan);
    lanterns.push({ node: lan, phase: ph });
    if (lan.userData.light) tunnelLights.push({ light: lan.userData.light, base: 11.5 });
  }

  return segGroup;
}

/**
 * Builds the modular Central Vertical Shaft Hub supporting multi-floor expansion,
 * clickable Lv.1 -> Lv.2 -> Lv.3 visual upgrades, and a live passengerMount for
 * cross-floor elevator-riding residents!
 */
export function createCentralShaft(mats, layerRegistry) {
  const root = new THREE.Group();
  root.position.set(SHAFT_POS.x, 0, SHAFT_POS.z);

  const surfaceHead = new THREE.Group();
  const tunnelGroup = new THREE.Group();
  const landings = new Map(); // layerId -> Group
  const lanterns = [];
  const tunnelLights = [];
  const interactiveGroups = new Map(); // layerId -> Group

  // ---------- 0F SURFACE HEADFRAME ----------
  const curbOuter = [
    [0, -1.96, 4.15, 0.44, 0.56],
    [0, 1.96, 4.15, 0.44, 0.56],
    [-1.96, 0, 0.56, 0.44, 3.45],
    [1.96, 0, 0.56, 0.44, 3.45],
  ];
  for (const [cx, cz, w, h, d] of curbOuter) {
    const stone = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.cobbleWarm);
    stone.position.set(cx, h * 0.5, cz);
    surfaceHead.add(stone);
  }

  const rimBeamGeo = new THREE.BoxGeometry(3.9, 0.24, 0.26);
  for (const zOff of [-1.82, 1.82]) {
    const b = new THREE.Mesh(rimBeamGeo, mats.woodDark);
    b.position.set(0, 0.46, zOff);
    surfaceHead.add(b);
  }
  const sideBeamGeo = new THREE.BoxGeometry(0.26, 0.24, 3.9);
  for (const xOff of [-1.82, 1.82]) {
    const b = new THREE.Mesh(sideBeamGeo, mats.woodDark);
    b.position.set(xOff, 0.46, 0);
    surfaceHead.add(b);
  }

  const postPositions = [
    [-1.72, -1.52, -0.09, -0.08],
    [1.72, -1.52, 0.09, -0.08],
    [-1.72, 1.52, -0.09, 0.08],
    [1.72, 1.52, 0.09, 0.08],
  ];
  for (const [px, pz, rz, rx] of postPositions) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 5.2, 7), mats.woodWarm);
    post.position.set(px * 0.88, 2.75, pz * 0.88);
    post.rotation.z = rz;
    post.rotation.x = rx;
    surfaceHead.add(post);
  }

  const topBeamFront = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.24, 0.26), mats.woodDark);
  topBeamFront.position.set(0, 5.05, 1.15);
  surfaceHead.add(topBeamFront);

  const topBeamBack = topBeamFront.clone();
  topBeamBack.position.z = -1.15;
  surfaceHead.add(topBeamBack);

  for (const xOff of [-1.35, 1.35]) {
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 2.75), mats.woodDark);
    tie.position.set(xOff, 5.05, 0);
    surfaceHead.add(tie);
  }

  for (const side of [-1, 1]) {
    const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.16, 3.28), mats.roofCedar);
    roofSlab.position.set(side * 0.98, 5.68, 0);
    roofSlab.rotation.z = -side * 0.48;
    surfaceHead.add(roofSlab);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 3.32), mats.roofCedarLight);
    trim.position.set(side * 0.62, 5.93, 0);
    trim.rotation.z = -side * 0.48;
    surfaceHead.add(trim);
  }

  const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 3.45), mats.woodDark);
  ridgeBeam.position.set(0, 6.24, 0);
  surfaceHead.add(ridgeBeam);

  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.9, 8), mats.ironDark);
  axle.rotation.z = Math.PI / 2;
  axle.position.set(0, 4.78, 0);
  surfaceHead.add(axle);

  const pulleys = [];
  for (const xOff of [-0.62, 0.62]) {
    const wheel = new THREE.Group();
    wheel.position.set(xOff, 4.78, 0);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.075, 6, 12), mats.brass);
    rim.rotation.y = Math.PI / 2;
    wheel.add(rim);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.16, 8), mats.woodDark);
    hub.rotation.z = Math.PI / 2;
    wheel.add(hub);

    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.84, 0.07), mats.woodWarm);
      spoke.rotation.x = (s * Math.PI) / 4;
      wheel.add(spoke);
    }

    surfaceHead.add(wheel);
    pulleys.push(wheel);
  }

  const lantern0L = createHangingLantern(mats, false);
  lantern0L.position.set(-1.68, 4.6, 1.25);
  surfaceHead.add(lantern0L);
  lanterns.push({ node: lantern0L, phase: 0.0 });

  const lantern0R = createHangingLantern(mats, false);
  lantern0R.position.set(1.68, 4.6, 1.25);
  surfaceHead.add(lantern0R);
  lanterns.push({ node: lantern0R, phase: 1.7 });

  // ---------- LV.2 & LV.3 VISUAL UPGRADE ORNAMENTS ON HEADFRAME ----------
  const headLv2 = new THREE.Group();
  // Brass roof finials & glowing crystal gable crest
  for (const zSign of [-1, 1]) {
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.56, 6), mats.brass);
    finial.position.set(0, 6.56, zSign * 1.55);
    headLv2.add(finial);

    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 7), mats.lanternGlow);
    orb.position.set(0, 5.72, zSign * 1.68);
    headLv2.add(orb);
  }
  // Ornate brass fascia bars along eaves
  for (const sx of [-1, 1]) {
    const brassTrim = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 3.38), mats.brass);
    brassTrim.position.set(sx * 2.02, 5.12, 0);
    headLv2.add(brassTrim);
  }
  headLv2.visible = false;
  surfaceHead.add(headLv2);

  const headLv3 = new THREE.Group();
  // Spiralling luminous eco-vines climbing the 4 headframe posts + glowing jade/amber buds!
  for (const [px, pz, sIdx] of [[-1.52, 1.32, 0], [1.52, 1.32, 1], [-1.52, -1.32, 2], [1.52, -1.32, 3]]) {
    const pts = [];
    for (let k = 0; k <= 8; k++) {
      const f = k / 8;
      const ang = f * Math.PI * 3.2 + sIdx;
      pts.push(new THREE.Vector3(px + Math.cos(ang) * 0.24, 0.4 + f * 4.7, pz + Math.sin(ang) * 0.24));
    }
    const vineCurve = new THREE.CatmullRomCurve3(pts);
    const vineMesh = new THREE.Mesh(new THREE.TubeGeometry(vineCurve, 18, 0.065, 5, false), mats.cavernMossBright);
    headLv3.add(vineMesh);

    for (let b = 1; b <= 3; b++) {
      const p = vineCurve.getPointAt(b * 0.27);
      const bud = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.13, 0),
        (b + sIdx) % 2 === 0 ? mats.mushroomCapJade : mats.mushroomCapAmber
      );
      bud.position.copy(p);
      headLv3.add(bud);
    }
  }
  // Lush moss & blossom garland along the roof ridge
  for (let i = -3; i <= 3; i++) {
    const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), mats.cavernMossBright);
    tuft.position.set(Math.sin(i) * 0.12, 6.42, i * 0.48);
    headLv3.add(tuft);
    if (i % 2 === 0) {
      const blossom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), mats.mushroomCapAmber);
      blossom.position.set(Math.cos(i) * 0.14, 6.62, i * 0.48);
      headLv3.add(blossom);
    }
  }
  headLv3.visible = false;
  surfaceHead.add(headLv3);

  // Invisible click hitbox on 0F headframe so clicking the Central Shaft opens its Upgrade card
  const headHit = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 6.2, 3.8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  headHit.position.y = 3.1;
  surfaceHead.add(headHit);
  surfaceHead.traverse((c) => {
    if (c.isMesh) c.userData.interactive = { kind: 'shaft', layer: 0 };
  });
  interactiveGroups.set(0, surfaceHead);

  // ---------- BUILD MODULAR TUNNELS & LANDINGS FOR ALL REGISTERED UNDERGROUND LAYERS ----------
  const tunnelSegments = new Map();
  const layers = layerRegistry.getAllLayers();
  for (let i = 0; i < layers.length; i++) {
    const layer = layers[i];
    if (layer.id === 0) continue;

    const prevLayer = layers[i - 1];
    const seg = buildTunnelSegment(mats, prevLayer.y, layer.y, lanterns, tunnelLights, layer.tunnelTheme);
    seg.visible = layerRegistry.isUnlocked(layer.id);
    tunnelSegments.set(layer.id, seg);
    tunnelGroup.add(seg);

    // Underground Shaft Landing
    const landing = new THREE.Group();
    landing.position.y = layer.y;

    const apronMat = layer.tunnelTheme === 'crystal_water' ? mats.riverSlateMid : mats.cavernRockMid;
    const apron = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 3.15, 0.38, 8), apronMat);
    apron.position.y = 0.18;
    apron.rotation.y = Math.PI / 8;
    landing.add(apron);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.16, 3.4), mats.woodDark);
    deck.position.y = 0.36;
    landing.add(deck);

    const crossF = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.24, 0.26), mats.woodWarm);
    crossF.position.set(0, 4.6, 1.48);
    landing.add(crossF);

    const crossB = crossF.clone();
    crossB.position.z = -1.48;
    landing.add(crossB);

    const lanL = createHangingLantern(mats, false);
    lanL.position.set(-1.72, 4.5, 1.55);
    landing.add(lanL);
    lanterns.push({ node: lanL, phase: 0.9 + Math.abs(layer.id) });

    const lanR = createHangingLantern(mats, false);
    lanR.position.set(1.72, 4.5, 1.55);
    landing.add(lanR);
    lanterns.push({ node: lanR, phase: 2.5 + Math.abs(layer.id) });

    const hubLight = new THREE.PointLight(0xffbe6b, 12.5, 22, 1.45);
    hubLight.position.set(0, 3.9, 1.65);
    landing.add(hubLight);

    const dockCrate = createCrate(mats, true);
    dockCrate.position.set(2.45, 0.34, 1.25);
    dockCrate.rotation.y = -0.35;
    landing.add(dockCrate);

    const dockCrate2 = createCrate(mats, false);
    dockCrate2.position.set(-2.5, 0.34, 1.15);
    dockCrate2.rotation.y = 0.42;
    landing.add(dockCrate2);

    const landHit = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 5.0, 3.8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    landHit.position.y = 2.5;
    landing.add(landHit);

    setShadows(landing, true, true);
    landing.traverse((c) => {
      if (c.isMesh) c.userData.interactive = { kind: 'shaft', layer: layer.id };
    });

    landings.set(layer.id, landing);
    interactiveGroups.set(layer.id, landing);
    root.add(landing);
  }

  // ---------- DYNAMIC CABLES ----------
  const cableL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1, 5), mats.rope);
  const cableR = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1, 5), mats.rope);
  root.add(cableL, cableR);

  // ---------- WOODEN / GLASS / ECO ELEVATOR PLATFORM ----------
  const elevator = new THREE.Group();
  elevator.position.y = 0.48;

  const plat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 2.35), mats.woodWarm);
  plat.position.y = 0.09;
  elevator.add(plat);

  for (const [rx, rz] of [[-1.18, -1.06], [1.18, -1.06], [-1.18, 1.06], [1.18, 1.06]]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.05, 0.11), mats.woodDark);
    p.position.set(rx, 0.62, rz);
    elevator.add(p);
  }

  for (const yRail of [0.55, 0.96]) {
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 2.16), mats.woodPale);
    railL.position.set(-1.18, yRail, 0);
    elevator.add(railL);

    const railR = railL.clone();
    railR.position.x = 1.18;
    elevator.add(railR);

    const railBack = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.09, 0.08), mats.woodPale);
    railBack.position.set(0, yRail, -1.06);
    elevator.add(railBack);
  }

  for (const xOff of [-1.18, 1.18]) {
    const riser = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.55, 0.12), mats.woodDark);
    riser.position.set(xOff, 1.65, 0);
    elevator.add(riser);
  }
  const yokeBar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.2), mats.ironDark);
  yokeBar.position.set(0, 2.42, 0);
  elevator.add(yokeBar);

  const liftLantern = createHangingLantern(mats, false);
  liftLantern.scale.setScalar(0.75);
  liftLantern.position.set(0, 2.38, -0.58);
  elevator.add(liftLantern);
  lanterns.push({ node: liftLantern, phase: 3.3 });

  // Lv.2 Glass Sightseeing Elevator Panels + Brass Corner Caps!
  const elevLv2 = new THREE.Group();
  const glassSideGeo = new THREE.BoxGeometry(0.04, 0.84, 2.02);
  for (const sx of [-1, 1]) {
    const pane = new THREE.Mesh(glassSideGeo, mats.clearGlass);
    pane.position.set(sx * 1.16, 0.6, 0);
    elevLv2.add(pane);
  }
  const glassBack = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.84, 0.04), mats.clearGlass);
  glassBack.position.set(0, 0.6, -1.04);
  elevLv2.add(glassBack);

  for (const [bx, bz] of [[-1.18, -1.06], [1.18, -1.06], [-1.18, 1.06], [1.18, 1.06]]) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), mats.brass);
    cap.position.set(bx, 1.18, bz);
    elevLv2.add(cap);
  }
  const brassYoke = new THREE.Mesh(new THREE.BoxGeometry(2.66, 0.08, 0.24), mats.brass);
  brassYoke.position.set(0, 2.52, 0);
  elevLv2.add(brassYoke);
  elevLv2.visible = false;
  elevator.add(elevLv2);

  // Lv.3 Bioluminescent Vine Accent on Elevator Yoke!
  const elevLv3 = new THREE.Group();
  for (const sx of [-1, 1]) {
    const bud = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), mats.mushroomCapJade);
    bud.position.set(sx * 1.18, 2.48, 0.14);
    elevLv3.add(bud);
  }
  const centerBloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), mats.mushroomCapAmber);
  centerBloom.position.set(0, 2.6, 0.12);
  elevLv3.add(centerBloom);
  elevLv3.visible = false;
  elevator.add(elevLv3);

  // Cargo crates tucked toward the back of the elevator so front deck has room for riding residents!
  const emptyCargo = new THREE.Group();
  const ec1 = createCrate(mats, false);
  ec1.position.set(-0.56, 0.18, -0.42);
  ec1.rotation.y = 0.08;
  const ec2 = createCrate(mats, false);
  ec2.position.set(0.56, 0.18, -0.44);
  ec2.rotation.y = -0.14;
  emptyCargo.add(ec1, ec2);
  elevator.add(emptyCargo);

  const fullCargo = new THREE.Group();
  const fc1 = createCrate(mats, true);
  fc1.position.set(-0.56, 0.18, -0.42);
  fc1.rotation.y = 0.08;
  const fc2 = createCrate(mats, true);
  fc2.position.set(0.56, 0.18, -0.44);
  fc2.rotation.y = -0.14;
  fullCargo.add(fc1, fc2);
  fullCargo.visible = false;
  elevator.add(fullCargo);

  // Dedicated Passenger Mount for real cross-floor elevator-riding chibi residents!
  const passengerMount = new THREE.Group();
  passengerMount.position.set(0, 0.18, 0.36);
  elevator.add(passengerMount);

  setShadows(surfaceHead, true, true);
  setShadows(elevator, true, true);

  root.add(surfaceHead, tunnelGroup, elevator);

  let prevElevY = 0.48;
  let tunnelLightsActive = false;
  let upgradeAnim = null;

  function setUpgradeLevel(level, animate = false) {
    headLv2.visible = level >= 2;
    elevLv2.visible = level >= 2;
    headLv3.visible = level >= 3;
    elevLv3.visible = level >= 3;
    if (animate) {
      upgradeAnim = { elapsed: 0, duration: 0.42 };
    }
  }

  return {
    root,
    surfaceHead,
    tunnelGroup,
    landings,
    elevator,
    passengerMount,
    getInteractiveForLayer(layerId) {
      return interactiveGroups.get(layerId) || null;
    },
    setVisibleLandings(predicate) {
      surfaceHead.visible = predicate(0);
      for (const [id, g] of landings.entries()) {
        g.visible = predicate(id);
      }
      for (const [id, seg] of tunnelSegments.entries()) {
        seg.visible = layerRegistry.isUnlocked(id);
      }
    },
    syncUnlockedTunnels() {
      for (const [id, seg] of tunnelSegments.entries()) {
        seg.visible = layerRegistry.isUnlocked(id);
      }
    },
    setTunnelLightsEnabled(enabled) {
      tunnelLightsActive = enabled;
      for (const item of tunnelLights) {
        item.light.intensity = enabled ? item.base : 0;
      }
    },
    setUpgradeLevel,
    update(elapsed, dt, normalizedDepth, hasCargo) {
      const deepest = layerRegistry.getDeepestUnlockedLayer();
      const bottomBaseY = deepest ? deepest.y : -LAYER_STEP;
      const topY = 0.48;
      const bottomY = bottomBaseY + 0.46;
      const targetY = THREE.MathUtils.lerp(topY, bottomY, normalizedDepth);
      const deltaY = targetY - prevElevY;
      prevElevY = targetY;

      elevator.position.y = targetY;

      const pulleyY = 4.78;
      const yokeY = targetY + 2.42;
      const len = Math.max(0.2, pulleyY - yokeY);
      const midY = (pulleyY + yokeY) * 0.5;

      cableL.scale.set(1, len, 1);
      cableL.position.set(-0.62, midY, 0);
      cableR.scale.set(1, len, 1);
      cableR.position.set(0.62, midY, 0);

      const spin = deltaY * 2.2;
      for (const p of pulleys) {
        p.rotation.x += spin;
      }

      emptyCargo.visible = !hasCargo;
      fullCargo.visible = hasCargo;

      if (upgradeAnim) {
        upgradeAnim.elapsed += dt;
        const t = Math.min(1, upgradeAnim.elapsed / upgradeAnim.duration);
        const bounce = 1 + Math.sin(t * Math.PI) * 0.08;
        surfaceHead.scale.set(bounce, 1 + Math.sin(t * Math.PI) * 0.06, bounce);
        elevator.scale.setScalar(bounce);
        if (t >= 1) {
          surfaceHead.scale.setScalar(1);
          elevator.scale.setScalar(1);
          upgradeAnim = null;
        }
      }

      for (const l of lanterns) {
        l.node.rotation.z = Math.sin(elapsed * 1.45 + l.phase) * 0.065;
        l.node.rotation.x = Math.cos(elapsed * 1.15 + l.phase * 1.3) * 0.04;
        if (l.node.userData.light) {
          const base = tunnelLightsActive ? l.node.userData.baseIntensity : 0;
          l.node.userData.light.intensity = base * (0.94 + 0.08 * Math.sin(elapsed * 3.1 + l.phase));
        }
      }
    },
  };
}
