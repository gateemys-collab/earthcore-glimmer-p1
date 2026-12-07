import * as THREE from 'three';
import {
  BEDROCK_DIVIDERS,
  BURIED_WONDERS,
  CAMPFIRE_POS,
  CAVE_DEPTH,
  FIELD_MAX_X,
  FIELD_MAX_Y,
  FIELD_MIN_X,
  FIELD_MIN_Y,
  FIELD_NX,
  FIELD_NY,
  MAGIC_SPELLS,
  STRATA_LAYERS,
  getLayerIdAtY,
} from '../config.js';
import { createPainterlyStrataTexture, createSoftGlowTexture } from '../textures.js';
import { createRichFacility3D } from './buildings_rich.js';
import { createMushroomBed } from './cavern.js';
import { createSunMotherTree } from './diorama.js';
import { createEnchantedGrove3D, createWandSparklePool } from './magic_biomes.js';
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

// Soft layered geological color ramp with clearly legible Bedrock Divider bands!
// Strictly ZERO purple, magenta, fluorescent pink, or cyber-neon!
function sampleStrataColor(y, outColor, darken = 1.0) {
  if (y > -1.4) {
    outColor.setHex(0x886448); // Topsoil under grass
  } else if (y >= -7.6) {
    // -1F Warm Root & Amber Loam
    const t = THREE.MathUtils.clamp((-1.4 - y) / 6.2, 0, 1);
    outColor.setHex(0x825e43).lerp(new THREE.Color(0x634a38), t);
  } else if (y > -9.8) {
    // Bedrock Divider 1 (-1F <-> -2F): Mossy slate rock shelf
    outColor.setHex(0x34433e);
  } else if (y >= -16.0) {
    // -2F Moss & Bioluminescent Mushroom Cavern
    const t = THREE.MathUtils.clamp((-9.8 - y) / 6.2, 0, 1);
    outColor.setHex(0x425e4f).lerp(new THREE.Color(0x304f4a), t);
  } else if (y > -18.2) {
    // Bedrock Divider 2 (-2F <-> -3F): Deep crystalline blue-slate divider
    outColor.setHex(0x1f3641);
  } else {
    // -3F Subterranean Cerulean River & Crystal Grotto
    const t = THREE.MathUtils.clamp((-18.2 - y) / 7.5, 0, 1);
    outColor.setHex(0x264957).lerp(new THREE.Color(0x193441), t);
  }
  if (darken !== 1.0) outColor.multiplyScalar(darken);
  return outColor;
}

const MS_SEGMENTS = [
  [],
  [[3, 2]],
  [[2, 1]],
  [[3, 1]],
  [[1, 0]],
  [[3, 0], [1, 2]],
  [[2, 0]],
  [[3, 0]],
  [[0, 3]],
  [[0, 2]],
  [[0, 1], [2, 3]],
  [[0, 1]],
  [[1, 3]],
  [[1, 2]],
  [[2, 3]],
  [],
];

/**
 * Dreamy Layered Organic 3D World!
 * Combines:
 * 1) 3 clearly distinct horizontal geological strata (-1F Root/Amber, -2F Moss/Mushroom, -3F River/Crystal)
 *    separated by natural undulating Bedrock Dividers;
 * 2) Freeform real-time organic SDF curve sculpting WITHIN each unlocked layer (ZERO square boxes!);
 * 3) Real 3D Vertical Connecting Tools (Wooden Ladders, moving Winch Elevators, rising-droplet Copper Water Pipes)
 *    bored cleanly through the Bedrock Dividers wherever the player chooses!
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
        const n =
          Math.sin(x * 0.52 + y * 0.44) * 0.14 +
          Math.cos(x * 1.12 - y * 0.88) * 0.08 +
          Math.sin(x * 0.26 - y * 0.68) * 0.08;
        baseNoise[idx(ix, iy)] = n;
        field[idx(ix, iy)] = 1.0 + n;
      }
    }
    // Pre-carve ONLY the cozy rounded Hobbit starter hollow inside -1F + its entry shaft to 0F!
    carveRaw(0, -4.6, 3.6, 2.35, 1.45, true);
    carveRaw(0, -1.6, 1.65, 2.1, 1.45, true);
  }

  /**
   * Carve an organic ellipse in the SDF field.
   * When allowDivider === false (player hand sculpting), carving stays cleanly inside the layer
   * and NEVER shreds through the natural Bedrock Dividers!
   * When allowDivider === true (installing a Vertical Connector Shaft), bores cleanly through the divider!
   */
  function carveRaw(cx, cy, rx, ry, strength = 1.38, allowDivider = false, allowedLayer = null) {
    let carvedDelta = 0;
    const minIx = Math.max(1, Math.floor((cx - rx - 1.5 - FIELD_MIN_X) / dx));
    const maxIx = Math.min(FIELD_NX - 2, Math.ceil((cx + rx + 1.5 - FIELD_MIN_X) / dx));
    const minIy = Math.max(1, Math.floor((FIELD_MAX_Y - (cy + ry + 1.5)) / dy));
    const maxIy = Math.min(FIELD_NY - 2, Math.ceil((FIELD_MAX_Y - (cy - ry - 1.5)) / dy));

    for (let iy = minIy; iy <= maxIy; iy++) {
      const y = gridToY(iy);
      const cellLayer = getLayerIdAtY(y);
      if (!allowDivider) {
        if (cellLayer <= 0) continue; // protect 0F roof & bedrock dividers!
        if (allowedLayer !== null && cellLayer !== allowedLayer) continue;
      }
      for (let ix = minIx; ix <= maxIx; ix++) {
        const x = gridToX(ix);
        if (iy <= 1 && Math.abs(x) > 1.7) continue;
        const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
        if (d < 1.18) {
          const k = idx(ix, iy);
          const before = field[k];
          const nextVal = Math.min(before, (d - 0.86) * strength + baseNoise[k] * 0.5);
          if (nextVal < before) {
            field[k] = nextVal;
            if (before > 0 && nextVal <= 0) carvedDelta += 1;
            else if (before > -0.1 && d < 0.85) carvedDelta += 0.14;
          }
        }
      }
    }
    return carvedDelta;
  }

  /**
   * Bore a clean vertical shaft through a Bedrock Divider at x and open a cozy rounded entry alcove
   * inside the newly connected lower stratum!
   */
  function boreConnectorShaft(x, divider) {
    const midDivY = (divider.yTop + divider.yBot) * 0.5;
    const toLayerCfg = STRATA_LAYERS[divider.toLayer];
    // Clean vertical shaft opening piercing the bedrock divider cleanly from upper floor to lower ceiling
    carveRaw(x, midDivY, 1.65, 2.75, 1.58, true);
    // Cozy organic rounded entry landing hollow in the newly unlocked stratum!
    carveRaw(x, toLayerCfg.midY, 4.0, 2.45, 1.48, true);
    rebuildSculptedMeshes();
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
    if (x < FIELD_MIN_X + 0.8 || x > FIELD_MAX_X - 0.8 || y > -0.5 || y < FIELD_MIN_Y + 0.8) return false;
    return sampleField(x, y) <= 0.02;
  }

  function isNearCarvedSpace(x, y, maxDist = 3.2) {
    if (x < FIELD_MIN_X + 1.0 || x > FIELD_MAX_X - 1.0 || y > -1.0 || y < FIELD_MIN_Y + 1.2) return false;
    if (sampleField(x, y) <= 0.08) return true;
    for (let r = 0.9; r <= maxDist; r += 0.95) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        if (sampleField(x + Math.cos(a) * r, y + Math.sin(a) * r) <= 0.02) return true;
      }
    }
    return false;
  }

  function findCaveFloorY(x, y) {
    if (!isPointOpen(x, y)) return null;
    const startLayer = getLayerIdAtY(y);
    const minLayerY = STRATA_LAYERS[startLayer] ? STRATA_LAYERS[startLayer].yBot - 0.1 : FIELD_MIN_Y + 0.6;
    let curY = y;
    while (curY > minLayerY) {
      if (sampleField(x, curY - 0.2) > 0.02) return curY;
      curY -= 0.2;
    }
    return curY;
  }

  function findCaveCeilingY(x, y) {
    if (!isPointOpen(x, y)) return null;
    const startLayer = getLayerIdAtY(y);
    const maxLayerY = STRATA_LAYERS[startLayer] ? STRATA_LAYERS[startLayer].yTop + 0.1 : -1.0;
    let curY = y;
    while (curY < maxLayerY) {
      if (sampleField(x, curY + 0.2) > 0.02) return curY;
      curY += 0.2;
    }
    return curY;
  }

  function getCarvedPercent() {
    let open = 0;
    const total = (FIELD_NX - 2) * (FIELD_NY - 4);
    for (let iy = 2; iy < FIELD_NY - 2; iy++) {
      for (let ix = 1; ix < FIELD_NX - 1; ix++) {
        if (field[idx(ix, iy)] <= 0) open += 1;
      }
    }
    return Math.max(1, Math.min(100, Math.round((open / total) * 100)));
  }

  function serializeField() {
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
      for (let i = 0; i < field.length; i++) field[i] = bin.charCodeAt(i) / 80 - 1.5;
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

  // Soft undulating organic grass turf overhang + Ghibli wildflowers along the front meadow rim!
  const turfRand = seeded(19);
  const surfFlowerMats = [mats.flowerCream, mats.flowerGold, mats.flowerCoral];
  for (let x = -46; x <= 46; x += 2.6) {
    if (Math.abs(x) < 2.2) continue;
    const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55, 1), mats.dioramaGrass);
    tuft.scale.set(1.25, 0.32 + turfRand() * 0.14, 0.72);
    tuft.position.set(x, -0.08, 0.22);
    surfaceGroup.add(setShadows(tuft, false, true));

    // Tiny sunlit meadow daisies & buttercups!
    if (Math.abs(x) < 26) {
      for (let f = 0; f < 2; f++) {
        const fl = new THREE.Mesh(
          new THREE.SphereGeometry(0.11 + turfRand() * 0.05, 6, 5),
          surfFlowerMats[Math.floor(turfRand() * 3)]
        );
        fl.scale.set(1.2, 0.55, 1.2);
        fl.position.set(x + (turfRand() - 0.5) * 1.8, 0.16 + turfRand() * 0.08, -0.4 - turfRand() * 3.0);
        surfaceGroup.add(fl);
      }
    }
  }

  // Cozy wooden garden fence & warm lantern posts framing the 0F camp path!
  for (const fx of [-13.5, -11.8, -5.4, -3.7, 12.2, 13.9, 15.6]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.72, 5), mats.woodWarm);
    post.position.set(fx, 0.36, -0.8);
    surfaceGroup.add(setShadows(post, true, true));
  }
  for (const [rx, w] of [[-12.65, 1.9], [-4.55, 1.9], [13.9, 3.6]]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, 0.07), mats.woodPale);
    rail.position.set(rx, 0.52, -0.8);
    surfaceGroup.add(rail);
  }
  for (const lx of [-3.1, 3.1]) {
    const lPost = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 1.35, 6), mats.woodDark);
    lPost.position.set(lx, 0.68, -0.5);
    const lBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 7), mats.lanternGlow);
    lBulb.position.set(lx, 1.4, -0.5);
    surfaceGroup.add(lPost, lBulb);
  }
  for (let px = -7.5; px <= 7.5; px += 1.45) {
    if (Math.abs(px) < 1.8) continue;
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.06, 7), mats.cobbleWarm);
    st.position.set(px, 0.03, -1.4 + Math.sin(px * 0.7) * 0.25);
    surfaceGroup.add(st);
  }

  // Rolling woodland pines & broadleaf trees spanning edge-to-edge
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

  // Fluffy Ghibli Clouds drifting high across the sunny sky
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

  // Rounded Hobbit-Style Wooden Arch + Winch Headframe at 0F entrance (x = 0)
  const archGroup = new THREE.Group();
  const archPts = [];
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI;
    archPts.push(new THREE.Vector3(Math.cos(a) * 2.15, Math.sin(a) * 2.35, -0.15));
  }
  archGroup.add(
    new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 16, 0.22, 7, false), mats.woodDark)
  );
  const winchDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.4, 8), mats.woodWarm);
  winchDrum.rotation.z = Math.PI / 2;
  winchDrum.position.set(0, 1.75, -0.15);
  archGroup.add(winchDrum);
  for (const sx of [-2.18, 2.18]) {
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), mats.pebbleLight);
    stone.scale.set(1.15, 0.72, 0.9);
    stone.position.set(sx, 0.16, -0.1);
    archGroup.add(stone);
  }
  const archLantern = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 7), mats.lanternGlow);
  archLantern.position.set(0, 2.02, 0.08);
  archGroup.add(archLantern);
  surfaceGroup.add(setShadows(archGroup, true, true));

  const motherTree = createSunMotherTree(mats);
  motherTree.position.set(-8.6, 0, -2.5);
  surfaceGroup.add(motherTree);
  registerInteractive(motherTree, { kind: 'sun_tree' });

  const curioShop = createCurioShop(mats);
  curioShop.position.set(8.6, 0, -2.6);
  curioShop.rotation.y = -0.24;
  surfaceGroup.add(curioShop);
  registerInteractive(curioShop, { kind: 'order_shop' });

  const campfire = createCampfire(mats);
  campfire.group.position.set(CAMPFIRE_POS.x, 0, CAMPFIRE_POS.z);
  surfaceGroup.add(campfire.group);

  // Volumetric Slanted Tyndall God Rays (Dreamy Phase-1 Makoto Shinkai Atmosphere!)
  const beamGeo = new THREE.CylinderGeometry(1.3, 4.4, 20, 18, 1, true);
  const deepBeamGeo = new THREE.CylinderGeometry(0.85, 2.5, 11, 16, 1, true);
  const beams = [];
  let deepBeamMesh = null;
  const beamConfigs = [
    { pos: [-6.5, 7.6, -2.2], rot: [0.06, 0, -0.36], col: 0xfff0c4, op: 0.19, ph: 0.3 },
    { pos: [2.2, 6.2, -1.6], rot: [0.08, 0, -0.32], col: 0xfff2cc, op: 0.17, ph: 1.9 },
    { pos: [11.5, 7.8, -3.0], rot: [0.05, 0, -0.34], col: 0xfff0c4, op: 0.15, ph: 3.4 },
    { pos: [0.4, -20.8, -3.3], rot: [0.04, 0, -0.22], col: 0x8ef0ff, op: 0.15, ph: 2.5, isDeep: true },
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
        varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vN = normalize(mat3(modelMatrix) * normal);
          vV = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor; uniform float uOpacity; uniform float uTime; uniform float uPhase;
        varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main() {
          float vFade = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.52, vUv.y);
          float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.75);
          float breathe = 0.85 + 0.15 * sin(uTime * 0.72 + uPhase);
          gl_FragColor = vec4(uColor, vFade * edge * breathe * uOpacity);
        }
      `,
    });
    const bm = new THREE.Mesh(cfg.isDeep ? deepBeamGeo : beamGeo, bMat);
    bm.position.set(...cfg.pos);
    bm.rotation.set(...cfg.rot);
    bm.renderOrder = 6;
    if (cfg.isDeep) {
      bm.visible = false;
      deepBeamMesh = bm;
    }
    root.add(bm);
    beams.push(bMat);
  }
  root.add(surfaceGroup);

  // =========================================================================
  // 2. HAND-PAINTED TEXTURED BACK WALL + FULL-SCREEN EARTH SKIRT WINGS
  // =========================================================================
  const strataTex = createPainterlyStrataTexture();

  const backW = 72;
  const backH = 34;
  const backGeo = new THREE.PlaneGeometry(backW, backH, 52, 34);
  const bPos = backGeo.attributes.position;
  const bUv = backGeo.attributes.uv;
  const bCols = new Float32Array(bPos.count * 3);
  const tmpC = new THREE.Color();
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i);
    const y = bPos.getY(i) - backH * 0.5 + 0.4;
    bPos.setY(i, y);
    const zUndul = -CAVE_DEPTH + Math.sin(x * 0.35 + y * 0.3) * 0.48 + Math.cos(x * 0.72 - y * 0.62) * 0.24;
    bPos.setZ(i, zUndul);
    bUv.setXY(i, x * 0.11, y * 0.11);
    sampleStrataColor(y, tmpC, 0.62);
    bCols[i * 3] = tmpC.r;
    bCols[i * 3 + 1] = tmpC.g;
    bCols[i * 3 + 2] = tmpC.b;
  }
  backGeo.setAttribute('color', new THREE.BufferAttribute(bCols, 3));
  backGeo.computeVertexNormals();
  const backWallMesh = new THREE.Mesh(
    backGeo,
    new THREE.MeshStandardMaterial({
      map: strataTex,
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.0,
      flatShading: false,
    })
  );
  backWallMesh.receiveShadow = true;
  root.add(backWallMesh);

  function createStratifiedWing(w, h, cx, cy, zFront) {
    const g = new THREE.PlaneGeometry(w, h, 8, 28);
    const p = g.attributes.position;
    const uv = g.attributes.uv;
    const cols = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const wx = p.getX(i) + cx;
      const wy = p.getY(i) + cy;
      uv.setXY(i, wx * 0.11, wy * 0.11);
      sampleStrataColor(wy, tmpC, 1.0);
      cols[i * 3] = tmpC.r;
      cols[i * 3 + 1] = tmpC.g;
      cols[i * 3 + 2] = tmpC.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const m = new THREE.Mesh(
      g,
      new THREE.MeshStandardMaterial({
        map: strataTex,
        vertexColors: true,
        roughness: 0.94,
        metalness: 0.0,
        flatShading: false,
      })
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
  // 3. REAL-TIME ORGANIC SCULPTED EARTH MESHES (PAINTERLY CLAY + 3D RIM)
  // =========================================================================
  const frontMesh = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshStandardMaterial({
      map: strataTex,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.0,
      flatShading: false,
    })
  );
  frontMesh.receiveShadow = true;
  root.add(frontMesh);

  const rimMesh = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshStandardMaterial({
      map: strataTex,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.0,
      flatShading: true,
      side: THREE.DoubleSide,
    })
  );
  rimMesh.castShadow = true;
  rimMesh.receiveShadow = true;
  root.add(rimMesh);

  // Cursor brush preview ring
  const brushRingMat = new THREE.MeshBasicMaterial({
    color: 0xffe49c,
    transparent: true,
    opacity: 0.68,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const brushRing = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.0, 28), brushRingMat);
  brushRing.position.z = 0.88;
  brushRing.visible = false;
  root.add(brushRing);

  const floraGroup = new THREE.Group();
  root.add(floraGroup);

  function rebuildSculptedMeshes() {
    const fPos = [];
    const fCol = [];
    const fUv = [];
    const fNorm = [];
    const rPos = [];
    const rCol = [];
    const rUv = [];
    const cTmp = new THREE.Color();

    function evalBevelZ(x, y, val) {
      const bevel = THREE.MathUtils.clamp(val / 0.85, 0, 1);
      const smoothB = bevel * bevel * (3 - 2 * bevel);
      const isDiv = getLayerIdAtY(y) < 0;
      return 0.18 + smoothB * (isDiv ? 0.54 : 0.44);
    }

    function pushFrontVert(x, y, val) {
      const bevel = THREE.MathUtils.clamp(val / 0.85, 0, 1);
      const smoothB = bevel * bevel * (3 - 2 * bevel);
      const z = evalBevelZ(x, y, val);
      fPos.push(x, y, z);
      fUv.push(x * 0.11, y * 0.11);

      // Analytical continuous SDF surface normal -> 100% eliminates blocky grid facets!
      const eps = 0.42;
      const zL = evalBevelZ(x - eps, y, sampleField(x - eps, y));
      const zR = evalBevelZ(x + eps, y, sampleField(x + eps, y));
      const zD = evalBevelZ(x, y - eps, sampleField(x, y - eps));
      const zU = evalBevelZ(x, y + eps, sampleField(x, y + eps));
      const dzdx = (zR - zL) / (2 * eps);
      const dzdy = (zU - zD) / (2 * eps);
      const invLen = 1 / Math.hypot(dzdx, dzdy, 1);
      fNorm.push(-dzdx * invLen, -dzdy * invLen, invLen);

      const ao = 0.8 + smoothB * 0.2;
      sampleStrataColor(y, cTmp, ao);
      const mot = 0.97 + 0.06 * Math.sin(x * 1.1 + y * 0.9);
      fCol.push(Math.min(1, cTmp.r * mot), Math.min(1, cTmp.g * mot), Math.min(1, cTmp.b * mot));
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

        const mask = (vTL > 0 ? 8 : 0) | (vTR > 0 ? 4 : 0) | (vBR > 0 ? 2 : 0) | (vBL > 0 ? 1 : 0);
        if (mask === 0) continue;

        if (mask === 15) {
          pushFrontVert(x0, y0, vTL);
          pushFrontVert(x0, y1, vBL);
          pushFrontVert(x1, y0, vTR);
          pushFrontVert(x1, y0, vTR);
          pushFrontVert(x0, y1, vBL);
          pushFrontVert(x1, y1, vBR);
          continue;
        }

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

        const segs = MS_SEGMENTS[mask];
        for (const [eA, eB] of segs) {
          const pA = edgePoint(eA, x0, y0, vTL, vTR, vBR, vBL);
          const pB = edgePoint(eB, x0, y0, vTL, vTR, vBR, vBL);
          const midY = (pA[1] + pB[1]) * 0.5;
          const isFloor = pB[0] < pA[0];
          const isCeiling = pB[0] > pA[0];

          if (isFloor && midY > -8.5) cTmp.setHex(0x765e44); // -1F warm root floor
          else if (isFloor && midY > -17.0) cTmp.setHex(0x528d66); // -2F lush moss floor
          else if (isFloor) cTmp.setHex(0x286775); // -3F wet river slate floor
          else sampleStrataColor(midY, cTmp, 0.88);

          const zFront = 0.2;
          const zBack = -CAVE_DEPTH + 0.1;
          rPos.push(
            pA[0], pA[1], zFront,
            pB[0], pB[1], zFront,
            pB[0], pB[1], zBack,
            pA[0], pA[1], zFront,
            pB[0], pB[1], zBack,
            pA[0], pA[1], zBack
          );
          rUv.push(
            pA[0] * 0.14, 0,
            pB[0] * 0.14, 0,
            pB[0] * 0.14, 0.7,
            pA[0] * 0.14, 0,
            pB[0] * 0.14, 0.7,
            pA[0] * 0.14, 0.7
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

          if (isCeiling && (ix + iy) % 6 === 0 && midY < -1.4) {
            vineSpots.push({ x: (pA[0] + pB[0]) * 0.5, y: midY });
          } else if (isFloor && (ix + iy) % 5 === 0 && midY < -2.0) {
            mossSpots.push({ x: (pA[0] + pB[0]) * 0.5, y: midY });
          }
        }
      }
    }

    const newFrontGeo = new THREE.BufferGeometry();
    newFrontGeo.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
    newFrontGeo.setAttribute('normal', new THREE.Float32BufferAttribute(fNorm, 3));
    newFrontGeo.setAttribute('color', new THREE.Float32BufferAttribute(fCol, 3));
    newFrontGeo.setAttribute('uv', new THREE.Float32BufferAttribute(fUv, 2));
    frontMesh.geometry.dispose();
    frontMesh.geometry = newFrontGeo;

    const newRimGeo = new THREE.BufferGeometry();
    newRimGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
    newRimGeo.setAttribute('color', new THREE.Float32BufferAttribute(rCol, 3));
    newRimGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rUv, 2));
    newRimGeo.computeVertexNormals();
    rimMesh.geometry.dispose();
    rimMesh.geometry = newRimGeo;

    while (floraGroup.children.length > 0) floraGroup.remove(floraGroup.children[0]);
    const vineGeo = new THREE.ConeGeometry(0.12, 0.92, 5);
    vineGeo.rotateX(Math.PI);
    const tuftGeo = new THREE.ConeGeometry(0.15, 0.34, 5);

    for (let i = 0; i < Math.min(vineSpots.length, 42); i++) {
      const s = vineSpots[i];
      const mat = s.y < -17.5 ? mats.crystalIce : s.y < -9 ? mats.vineLeaf : mats.rootWood;
      const m = new THREE.Mesh(vineGeo, mat);
      m.position.set(s.x, s.y - 0.36, -1.0 - (i % 3) * 0.9);
      m.scale.setScalar(0.72 + (i % 4) * 0.2);
      floraGroup.add(m);
    }
    for (let i = 0; i < Math.min(mossSpots.length, 46); i++) {
      const s = mossSpots[i];
      const mat = s.y < -17.5 ? mats.crystalIce : mats.cavernMossBright;
      const m = new THREE.Mesh(tuftGeo, mat);
      m.position.set(s.x, s.y + 0.14, -1.2 - (i % 3) * 0.9);
      m.scale.setScalar(0.68 + (i % 3) * 0.24);
      floraGroup.add(m);
    }
  }

  rebuildSculptedMeshes();

  // =========================================================================
  // 4. INTERACTIVE VERTICAL CONNECTORS (LADDERS, MOVING WINCH LIFT & WATER PIPE!)
  //    PLUS PULSING BLUEPRINT MARKERS ON BEDROCK DIVIDERS INVITING CONNECTION!
  // =========================================================================
  const connectorsGroup = new THREE.Group();
  root.add(connectorsGroup);

  const connectorBlueprints = new Map();
  const glowTex = createSoftGlowTexture();

  // Glowing clickable blueprint rings on the 2 bedrock dividers before they are unlocked!
  for (const div of BEDROCK_DIVIDERS) {
    const bg = new THREE.Group();
    bg.position.set(div.defaultX, (div.yTop + div.yBot) * 0.5, 1.05);

    const ringMat = new THREE.MeshBasicMaterial({
      color: div.hasWaterPipe ? 0x8ef2ff : 0xffe08a,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.98, 24), ringMat);
    const innerGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: div.hasWaterPipe ? 0x8ef2ff : 0xffd272,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    innerGlow.scale.set(2.8, 2.8, 1);

    const hit = new THREE.Mesh(new THREE.SphereGeometry(1.4, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
    bg.add(ring, innerGlow, hit);
    registerInteractive(bg, { kind: 'divider_blueprint', dividerId: div.id });
    root.add(bg);
    connectorBlueprints.set(div.id, { group: bg, ring, ringMat, cfg: div });
  }

  // Animated Winch Lift Cages (one per connected deep shaft!) & Rising Cerulean Water Droplets
  function createLiftCageMesh() {
    const g = new THREE.Group();
    const cagePlat = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.13, 0.96), mats.woodWarm);
    const cageTop = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.11, 0.96), mats.woodDark);
    cageTop.position.y = 1.32;
    for (const [cx, cz] of [[-0.52, -0.38], [0.52, -0.38], [-0.52, 0.38], [0.52, 0.38]]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.32, 5), mats.woodDark);
      bar.position.set(cx, 0.66, cz);
      g.add(bar);
    }
    const cageCargo = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.36, 0.4), mats.woodPale);
    cageCargo.position.set(-0.22, 0.25, 0);
    const cageGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), mats.crystalIce);
    cageGem.position.set(0.24, 0.32, 0);
    const cageLamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), mats.lanternGlow);
    cageLamp.position.set(0, 1.2, 0.18);
    g.add(cagePlat, cageTop, cageCargo, cageGem, cageLamp);
    return g;
  }

  const liftCages = [];

  const waterDrops = [];
  const dropGeo = new THREE.SphereGeometry(0.13, 7, 7);
  for (let i = 0; i < 16; i++) {
    const d = new THREE.Mesh(dropGeo, mats.waterPulse);
    d.visible = false;
    root.add(d);
    waterDrops.push({ mesh: d, offset: i / 16 });
  }

  let pipeX = 0;
  let hasDeepPipe = false;

  function syncConnectors(connectorList, unlockedLayers) {
    while (connectorsGroup.children.length > 0) connectorsGroup.remove(connectorsGroup.children[0]);
    liftCages.length = 0;

    // Update blueprint visibility (show ONLY on the next unlockable bedrock divider!)
    for (const [divId, bp] of connectorBlueprints.entries()) {
      const hasFrom = unlockedLayers.includes(bp.cfg.fromLayer);
      const hasTo = unlockedLayers.includes(bp.cfg.toLayer);
      bp.group.visible = hasFrom && !hasTo;
    }
    if (deepBeamMesh) deepBeamMesh.visible = unlockedLayers.includes(3);

    hasDeepPipe = false;

    for (const c of connectorList) {
      const yTop = c.fromLayer === 0 ? 0.0 : STRATA_LAYERS[c.fromLayer].yBot + 0.6;
      const yBot = STRATA_LAYERS[c.toLayer].yBot + 0.3;
      const h = yTop - yBot;
      const seg = new THREE.Group();
      seg.position.set(c.x, 0, -2.4);

      // Timber shaft posts framing the vertical passage
      for (const sx of [-1.05, 1.05]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, h, 6), mats.woodDark);
        post.position.set(sx, yBot + h * 0.5, 0.5);
        seg.add(post);
      }

      // Continuous Wooden Climbing Ladder (left side of shaft)
      for (const rx of [-0.62, -0.12]) {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, h, 5), mats.woodWarm);
        rail.position.set(rx, yBot + h * 0.5, -0.35);
        seg.add(rail);
      }
      const rungs = Math.max(6, Math.round(h * 1.45));
      for (let i = 0; i < rungs; i++) {
        const ry = yBot + 0.35 + (i / (rungs - 1)) * (h - 0.6);
        const rung = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.07), mats.woodPale);
        rung.position.set(-0.37, ry, -0.35);
        seg.add(rung);
      }

      // Guide ropes for moving Winch Lift
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, h, 5), mats.rope);
      rope.position.set(0.38, yBot + h * 0.5, 0);
      seg.add(rope);

      // Copper-Glass Vertical Water Pipe running up from -3F all the way to -1F!
      if (c.hasWaterPipe) {
        hasDeepPipe = true;
        pipeX = c.x + 1.28;
        const pipeTop = STRATA_LAYERS[1].midY + 0.6;
        const pipeBot = STRATA_LAYERS[3].yBot + 0.8;
        const pipeH = pipeTop - pipeBot;
        const glassTube = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, pipeH, 8), mats.clearGlass);
        glassTube.position.set(1.28, pipeBot + pipeH * 0.5, 0.15);
        seg.add(glassTube);
        for (let k = 0; k <= 6; k++) {
          const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.2, 8), mats.copperPipe);
          collar.position.set(1.28, pipeBot + (k / 6) * pipeH, 0.15);
          seg.add(collar);
        }
      }

      if (c.toLayer >= 2) {
        const cage = createLiftCageMesh();
        const topTravel = Math.abs(c.x) < 1.2 && c.fromLayer === 1 ? -1.8 : STRATA_LAYERS[c.fromLayer].midY + 0.2;
        const botTravel = yBot + 0.35;
        cage.position.set(0.38, (topTravel + botTravel) * 0.5, 0.05);
        seg.add(cage);
        liftCages.push({ mesh: cage, topY: topTravel, botY: botTravel, phase: liftCages.length * 1.7 });
      }

      connectorsGroup.add(setShadows(seg, true, true));
    }
  }

  // =========================================================================
  // 5. BURIED DREAMY SUBTERRANEAN WONDERS (BY LAYER)
  // =========================================================================
  const wondersGroup = new THREE.Group();
  const wonderNodes = new Map();

  for (const w of BURIED_WONDERS) {
    const wg = new THREE.Group();
    wg.position.set(w.x, w.y, -2.2);

    const clueSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: w.clueColor,
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    clueSprite.scale.set(3.2, 3.2, 1);
    clueSprite.position.set(0, 0, 3.45);
    wg.add(clueSprite);

    const revealGroup = new THREE.Group();
    if (w.kind === 'root_spring') {
      const rc = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.3, 4.4, 0.2),
        new THREE.Vector3(-0.7, 1.8, 0.6),
        new THREE.Vector3(0.4, -0.4, 0.3),
        new THREE.Vector3(1.1, -1.8, -0.2),
      ]);
      revealGroup.add(new THREE.Mesh(new THREE.TubeGeometry(rc, 16, 0.4, 7, false), mats.rootWood));
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 8), mats.amberGlass);
      drop.position.set(0.3, -0.5, 0.68);
      revealGroup.add(drop);
    } else if (w.kind === 'moss_pond') {
      const pond = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 0.14, 18), mats.cavernPool);
      pond.position.y = -1.35;
      revealGroup.add(pond);
      for (const [lx, lz] of [[-0.7, 0.3], [0.65, -0.35]]) {
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 8), mats.lilyPad);
        pad.position.set(lx, -1.24, lz);
        revealGroup.add(pad);
      }
    } else if (w.kind === 'chest') {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.85, 0.82), mats.woodDark);
      box.position.y = -0.8;
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.18, 0.86), mats.brass);
      band.position.y = -0.76;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mats.lanternGlow);
      gem.position.set(0, -0.26, 0.2);
      revealGroup.add(box, band, gem);
    } else if (w.kind === 'spore_grove') {
      const bed = createMushroomBed(mats);
      bed.position.y = -1.35;
      revealGroup.add(bed);
    } else if (w.kind === 'river_spring') {
      const river = new THREE.Mesh(new THREE.BoxGeometry(30, 0.32, CAVE_DEPTH - 1.3), mats.riverWater);
      river.position.set(0, -1.75, -0.65);
      revealGroup.add(river);
      const cl = createCrystalCluster(mats, 1.12, 77);
      cl.position.set(-2.4, -1.45, -1.0);
      revealGroup.add(cl);
    } else if (w.kind === 'crystal_geode') {
      const cl = createCrystalCluster(mats, 1.38, Math.abs(Math.round(w.x * 7)));
      cl.position.y = -1.45;
      revealGroup.add(cl);
    }
    wg.add(revealGroup);
    wondersGroup.add(wg);
    wonderNodes.set(w.id, { cfg: w, group: wg, clueSprite, revealGroup, discovered: false });
  }
  root.add(wondersGroup);

  // =========================================================================
  // 6. DYNAMIC LANTERNS, FACILITIES, 6-LIGHT POOL & DEBRIS PARTICLES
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

  const enchantmentsGroup = new THREE.Group();
  const enchantMeshes = new Map();
  root.add(enchantmentsGroup);

  const wandSparkles = createWandSparklePool(root, glowTex);

  function syncEnchantments(enchantList) {
    const keepIds = new Set((enchantList || []).map((e) => e.id));
    for (const [id, rec] of enchantMeshes.entries()) {
      if (!keepIds.has(id)) {
        enchantmentsGroup.remove(rec.group);
        enchantMeshes.delete(id);
      }
    }
    for (const e of enchantList || []) {
      if (!enchantMeshes.has(e.id)) {
        const mesh = createEnchantedGrove3D(e.spellId, mats, glowTex, e.floorY, e.ceilY, e.seed || 1);
        mesh.position.set(e.x, e.floorY, 0);
        mesh.scale.setScalar(0.45);
        enchantmentsGroup.add(mesh);
        enchantMeshes.set(e.id, {
          id: e.id,
          spellId: e.spellId,
          x: e.x,
          y: (e.floorY + e.ceilY) * 0.5,
          group: mesh,
          popTimer: 0.24,
        });
      }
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
        const mesh = createRichFacility3D(f.type, mats, f.variant || 0);
        mesh.position.set(f.x, f.y, -2.15);
        mesh.scale.setScalar(0.45);
        registerInteractive(mesh, { kind: 'facility', facId: f.id });
        facilitiesGroup.add(mesh);
        facilityMeshes.set(f.id, { id: f.id, group: mesh, popTimer: 0.24 });
      }
    }
  }

  const lightPool = [];
  for (let i = 0; i < 6; i++) {
    const pl = new THREE.PointLight(0xffc268, 0, 22, 1.2);
    pl.position.set(0, -4, -1.2);
    root.add(pl);
    lightPool.push({ light: pl, targetInt: 0, targetPos: new THREE.Vector3(0, -4, -1.2), targetCol: new THREE.Color(0xffc268) });
  }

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
    const c = mPos[i * 3 + 1] > 0 ? cSunMote : mPos[i * 3 + 1] > -17 ? cSporeMote : cIceMote;
    mCol[i * 3] = c.r;
    mCol[i * 3 + 1] = c.g;
    mCol[i * 3 + 2] = c.b;
  }
  const mGeo = new THREE.BufferGeometry();
  mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
  mGeo.setAttribute('color', new THREE.BufferAttribute(mCol, 3));
  root.add(
    new THREE.Points(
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
    )
  );

  function setBrushPreview(visible, x = 0, y = 0, radius = 2.0, colorHex = 0xffe49c) {
    brushRing.visible = visible;
    if (visible) {
      brushRing.position.set(x, y, 0.88);
      brushRing.scale.setScalar(radius);
      brushRingMat.color.setHex(colorHex);
    }
  }

  function syncDiscoveredWonders(discoveredIds) {
    const set = new Set(discoveredIds || []);
    for (const [id, node] of wonderNodes.entries()) node.discovered = set.has(id);
  }

  const colBulbOff = new THREE.Color(0x4f6166);
  const colEmOff = new THREE.Color(0x283a3f);
  const colAmber = new THREE.Color(0xfff2cc);
  const colEmAmber = new THREE.Color(0xffb84d);
  const colCyan = new THREE.Color(0xe6feff);
  const colEmCyan = new THREE.Color(0x64e6ff);

  function update(elapsed, dt, cameraTarget, isWaterPumping) {
    if (motherTree.userData.update) motherTree.userData.update(elapsed);
    if (campfire.update) campfire.update(elapsed);
    for (const bm of beams) bm.uniforms.uTime.value = elapsed;
    for (const cl of clouds) cl.node.position.x = cl.baseX + Math.sin(elapsed * 0.14 + cl.ph) * 2.2;

    // Pulse divider blueprint rings
    for (const bp of connectorBlueprints.values()) {
      if (!bp.group.visible) continue;
      const p = 0.9 + 0.18 * Math.sin(elapsed * 3.0);
      bp.ring.scale.setScalar(p);
      bp.ringMat.opacity = 0.55 + 0.32 * Math.sin(elapsed * 3.0);
    }

    // Animate moving Winch Elevator Cages smoothly inside each connected shaft!
    if (liftCages.length > 0) {
      const spd = isWaterPumping ? 0.8 : 0.52;
      for (const lc of liftCages) {
        const k = 0.5 - 0.5 * Math.cos(elapsed * spd + lc.phase);
        lc.mesh.position.y = THREE.MathUtils.lerp(lc.topY, lc.botY, k);
      }
      winchDrum.rotation.x += dt * (isWaterPumping ? 2.4 : 1.5);
    }

    // Animate luminous cerulean water droplets rising UP the copper-glass pipe from -3F to -1F!
    const showDrops = hasDeepPipe && isWaterPumping;
    const pipeTop = STRATA_LAYERS[1].midY + 0.6;
    const pipeBot = STRATA_LAYERS[3].yBot + 0.8;
    for (const d of waterDrops) {
      d.mesh.visible = showDrops;
      if (showDrops) {
        const t = (elapsed * 0.45 + d.offset) % 1;
        d.mesh.position.set(pipeX, THREE.MathUtils.lerp(pipeBot, pipeTop, t), -2.25);
        d.mesh.scale.setScalar(0.8 + 0.25 * Math.sin(t * Math.PI));
      }
    }

    for (const node of wonderNodes.values()) {
      const targetOp = node.discovered ? 0.0 : 0.46 + 0.24 * Math.sin(elapsed * 2.4 + node.cfg.x);
      node.clueSprite.material.opacity = THREE.MathUtils.lerp(node.clueSprite.material.opacity, targetOp, Math.min(1, dt * 5));
      node.clueSprite.visible = node.clueSprite.material.opacity > 0.02;
    }

    // Collect light emitters from BOTH lit lanterns AND enchanted Magic Wand fairy groves!
    const emitters = [];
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
        const dSq = Math.pow(rec.group.position.x - cameraTarget.x, 2) + Math.pow(rec.group.position.y - cameraTarget.y, 2);
        emitters.push({
          x: rec.group.position.x,
          y: rec.group.position.y - 0.3,
          intensity: isCyan ? 28 : 32,
          colorHex: isCyan ? 0x7ceeff : 0xffc268,
          dSq,
        });
      }
    }

    for (const rec of enchantMeshes.values()) {
      if (rec.popTimer > 0) {
        rec.popTimer = Math.max(0, rec.popTimer - dt);
        const t = 1 - rec.popTimer / 0.24;
        const sc = 0.45 + 0.55 * (t < 0.72 ? (t / 0.72) * 1.08 : 1.08 - ((t - 0.72) / 0.28) * 0.08);
        rec.group.scale.setScalar(sc);
      }
      if (rec.group.userData.update) rec.group.userData.update(elapsed);
      const spell = MAGIC_SPELLS[rec.spellId] || MAGIC_SPELLS.forest;
      const dSq = Math.pow(rec.x - cameraTarget.x, 2) + Math.pow(rec.y - cameraTarget.y, 2);
      emitters.push({
        x: rec.x,
        y: rec.y,
        intensity: 24,
        colorHex: spell.lightHex,
        dSq: dSq + 4, // subtle priority to lanterns if right next to one
      });
    }

    emitters.sort((a, b) => a.dSq - b.dSq);
    for (let i = 0; i < lightPool.length; i++) {
      const slot = lightPool[i];
      const item = emitters[i];
      if (item) {
        slot.targetPos.set(item.x, item.y, -1.2);
        slot.targetInt = item.intensity;
        slot.targetCol.setHex(item.colorHex);
      } else {
        slot.targetInt = 0;
      }
      slot.light.position.lerp(slot.targetPos, Math.min(1, dt * 8));
      slot.light.intensity = THREE.MathUtils.lerp(slot.light.intensity, slot.targetInt, Math.min(1, dt * 6));
      slot.light.color.lerp(slot.targetCol, Math.min(1, dt * 6));
    }

    for (const rec of facilityMeshes.values()) {
      if (rec.popTimer > 0) {
        rec.popTimer = Math.max(0, rec.popTimer - dt);
        const t = 1 - rec.popTimer / 0.24;
        const sc = 0.45 + 0.55 * (t < 0.7 ? (t / 0.7) * 1.08 : 1.08 - ((t - 0.7) / 0.3) * 0.08);
        rec.group.scale.setScalar(sc);
      }
      if (rec.group.userData.update) rec.group.userData.update(elapsed, dt);
    }

    wandSparkles.update(dt);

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
    registerInteractive,
    carveRaw,
    boreConnectorShaft,
    rebuildSculptedMeshes,
    isPointOpen,
    isNearCarvedSpace,
    findCaveFloorY,
    findCaveCeilingY,
    getCarvedPercent,
    serializeField,
    loadSerializedField,
    syncConnectors,
    syncLanterns,
    syncEnchantments,
    syncFacilities,
    syncDiscoveredWonders,
    spawnCarveCrumbs,
    spawnWandSparkles: wandSparkles.spawn,
    setBrushPreview,
    update,
  };
}
