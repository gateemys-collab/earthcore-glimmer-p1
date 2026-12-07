import * as THREE from 'three';
import {
  BURIED_WONDERS,
  CAMPFIRE_POS,
  CAVE_DEPTH,
  FIELD_MAX_X,
  FIELD_MAX_Y,
  FIELD_MIN_X,
  FIELD_MIN_Y,
  FIELD_NX,
  FIELD_NY,
} from '../config.js';
import { createSoftGlowTexture } from '../textures.js';
import { createMossHollow, createMushroomBed, createRootCollector } from './cavern.js';
import { createCrystalVeinMine, createSunMotherTree, createWaterwheelPump } from './diorama.js';
import { createCrystalCluster } from './river_cavern.js';
import { createCampfire, createCurioShop } from './surface.js';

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

// Soft layered geological color ramp (Ghibli warm clay -> mossy root earth -> tranquil teal slate -> deep cerulean crystal)
// Strictly ZERO purple, magenta, fluorescent pink, or cyber-neon!
const STRATA_COLS = [
  { y: 0.0, col: new THREE.Color(0x7c5a41) },    // warm topsoil clay
  { y: -4.5, col: new THREE.Color(0x634a39) },   // rich root loam
  { y: -9.5, col: new THREE.Color(0x3f4f46) },   // mossy twilight earth
  { y: -15.5, col: new THREE.Color(0x2c474f) },  // tranquil blue-teal slate
  { y: -21.0, col: new THREE.Color(0x1f3d4a) },  // deep cerulean river stone
  { y: -26.5, col: new THREE.Color(0x1c313d) },  // deep crystal bedrock
];

function sampleStrataColor(y, outColor, darken = 1.0) {
  let a = STRATA_COLS[0];
  let b = STRATA_COLS[STRATA_COLS.length - 1];
  for (let i = 0; i < STRATA_COLS.length - 1; i++) {
    if (y <= STRATA_COLS[i].y && y >= STRATA_COLS[i + 1].y) {
      a = STRATA_COLS[i];
      b = STRATA_COLS[i + 1];
      break;
    }
  }
  const span = Math.max(0.001, a.y - b.y);
  const t = THREE.MathUtils.clamp((a.y - y) / span, 0, 1);
  outColor.copy(a.col).lerp(b.col, t);
  if (darken !== 1.0) outColor.multiplyScalar(darken);
  return outColor;
}

// Marching Squares lookup table for contour edges along cell edges (0:top, 1:right, 2:bottom, 3:left)
const MS_SEGMENTS = [
  [],              // 0
  [[3, 2]],        // 1
  [[2, 1]],        // 2
  [[3, 1]],        // 3
  [[1, 0]],        // 4
  [[3, 0], [1, 2]],// 5
  [[2, 0]],        // 6
  [[3, 0]],        // 7
  [[0, 3]],        // 8
  [[0, 2]],        // 9
  [[0, 1], [2, 3]],// 10
  [[0, 1]],        // 11
  [[1, 3]],        // 12
  [[1, 2]],        // 13
  [[2, 3]],        // 14
  [],              // 15
];

function createFacility3D(type, mats) {
  let m;
  switch (type) {
    case 'sap_tap':
      m = createRootCollector(mats);
      m.scale.setScalar(0.84);
      break;
    case 'mushroom_bed':
      m = createMushroomBed(mats);
      m.scale.setScalar(0.85);
      break;
    case 'moss_hollow':
      m = createMossHollow(mats);
      m.scale.setScalar(0.78);
      break;
    case 'crystal_rig':
      m = createCrystalVeinMine(mats);
      m.scale.setScalar(0.82);
      break;
    case 'waterwheel_pump':
      m = createWaterwheelPump(mats);
      m.scale.setScalar(0.84);
      break;
    default:
      m = createMushroomBed(mats);
      m.scale.setScalar(0.82);
  }
  return m;
}

/**
 * Dreamy Organic 3D World + Real-Time SDF Freeform Cave Sculpting Engine!
 * - Zero square boxes or rigid grid walls: every tunnel, arch, dome, and burrow you carve has
 *   smooth beveled organic clay edges and curved 3D extruded depth walls!
 * - 100% full-screen edge-to-edge sunlit Ghibli meadow + volumetric Tyndall god rays on top,
 *   and seamless painterly stratified earth stretching edge-to-edge below!
 */
export function createOrganicEarthWorld(mats) {
  const root = new THREE.Group();
  const interactiveObjects = [];

  function registerInteractive(obj, meta) {
    obj.traverse((c) => {
      if (c.isMesh) c.userData.interactive = meta;
    });
    if (!interactiveObjects.includes(obj)) interactiveObjects.push(obj);
  }

  const dx = (FIELD_MAX_X - FIELD_MIN_X) / (FIELD_NX - 1);
  const dy = (FIELD_MAX_Y - FIELD_MIN_Y) / (FIELD_NY - 1);

  // Scalar SDF earth field: > 0 = SOLID EARTH, <= 0 = CARVED OPEN CAVE SPACE
  const field = new Float32Array(FIELD_NX * FIELD_NY);
  const baseNoise = new Float32Array(FIELD_NX * FIELD_NY);

  function idx(ix, iy) {
    return iy * FIELD_NX + ix;
  }
  function gridToX(ix) {
    return FIELD_MIN_X + ix * dx;
  }
  function gridToY(iy) {
    return FIELD_MAX_Y - iy * dy;
  }

  function resetField() {
    for (let iy = 0; iy < FIELD_NY; iy++) {
      const y = gridToY(iy);
      for (let ix = 0; ix < FIELD_NX; ix++) {
        const x = gridToX(ix);
        // Gentle hand-sculpted organic rock noise so carved tunnels never look sterile or robotic
        const n =
          Math.sin(x * 0.55 + y * 0.42) * 0.14 +
          Math.cos(x * 1.15 - y * 0.92) * 0.08 +
          Math.sin(x * 0.28 - y * 0.7) * 0.09;
        baseNoise[idx(ix, iy)] = n;
        field[idx(ix, iy)] = 1.0 + n;
      }
    }
    // Pre-carve ONLY ONE cozy, organic rounded Hobbit starter burrow beneath the 0F entrance!
    carveEllipseRaw(0, -2.5, 3.6, 2.35, 1.45);
    carveEllipseRaw(0, -0.35, 1.85, 1.4, 1.45);
  }

  function carveEllipseRaw(cx, cy, rx, ry, strength = 1.35) {
    let carvedDelta = 0;
    const minIx = Math.max(1, Math.floor((cx - rx - 1.5 - FIELD_MIN_X) / dx));
    const maxIx = Math.min(FIELD_NX - 2, Math.ceil((cx + rx + 1.5 - FIELD_MIN_X) / dx));
    const minIy = Math.max(1, Math.floor((FIELD_MAX_Y - (cy + ry + 1.5)) / dy));
    const maxIy = Math.min(FIELD_NY - 2, Math.ceil((FIELD_MAX_Y - (cy - ry - 1.5)) / dy));

    for (let iy = minIy; iy <= maxIy; iy++) {
      const y = gridToY(iy);
      for (let ix = minIx; ix <= maxIx; ix++) {
        const x = gridToX(ix);
        // Keep a thin organic grass roof along y=0 everywhere except the starter burrow entrance x ∈ [-1.7, 1.7]
        if (iy <= 1 && Math.abs(x) > 1.7) continue;
        const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
        if (d < 1.18) {
          const k = idx(ix, iy);
          const before = field[k];
          const falloff = Math.max(0, 1 - d);
          const nextVal = Math.min(before, (d - 0.86) * strength + baseNoise[k] * 0.55);
          if (nextVal < before) {
            field[k] = nextVal;
            if (before > 0 && nextVal <= 0) carvedDelta += 1;
            else if (falloff > 0.2 && before > -0.1) carvedDelta += 0.15;
          }
        }
      }
    }
    return carvedDelta;
  }

  function sampleField(x, y) {
    const fx = (x - FIELD_MIN_X) / dx;
    const fy = (FIELD_MAX_Y - y) / dy;
    const ix = Math.max(0, Math.min(FIELD_NX - 2, Math.floor(fx)));
    const iy = Math.max(0, Math.min(FIELD_NY - 2, Math.floor(fy)));
    const tx = THREE.MathUtils.clamp(fx - ix, 0, 1);
    const ty = THREE.MathUtils.clamp(fy - iy, 0, 1);
    const v00 = field[idx(ix, iy)];
    const v10 = field[idx(ix + 1, iy)];
    const v01 = field[idx(ix, iy + 1)];
    const v11 = field[idx(ix + 1, iy + 1)];
    return (v00 * (1 - tx) + v10 * tx) * (1 - ty) + (v01 * (1 - tx) + v11 * tx) * ty;
  }

  function isPointOpen(x, y) {
    if (x < FIELD_MIN_X + 0.8 || x > FIELD_MAX_X - 0.8 || y > -0.4 || y < FIELD_MIN_Y + 0.8) return false;
    return sampleField(x, y) <= 0.02;
  }

  function isNearCarvedSpace(x, y, maxDist = 3.2) {
    if (x < FIELD_MIN_X + 1.0 || x > FIELD_MAX_X - 1.0 || y > -0.8 || y < FIELD_MIN_Y + 1.2) return false;
    if (sampleField(x, y) <= 0.08) return true;
    const steps = 12;
    for (let r = 0.9; r <= maxDist; r += 0.95) {
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        if (sampleField(x + Math.cos(a) * r, y + Math.sin(a) * r) <= 0.02) return true;
      }
    }
    return false;
  }

  /**
   * Trace straight downward from an open cave point (x, y) to snap a placed building or resident
   * cleanly onto the exact sculpted organic cave floor!
   */
  function findCaveFloorY(x, y) {
    if (!isPointOpen(x, y)) return null;
    let curY = y;
    while (curY > FIELD_MIN_Y + 0.5) {
      if (sampleField(x, curY - 0.22) > 0.02) {
        return curY;
      }
      curY -= 0.22;
    }
    return curY;
  }

  function getCarvedPercent() {
    let open = 0;
    const total = (FIELD_NX - 2) * (FIELD_NY - 3);
    for (let iy = 2; iy < FIELD_NY - 1; iy++) {
      for (let ix = 1; ix < FIELD_NX - 1; ix++) {
        if (field[idx(ix, iy)] <= 0) open += 1;
      }
    }
    return Math.max(1, Math.min(100, Math.round((open / total) * 100)));
  }

  function serializeField() {
    // Compact base64 Int8 quantization so player's hand-sculpted cave shape persists across reloads!
    const bytes = new Uint8Array(field.length);
    for (let i = 0; i < field.length; i++) {
      bytes[i] = Math.max(0, Math.min(255, Math.round((field[i] + 1.5) * 80)));
    }
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function loadSerializedField(b64) {
    if (!b64) return false;
    try {
      const bin = atob(b64);
      if (bin.length !== field.length) return false;
      for (let i = 0; i < field.length; i++) {
        field[i] = bin.charCodeAt(i) / 80 - 1.5;
      }
      return true;
    } catch {
      return false;
    }
  }

  resetField();

  // =========================================================================
  // 1. FULL-SCREEN DREAMY 0F SUNLIT MEADOW, ROLLING HILLS & TYNDALL GOD RAYS
  // =========================================================================
  const surfaceGroup = new THREE.Group();

  // Vast painterly Ghibli meadow extending x ∈ [-85, +85], z ∈ [-56, +0.35]
  const meadowW = 172;
  const meadowD = 58;
  const meadowGeo = new THREE.PlaneGeometry(meadowW, meadowD, 56, 24);
  meadowGeo.rotateX(-Math.PI / 2);
  const mPosAttr = meadowGeo.attributes.position;
  for (let i = 0; i < mPosAttr.count; i++) {
    const x = mPosAttr.getX(i);
    const z = mPosAttr.getZ(i) - meadowD * 0.5 + 0.35;
    mPosAttr.setZ(i, z);
    let h = 0;
    if (z < -6.2) {
      const t = Math.min(1, (-6.2 - z) / 28);
      const smooth = t * t * (3 - 2 * t);
      h = smooth * (5.2 + Math.sin(x * 0.085) * 2.6 + Math.cos(x * 0.16 + z * 0.09) * 1.8);
    }
    mPosAttr.setY(i, h);
  }
  meadowGeo.computeVertexNormals();
  const meadowMesh = new THREE.Mesh(meadowGeo, mats.dioramaGrass);
  meadowMesh.receiveShadow = true;
  surfaceGroup.add(meadowMesh);

  // Soft undulating organic grass turf overhang along the front cutaway line (left & right of rounded burrow!)
  const turfRand = seeded(19);
  for (let x = -46; x <= 46; x += 2.6) {
    if (Math.abs(x) < 2.2) continue;
    const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55, 1), mats.dioramaGrass);
    tuft.scale.set(1.25, 0.32 + turfRand() * 0.14, 0.72);
    tuft.position.set(x, -0.08, 0.22);
    surfaceGroup.add(setShadows(tuft, false, true));
  }

  // Lush rolling pine & broadleaf woodland spanning edge-to-edge
  const randT = seeded(108);
  for (let i = 0; i < 40; i++) {
    const tx = -44 + (i / 39) * 88 + (randT() - 0.5) * 2.0;
    const tz = -4.2 - randT() * 16.5;
    if (Math.abs(tx) < 14.5 && tz > -6.8) continue;
    const tr = new THREE.Group();
    const sc = 0.88 + randT() * 0.78;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.65, 6), mats.bark);
    trunk.position.y = 0.82;
    tr.add(trunk);
    if (i % 2 === 0) {
      for (let k = 0; k < 3; k++) {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(1.24 - k * 0.26, 1.48, 7),
          k === 2 ? mats.foliageLight : mats.foliageDeep
        );
        cone.position.y = 1.72 + k * 0.92;
        tr.add(cone);
      }
    } else {
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25, 1), mats.foliageMid);
      crown.scale.set(1.12, 0.88, 1.05);
      crown.position.y = 2.28;
      tr.add(crown);
    }
    const hillLift = tz < -6.2 ? Math.min(1, (-6.2 - tz) / 28) * 2.8 : 0;
    tr.position.set(tx, hillLift, tz);
    tr.scale.setScalar(sc);
    surfaceGroup.add(setShadows(tr, true, true));
  }

  // Fluffy Makoto Shinkai / Ghibli Clouds drifting high across the sunny sky
  const clouds = [];
  for (const [cx, cy, cz, sc] of [[-20, 9.2, -16, 1.6], [14, 10.0, -18, 1.8], [-3, 12.0, -24, 2.2], [36, 8.6, -20, 1.5]]) {
    const cl = new THREE.Group();
    for (const [ox, oy, r] of [[-1.1, 0, 1.05], [0, 0.35, 1.45], [1.15, -0.05, 0.98]]) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mats.cloudSoft);
      puff.scale.set(1.25, 0.68, 0.9);
      puff.position.set(ox, oy, 0);
      cl.add(puff);
    }
    cl.position.set(cx, cy, cz);
    cl.scale.setScalar(sc);
    surfaceGroup.add(cl);
    clouds.push({ node: cl, baseX: cx, ph: cx * 0.2 });
  }

  // Rounded Hobbit-Style Wooden & Stone Burrow Arch at 0F entrance (x = 0)
  const archGroup = new THREE.Group();
  const archPts = [];
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI;
    archPts.push(new THREE.Vector3(Math.cos(a) * 2.05, Math.sin(a) * 2.15, -0.15));
  }
  const archBeam = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 16, 0.22, 7, false),
    mats.woodDark
  );
  archGroup.add(archBeam);
  for (const sx of [-2.1, 2.1]) {
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), mats.pebbleLight);
    stone.scale.set(1.15, 0.72, 0.9);
    stone.position.set(sx, 0.16, -0.1);
    archGroup.add(stone);
  }
  const archLantern = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 7), mats.lanternGlow);
  archLantern.position.set(0, 1.85, 0.05);
  archGroup.add(archLantern);
  surfaceGroup.add(setShadows(archGroup, true, true));

  // Giant Mother Tree on 0F (its roots curl down into the shallow earth wonder!)
  const motherTree = createSunMotherTree(mats);
  motherTree.position.set(-8.4, 0, -2.5);
  surfaceGroup.add(motherTree);
  registerInteractive(motherTree, { kind: 'sun_tree' });

  // Surface Curio Stall (Orders) & Crackling Campfire
  const curioShop = createCurioShop(mats);
  curioShop.position.set(8.6, 0, -2.6);
  curioShop.rotation.y = -0.24;
  surfaceGroup.add(curioShop);
  registerInteractive(curioShop, { kind: 'order_shop' });

  const campfire = createCampfire(mats);
  campfire.group.position.set(CAMPFIRE_POS.x, 0, CAMPFIRE_POS.z);
  surfaceGroup.add(campfire.group);

  // DREAMY VOLUMETRIC SLANTED TYNDALL GOD RAYS (Signature Phase-1 Makoto Shinkai Beauty!)
  const beamGeo = new THREE.CylinderGeometry(1.3, 4.4, 20, 18, 1, true);
  const beams = [];
  const beamConfigs = [
    { pos: [-6.5, 7.6, -2.2], rot: [0.06, 0, -0.36], col: 0xfff0c4, op: 0.19, ph: 0.3 },
    { pos: [2.2, 6.2, -1.6], rot: [0.08, 0, -0.32], col: 0xfff2cc, op: 0.17, ph: 1.9 },
    { pos: [11.5, 7.8, -3.0], rot: [0.05, 0, -0.34], col: 0xfff0c4, op: 0.15, ph: 3.4 },
    // Subtle dreamy cerulean god ray deep in the river grotto!
    { pos: [0.2, -17.5, -2.6], rot: [0.06, 0, -0.24], col: 0x8ef0ff, op: 0.13, ph: 2.5 },
  ];
  for (const cfg of beamConfigs) {
    const bMat = new THREE.ShaderMaterial({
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
          float vFade = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.52, vUv.y);
          float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.75);
          float breathe = 0.85 + 0.15 * sin(uTime * 0.72 + uPhase);
          gl_FragColor = vec4(uColor, vFade * edge * breathe * uOpacity);
        }
      `,
    });
    const bm = new THREE.Mesh(beamGeo, bMat);
    bm.position.set(...cfg.pos);
    bm.rotation.set(...cfg.rot);
    bm.renderOrder = 6;
    root.add(bm);
    beams.push(bMat);
  }
  root.add(surfaceGroup);

  // =========================================================================
  // 2. PAINTERLY RECESSED BACK CAVERN WALL + FULL-SCREEN EARTH SKIRT WINGS
  // =========================================================================
  // Recessed undulating 3D cavern backdrop at z = -CAVE_DEPTH (visible wherever you carve!)
  const backW = 72;
  const backH = 34;
  const backGeo = new THREE.PlaneGeometry(backW, backH, 48, 28);
  const bPos = backGeo.attributes.position;
  const bCols = new Float32Array(bPos.count * 3);
  const tmpC = new THREE.Color();
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i);
    const y = bPos.getY(i) - backH * 0.5 + 0.4;
    bPos.setY(i, y);
    const zUndul = -CAVE_DEPTH + Math.sin(x * 0.35 + y * 0.3) * 0.45 + Math.cos(x * 0.75 - y * 0.65) * 0.22;
    bPos.setZ(i, zUndul);
    sampleStrataColor(y, tmpC, 0.58);
    bCols[i * 3] = tmpC.r;
    bCols[i * 3 + 1] = tmpC.g;
    bCols[i * 3 + 2] = tmpC.b;
  }
  backGeo.setAttribute('color', new THREE.BufferAttribute(bCols, 3));
  backGeo.computeVertexNormals();
  const backMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.93,
    metalness: 0.0,
    flatShading: true,
  });
  const backWallMesh = new THREE.Mesh(backGeo, backMat);
  backWallMesh.receiveShadow = true;
  root.add(backWallMesh);

  // Seamless Full-Screen Left, Right & Bottom Stratified Earth Skirts (guarantees 0% black void!)
  function createStratifiedWing(w, h, cx, cy, zFront) {
    const g = new THREE.PlaneGeometry(w, h, 8, 22);
    const p = g.attributes.position;
    const cols = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const wy = p.getY(i) + cy;
      sampleStrataColor(wy, tmpC, 1.0);
      cols[i * 3] = tmpC.r;
      cols[i * 3 + 1] = tmpC.g;
      cols[i * 3 + 2] = tmpC.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const m = new THREE.Mesh(
      g,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0.0, flatShading: true })
    );
    m.position.set(cx, cy, zFront);
    return m;
  }
  const wingZ = 0.62;
  root.add(
    createStratifiedWing(64, 34, FIELD_MIN_X - 31.8, -16.5, wingZ),
    createStratifiedWing(64, 34, FIELD_MAX_X + 31.8, -16.5, wingZ),
    createStratifiedWing(186, 40, 0, FIELD_MIN_Y - 19.6, wingZ)
  );

  // =========================================================================
  // 3. REAL-TIME ORGANIC SCULPTED EARTH MESHES (FRONT CLAY + EXTRUDED 3D CAVE RIM!)
  // =========================================================================
  const frontMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.0,
    flatShading: true,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.91,
    metalness: 0.0,
    flatShading: true,
    side: THREE.DoubleSide,
  });

  const frontMesh = new THREE.Mesh(new THREE.BufferGeometry(), frontMat);
  frontMesh.receiveShadow = true;
  root.add(frontMesh);

  const rimMesh = new THREE.Mesh(new THREE.BufferGeometry(), rimMat);
  rimMesh.castShadow = true;
  rimMesh.receiveShadow = true;
  root.add(rimMesh);

  // Invisible full-field interaction plane at z = 0.25 for razor-accurate cursor carving / building / lamp placement!
  const sculptPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(FIELD_MAX_X - FIELD_MIN_X, FIELD_MAX_Y - FIELD_MIN_Y),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  sculptPlane.position.set(0, (FIELD_MAX_Y + FIELD_MIN_Y) * 0.5, 0.25);
  sculptPlane.userData.interactive = { kind: 'earth_canvas' };
  root.add(sculptPlane);
  interactiveObjects.push(sculptPlane);

  // Soft Glowing Cursor Brush Ring showing exact freeform carve / lamp / build spot!
  const brushRingMat = new THREE.MeshBasicMaterial({
    color: 0xffe49c,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const brushRing = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.0, 28), brushRingMat);
  brushRing.position.z = 0.85;
  brushRing.visible = false;
  root.add(brushRing);

  // Dynamic organic vegetation (dangling vines & moss tufts automatically hugging YOUR sculpted cave contours!)
  const floraGroup = new THREE.Group();
  root.add(floraGroup);

  function rebuildSculptedMeshes() {
    const fPos = [];
    const fCol = [];
    const rPos = [];
    const rCol = [];
    const cTmp = new THREE.Color();

    function pushFrontVert(x, y, val) {
      // Smooth rounded clay bevel! Near val=0 curves gently back to z=0.22; solid interior rises to z=0.66
      const bevel = THREE.MathUtils.clamp(val / 0.85, 0, 1);
      const smoothB = bevel * bevel * (3 - 2 * bevel);
      const z = 0.18 + smoothB * 0.46;
      fPos.push(x, y, z);

      // Soft warm AO shading right at the rounded rim edge for lush hand-sculpted tactile depth
      const ao = 0.78 + smoothB * 0.22;
      sampleStrataColor(y, cTmp, ao);
      // Slight subtle texture mottling
      const mot = 0.96 + 0.08 * Math.sin(x * 1.4 + y * 1.1);
      fCol.push(
        Math.min(1, cTmp.r * mot),
        Math.min(1, cTmp.g * mot),
        Math.min(1, cTmp.b * mot)
      );
    }

    function edgePoint(edgeId, x0, y0, vTL, vTR, vBR, vBL) {
      const interp = (a, b) => {
        const denom = b - a;
        if (Math.abs(denom) < 1e-5) return 0.5;
        return THREE.MathUtils.clamp((0 - a) / denom, 0.05, 0.95);
      };
      if (edgeId === 0) return [x0 + interp(vTL, vTR) * dx, y0];
      if (edgeId === 1) return [x0 + dx, y0 - interp(vTR, vBR) * dy];
      if (edgeId === 2) return [x0 + interp(vBL, vBR) * dx, y0 - dy];
      return [x0, y0 - interp(vTL, vBL) * dy];
    }

    const vineSpots = [];
    const mossSpots = [];

    for (let iy = 0; iy < FIELD_NY - 1; iy++) {
      const y0 = gridToY(iy);
      const y1 = gridToY(iy + 1);
      for (let ix = 0; ix < FIELD_NX - 1; ix++) {
        const x0 = gridToX(ix);
        const x1 = gridToX(ix + 1);

        const vTL = field[idx(ix, iy)];
        const vTR = field[idx(ix + 1, iy)];
        const vBR = field[idx(ix + 1, iy + 1)];
        const vBL = field[idx(ix, iy + 1)];

        const mask =
          (vTL > 0 ? 8 : 0) |
          (vTR > 0 ? 4 : 0) |
          (vBR > 0 ? 2 : 0) |
          (vBL > 0 ? 1 : 0);

        if (mask === 0) continue;

        if (mask === 15) {
          // Full solid quad -> 2 triangles
          pushFrontVert(x0, y0, vTL);
          pushFrontVert(x0, y1, vBL);
          pushFrontVert(x1, y0, vTR);

          pushFrontVert(x1, y0, vTR);
          pushFrontVert(x0, y1, vBL);
          pushFrontVert(x1, y1, vBR);
          continue;
        }

        // Partial Marching-Squares cell: triangulate solid polygon cleanly via fan from corners + edge crossings
        const poly = [];
        if (vTL > 0) poly.push([x0, y0, vTL]);
        if ((vTL > 0) !== (vTR > 0)) {
          const ep = edgePoint(0, x0, y0, vTL, vTR, vBR, vBL);
          poly.push([ep[0], ep[1], 0]);
        }
        if (vTR > 0) poly.push([x1, y0, vTR]);
        if ((vTR > 0) !== (vBR > 0)) {
          const ep = edgePoint(1, x0, y0, vTL, vTR, vBR, vBL);
          poly.push([ep[0], ep[1], 0]);
        }
        if (vBR > 0) poly.push([x1, y1, vBR]);
        if ((vBR > 0) !== (vBL > 0)) {
          const ep = edgePoint(2, x0, y0, vTL, vTR, vBR, vBL);
          poly.push([ep[0], ep[1], 0]);
        }
        if (vBL > 0) poly.push([x0, y1, vBL]);
        if ((vBL > 0) !== (vTL > 0)) {
          const ep = edgePoint(3, x0, y0, vTL, vTR, vBR, vBL);
          poly.push([ep[0], ep[1], 0]);
        }

        for (let k = 1; k < poly.length - 1; k++) {
          pushFrontVert(poly[0][0], poly[0][1], poly[0][2]);
          pushFrontVert(poly[k + 1][0], poly[k + 1][1], poly[k + 1][2]);
          pushFrontVert(poly[k][0], poly[k][1], poly[k][2]);
        }

        // Extrude the smooth Marching-Squares contour edges backward into true 3D curved cave walls!
        const segs = MS_SEGMENTS[mask];
        for (const [eA, eB] of segs) {
          const pA = edgePoint(eA, x0, y0, vTL, vTR, vBR, vBL);
          const pB = edgePoint(eB, x0, y0, vTL, vTR, vBR, vBL);

          const midY = (pA[1] + pB[1]) * 0.5;
          const isFloor = pB[0] < pA[0]; // bottom-facing carved contour = cave floor!
          const isCeiling = pB[0] > pA[0];

          // Color cave floors lush moss green (shallow) or wet slate-teal (deep)!
          if (isFloor && midY > -13) {
            cTmp.setHex(0x52825d);
          } else if (isFloor && midY <= -13) {
            cTmp.setHex(0x285a66);
          } else {
            sampleStrataColor(midY, cTmp, 0.86);
          }

          const zFront = 0.2;
          const zBack = -CAVE_DEPTH + 0.1;

          // Quad extruded from front cutaway back into cave depth
          rPos.push(
            pA[0], pA[1], zFront,
            pB[0], pB[1], zFront,
            pB[0], pB[1], zBack,

            pA[0], pA[1], zFront,
            pB[0], pB[1], zBack,
            pA[0], pA[1], zBack
          );
          const dBack = 0.65;
          rCol.push(
            cTmp.r, cTmp.g, cTmp.b,
            cTmp.r, cTmp.g, cTmp.b,
            cTmp.r * dBack, cTmp.g * dBack, cTmp.b * dBack,

            cTmp.r, cTmp.g, cTmp.b,
            cTmp.r * dBack, cTmp.g * dBack, cTmp.b * dBack,
            cTmp.r * dBack, cTmp.g * dBack, cTmp.b * dBack
          );

          // Sample organic spots for ceiling vines / stalactites & floor moss tufts!
          if (isCeiling && (ix + iy) % 6 === 0 && midY < -1.2) {
            vineSpots.push({ x: (pA[0] + pB[0]) * 0.5, y: midY });
          } else if (isFloor && (ix + iy) % 5 === 0 && midY < -1.5) {
            mossSpots.push({ x: (pA[0] + pB[0]) * 0.5, y: midY });
          }
        }
      }
    }

    const newFrontGeo = new THREE.BufferGeometry();
    newFrontGeo.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
    newFrontGeo.setAttribute('color', new THREE.Float32BufferAttribute(fCol, 3));
    newFrontGeo.computeVertexNormals();
    frontMesh.geometry.dispose();
    frontMesh.geometry = newFrontGeo;

    const newRimGeo = new THREE.BufferGeometry();
    newRimGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
    newRimGeo.setAttribute('color', new THREE.Float32BufferAttribute(rCol, 3));
    newRimGeo.computeVertexNormals();
    rimMesh.geometry.dispose();
    rimMesh.geometry = newRimGeo;

    // Refresh organic ceiling vines & floor moss tufts along newly carved arches!
    while (floraGroup.children.length > 0) floraGroup.remove(floraGroup.children[0]);
    const vineGeo = new THREE.ConeGeometry(0.12, 0.95, 5);
    vineGeo.rotateX(Math.PI);
    const tuftGeo = new THREE.ConeGeometry(0.16, 0.34, 5);

    for (let i = 0; i < Math.min(vineSpots.length, 38); i++) {
      const s = vineSpots[i];
      const m = new THREE.Mesh(vineGeo, s.y < -14 ? mats.crystalIce : mats.vineLeaf);
      m.position.set(s.x, s.y - 0.38, -1.0 - (i % 3) * 0.9);
      m.scale.setScalar(0.75 + (i % 4) * 0.2);
      floraGroup.add(m);
    }
    for (let i = 0; i < Math.min(mossSpots.length, 44); i++) {
      const s = mossSpots[i];
      const m = new THREE.Mesh(tuftGeo, s.y < -14 ? mats.crystalIce : mats.cavernMossBright);
      m.position.set(s.x, s.y + 0.14, -1.2 - (i % 3) * 0.9);
      m.scale.setScalar(0.7 + (i % 3) * 0.25);
      floraGroup.add(m);
    }
  }

  rebuildSculptedMeshes();

  // =========================================================================
  // 4. BURIED DREAMY SUBTERRANEAN WONDERS (GLOWING CLUES -> FULL 3D SPLENDOR!)
  // =========================================================================
  const wondersGroup = new THREE.Group();
  const wonderNodes = new Map();
  const glowTex = createSoftGlowTexture();

  for (const w of BURIED_WONDERS) {
    const wg = new THREE.Group();
    wg.position.set(w.x, w.y, -2.2);

    // Subtle dreamy glowing halo peeking softly through the cutaway earth before discovery!
    const clueSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: w.clueColor,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    clueSprite.scale.set(3.4, 3.4, 1);
    clueSprite.position.set(0, 0, 3.45); // cleanly in front of beveled clay (world z = +1.25) with zero clipping!
    wg.add(clueSprite);

    // Rich 3D Wonder Diorama revealed once the player carves into it!
    const revealGroup = new THREE.Group();
    if (w.kind === 'root_spring') {
      const rc = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.4, 5.2, 0.2),
        new THREE.Vector3(-0.8, 2.2, 0.6),
        new THREE.Vector3(0.4, -0.4, 0.3),
        new THREE.Vector3(1.2, -1.8, -0.2),
      ]);
      revealGroup.add(new THREE.Mesh(new THREE.TubeGeometry(rc, 16, 0.42, 7, false), mats.rootWood));
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), mats.amberGlass);
      drop.position.set(0.3, -0.5, 0.7);
      revealGroup.add(drop);
    } else if (w.kind === 'moss_pond') {
      const pond = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.14, 18), mats.cavernPool);
      pond.position.y = -1.35;
      revealGroup.add(pond);
      for (const [lx, lz] of [[-0.7, 0.3], [0.65, -0.35]]) {
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 8), mats.lilyPad);
        pad.position.set(lx, -1.24, lz);
        revealGroup.add(pad);
      }
    } else if (w.kind === 'chest') {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.9, 0.85), mats.woodDark);
      box.position.y = -0.8;
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.2, 0.9), mats.brass);
      band.position.y = -0.75;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), mats.lanternGlow);
      gem.position.set(0, -0.25, 0.2);
      revealGroup.add(box, band, gem);
    } else if (w.kind === 'spore_grove') {
      const bed = createMushroomBed(mats);
      bed.position.y = -1.35;
      revealGroup.add(bed);
    } else if (w.kind === 'river_spring') {
      // Shimmering cerulean underground river recessed cleanly inside the carved rock arches!
      const river = new THREE.Mesh(new THREE.BoxGeometry(30, 0.32, CAVE_DEPTH - 1.3), mats.riverWater);
      river.position.set(0, -1.65, -0.65);
      revealGroup.add(river);
      const cl = createCrystalCluster(mats, 1.15, 77);
      cl.position.set(-2.4, -1.4, -1.0);
      revealGroup.add(cl);
    } else if (w.kind === 'crystal_geode') {
      const cl = createCrystalCluster(mats, 1.45, Math.abs(Math.round(w.x * 7)));
      cl.position.y = -1.35;
      revealGroup.add(cl);
    }
    wg.add(revealGroup);
    wondersGroup.add(wg);
    wonderNodes.set(w.id, { cfg: w, group: wg, clueSprite, revealGroup, discovered: false });
  }
  root.add(wondersGroup);

  // =========================================================================
  // 5. DYNAMIC PLAYER-PLACED SWAYING LANTERNS & FACILITIES + 6-LIGHT POOL
  // =========================================================================
  const lanternsGroup = new THREE.Group();
  const lanternMeshes = new Map();
  root.add(lanternsGroup);

  const facilitiesGroup = new THREE.Group();
  const facilityMeshes = new Map();
  root.add(facilitiesGroup);

  function syncLanterns(lanternList) {
    const keepIds = new Set(lanternList.map((l) => l.id));
    for (const [id, rec] of lanternMeshes.entries()) {
      if (!keepIds.has(id)) {
        lanternsGroup.remove(rec.group);
        lanternMeshes.delete(id);
      }
    }

    for (const l of lanternList) {
      let rec = lanternMeshes.get(l.id);
      if (!rec) {
        const g = new THREE.Group();
        g.position.set(l.x, l.y, -1.35);
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.65, 5), mats.ironDark);
        cord.position.y = 0.38;
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.2, 6), mats.ironDark);
        cap.position.y = 0.14;
        const bulbMat = mats.lampUnlit.clone();
        const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.25, 1), bulbMat);
        bulb.scale.set(0.95, 1.28, 0.95);
        bulb.position.y = -0.1;

        const halo = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: glowTex,
            color: l.style === 'cyan' ? 0x8ef2ff : 0xffd27a,
            transparent: true,
            opacity: 0.0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        halo.scale.set(3.2, 3.2, 1);
        halo.position.y = -0.1;

        const cueMat = new THREE.MeshBasicMaterial({
          color: l.style === 'cyan' ? 0x8ef2ff : 0xffd27a,
          transparent: true,
          opacity: 0.75,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const cueRing = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.54, 20), cueMat);
        cueRing.position.y = -0.1;

        const hit = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
        g.add(cord, cap, bulb, halo, cueRing, hit);
        registerInteractive(g, { kind: 'lantern', lanternId: l.id });
        lanternsGroup.add(g);

        rec = { id: l.id, group: g, bulbMat, halo, cueRing, cueMat, style: l.style, litAmt: l.on ? 1 : 0 };
        lanternMeshes.set(l.id, rec);
      }
      rec.isOn = Boolean(l.on);
    }
  }

  function syncFacilities(facList) {
    const keepIds = new Set(facList.map((f) => f.id));
    for (const [id, rec] of facilityMeshes.entries()) {
      if (!keepIds.has(id)) {
        facilitiesGroup.remove(rec.group);
        facilityMeshes.delete(id);
      }
    }
    for (const f of facList) {
      if (!facilityMeshes.has(f.id)) {
        const mesh = createFacility3D(f.type, mats);
        mesh.position.set(f.x, f.y, -2.15);
        registerInteractive(mesh, { kind: 'facility', facId: f.id });
        facilitiesGroup.add(mesh);
        facilityMeshes.set(f.id, { id: f.id, group: mesh, popTimer: 0.4 });
      }
    }
  }

  // Pooled 6 Dynamic PointLights (always visible = true, ZERO WebGL shader recompiles!)
  const lightPool = [];
  for (let i = 0; i < 6; i++) {
    const pl = new THREE.PointLight(0xffc268, 0, 22, 1.2);
    pl.position.set(0, -4, -1.2);
    root.add(pl);
    lightPool.push({
      light: pl,
      targetInt: 0,
      targetPos: new THREE.Vector3(0, -4, -1.2),
      targetCol: new THREE.Color(0xffc268),
    });
  }

  // Pooled 3D Soft Clay / Rock Crumbs flying when player carves!
  const debrisPool = [];
  const debrisGeo = new THREE.DodecahedronGeometry(0.22, 0);
  for (let i = 0; i < 48; i++) {
    const m = new THREE.Mesh(
      debrisGeo,
      new THREE.MeshStandardMaterial({ color: 0x7c5a41, roughness: 0.92, flatShading: true })
    );
    m.visible = false;
    root.add(m);
    debrisPool.push({ mesh: m, vel: new THREE.Vector3(), life: 0, maxLife: 0.65 });
  }
  let debrisCur = 0;

  function spawnCarveCrumbs(wx, wy, count = 8) {
    sampleStrataColor(wy, tmpC, 1.0);
    for (let i = 0; i < count; i++) {
      const d = debrisPool[debrisCur % debrisPool.length];
      debrisCur += 1;
      d.mesh.material.color.copy(tmpC);
      d.mesh.position.set(wx + (Math.random() - 0.5) * 1.8, wy + (Math.random() - 0.5) * 1.4, 0.65);
      d.vel.set((Math.random() - 0.5) * 6.5, 2.0 + Math.random() * 4.5, 2.0 + Math.random() * 3.0);
      d.life = 0.5 + Math.random() * 0.32;
      d.maxLife = d.life;
      d.mesh.visible = true;
    }
  }

  // Floating Dreamy Golden Dust & Bioluminescent Spores
  const moteCount = 95;
  const mPos = new Float32Array(moteCount * 3);
  const mCol = new Float32Array(moteCount * 3);
  const cSunMote = new THREE.Color(0xfff0be);
  const cSporeMote = new THREE.Color(0x9cf2d2);
  const cIceMote = new THREE.Color(0x98f2ff);
  for (let i = 0; i < moteCount; i++) {
    mPos[i * 3] = (Math.random() - 0.5) * 52;
    mPos[i * 3 + 1] = 8 - Math.random() * 34;
    mPos[i * 3 + 2] = -0.4 - Math.random() * 3.2;
    const c = mPos[i * 3 + 1] > 0 ? cSunMote : mPos[i * 3 + 1] > -14 ? cSporeMote : cIceMote;
    mCol[i * 3] = c.r;
    mCol[i * 3 + 1] = c.g;
    mCol[i * 3 + 2] = c.b;
  }
  const mGeo = new THREE.BufferGeometry();
  mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
  mGeo.setAttribute('color', new THREE.BufferAttribute(mCol, 3));
  const motes = new THREE.Points(
    mGeo,
    new THREE.PointsMaterial({
      map: glowTex,
      size: 0.42,
      vertexColors: true,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  root.add(motes);

  function setBrushPreview(visible, x = 0, y = 0, radius = 2.0, colorHex = 0xffe49c) {
    brushRing.visible = visible;
    if (visible) {
      brushRing.position.set(x, y, 0.85);
      brushRing.scale.setScalar(radius);
      brushRingMat.color.setHex(colorHex);
    }
  }

  function syncDiscoveredWonders(discoveredIds) {
    const set = new Set(discoveredIds || []);
    for (const [id, node] of wonderNodes.entries()) {
      node.discovered = set.has(id);
    }
  }

  const colBulbOff = new THREE.Color(0x4f6166);
  const colEmOff = new THREE.Color(0x283a3f);
  const colAmber = new THREE.Color(0xfff2cc);
  const colEmAmber = new THREE.Color(0xffb84d);
  const colCyan = new THREE.Color(0xe6feff);
  const colEmCyan = new THREE.Color(0x64e6ff);

  function update(elapsed, dt, cameraTarget) {
    if (motherTree.userData.update) motherTree.userData.update(elapsed);
    if (campfire.update) campfire.update(elapsed);
    for (const bm of beams) bm.uniforms.uTime.value = elapsed;

    for (const cl of clouds) {
      cl.node.position.x = cl.baseX + Math.sin(elapsed * 0.14 + cl.ph) * 2.2;
    }

    // Pulse buried wonder glowing clues cleanly (fade out sprite once player discovers it!)
    for (const node of wonderNodes.values()) {
      const targetOp = node.discovered ? 0.0 : 0.48 + 0.25 * Math.sin(elapsed * 2.4 + node.cfg.x);
      node.clueSprite.material.opacity = THREE.MathUtils.lerp(node.clueSprite.material.opacity, targetOp, Math.min(1, dt * 5));
      node.clueSprite.visible = node.clueSprite.material.opacity > 0.02;
    }

    // Animate lanterns & collect lit ones for our 6-PointLight pool
    const litList = [];
    for (const rec of lanternMeshes.values()) {
      const tLit = rec.isOn ? 1 : 0;
      rec.litAmt = THREE.MathUtils.lerp(rec.litAmt, tLit, Math.min(1, dt * 6));
      const isCyan = rec.style === 'cyan';

      rec.bulbMat.color.copy(colBulbOff).lerp(isCyan ? colCyan : colAmber, rec.litAmt);
      rec.bulbMat.emissive.copy(colEmOff).lerp(isCyan ? colEmCyan : colEmAmber, rec.litAmt);
      rec.bulbMat.emissiveIntensity = THREE.MathUtils.lerp(0.32, 2.75, rec.litAmt);
      rec.halo.material.opacity = rec.litAmt * (0.48 + 0.08 * Math.sin(elapsed * 2.6 + rec.group.position.x));

      rec.cueRing.visible = !rec.isOn;
      if (!rec.isOn) {
        const p = 0.88 + 0.24 * Math.sin(elapsed * 3.2);
        rec.cueRing.scale.setScalar(p);
        rec.cueMat.opacity = 0.48 + 0.35 * Math.sin(elapsed * 3.2);
      }
      rec.group.rotation.z = Math.sin(elapsed * 1.4 + rec.group.position.x) * 0.045;

      if (rec.isOn) {
        const dSq =
          Math.pow(rec.group.position.x - cameraTarget.x, 2) +
          Math.pow(rec.group.position.y - cameraTarget.y, 2);
        litList.push({ rec, dSq });
      }
    }

    litList.sort((a, b) => a.dSq - b.dSq);
    for (let i = 0; i < lightPool.length; i++) {
      const slot = lightPool[i];
      const item = litList[i];
      if (item) {
        slot.targetPos.set(item.rec.group.position.x, item.rec.group.position.y - 0.3, -1.2);
        slot.targetInt = item.rec.style === 'cyan' ? 28 : 32;
        slot.targetCol.setHex(item.rec.style === 'cyan' ? 0x7ceeff : 0xffc268);
      } else {
        slot.targetInt = 0;
      }
      slot.light.position.lerp(slot.targetPos, Math.min(1, dt * 8));
      slot.light.intensity = THREE.MathUtils.lerp(slot.light.intensity, slot.targetInt, Math.min(1, dt * 6));
      slot.light.color.lerp(slot.targetCol, Math.min(1, dt * 6));
    }

    // Update facilities animations & pop-in
    for (const rec of facilityMeshes.values()) {
      if (rec.popTimer > 0) {
        rec.popTimer = Math.max(0, rec.popTimer - dt);
        const t = 1 - rec.popTimer / 0.4;
        const sc = t < 0.7 ? (t / 0.7) * 1.12 : 1.12 - ((t - 0.7) / 0.3) * 0.12;
        rec.group.scale.setScalar(Math.max(0.08, sc * 0.84));
      }
      if (rec.group.userData.update) rec.group.userData.update(elapsed, dt);
    }

    // Debris particles
    for (const d of debrisPool) {
      if (d.life <= 0) continue;
      d.life -= dt;
      if (d.life <= 0) {
        d.mesh.visible = false;
        continue;
      }
      d.vel.y -= 14 * dt;
      d.mesh.position.addScaledVector(d.vel, dt);
      d.mesh.rotation.x += 6 * dt;
      d.mesh.rotation.y += 5 * dt;
      d.mesh.scale.setScalar((d.life / d.maxLife) * 0.85);
    }

    // Gentle upward motes
    const pa = mGeo.attributes.position;
    for (let i = 0; i < moteCount; i++) {
      let y = pa.getY(i) + 0.22 * dt;
      if (y > 9) y = -25;
      pa.setXY(i, pa.getX(i) + Math.sin(elapsed * 0.65 + i) * 0.12 * dt, y);
    }
    pa.needsUpdate = true;
  }

  return {
    root,
    interactiveObjects,
    carveEllipseRaw,
    rebuildSculptedMeshes,
    isPointOpen,
    isNearCarvedSpace,
    findCaveFloorY,
    getCarvedPercent,
    serializeField,
    loadSerializedField,
    syncLanterns,
    syncFacilities,
    syncDiscoveredWonders,
    spawnCarveCrumbs,
    setBrushPreview,
    update,
  };
}
