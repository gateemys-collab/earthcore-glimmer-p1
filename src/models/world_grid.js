import * as THREE from 'three';
import {
  CAVE_DEPTH,
  CELL_H,
  CELL_W,
  GRID_MAX_COL,
  GRID_MIN_COL,
  GRID_ROWS,
  STRATA_BY_ROW,
  SURFACE_THICKNESS,
  cellKey,
  cellToWorldCenter,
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

/**
 * 0F Surface Pickaxe Forge Landmark (clickable to upgrade Pickaxe Lv.1 -> Lv.2 -> Lv.3!)
 */
function createPickaxeForge(mats) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.24, 2.2), mats.stoneLight);
  base.position.y = 0.12;
  g.add(base);

  for (const [px, pz] of [[-1.18, -0.88], [1.18, -0.88], [-1.18, 0.88], [1.18, 0.88]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 2.1, 6), mats.woodDark);
    p.position.set(px, 1.2, pz);
    g.add(p);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.16, 2.55), mats.roofTerracotta);
  roof.position.set(0, 2.38, 0);
  roof.rotation.x = -0.18;
  g.add(roof);

  // Glowing hearth & iron anvil
  const hearth = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.88, 0.78), mats.boulder);
  hearth.position.set(-0.68, 0.66, -0.25);
  const ember = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), mats.emberCrevice);
  ember.position.set(-0.68, 0.72, 0.16);
  const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 0.42), mats.ironDark);
  anvil.position.set(0.58, 0.46, 0.25);
  // Display pickaxe resting on rack
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.05, 5), mats.woodWarm);
  handle.position.set(0.58, 1.05, 0.25);
  handle.rotation.z = -0.45;
  const pickHead = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.11, 0.12), mats.brass);
  pickHead.position.set(0.84, 1.4, 0.25);
  pickHead.rotation.z = -0.45;
  g.add(hearth, ember, anvil, handle, pickHead);

  const hit = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 2.6), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 1.4;
  g.add(hit);

  return setShadows(g, true, true);
}

/**
 * 0F Surface Entry Wellhead right above starter cell (1, 0)
 */
function createWellhead(mats) {
  const g = new THREE.Group();
  for (const [px, pz] of [[-1.65, -1.2], [1.65, -1.2], [-1.65, 0.1], [1.65, 0.1]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.3, 6), mats.woodDark);
    post.position.set(px, 1.65, pz);
    g.add(post);
  }
  for (const side of [-1, 1]) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.15, 2.4), mats.roofCedar);
    roof.position.set(side * 0.92, 3.68, -0.55);
    roof.rotation.z = -side * 0.56;
    g.add(roof);
  }
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 2.52), mats.woodDark);
  ridge.position.set(0, 4.25, -0.55);
  g.add(ridge);

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 2.8, 8), mats.woodWarm);
  drum.rotation.z = Math.PI / 2;
  drum.position.set(0, 2.75, -0.55);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.4, 5), mats.rope);
  rope.position.set(0.65, 1.1, -0.55);
  const lan = new THREE.Mesh(new THREE.SphereGeometry(0.15, 7, 7), mats.lanternGlow);
  lan.position.set(-1.65, 2.75, 0.15);
  g.add(drum, rope, lan);

  return setShadows(g, true, true);
}

/**
 * Create embedded 3D vein clue peeking out of a solid rock face before the player digs it!
 */
function createVeinClue(vein, mats) {
  const g = new THREE.Group();
  if (vein === 'root_sap') {
    const rCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.3, 1.4, 0.02),
      new THREE.Vector3(-0.3, 0.3, 0.2),
      new THREE.Vector3(0.9, -0.8, 0.14),
    ]);
    const root = new THREE.Mesh(new THREE.TubeGeometry(rCurve, 10, 0.18, 6, false), mats.rootWood);
    const drop1 = new THREE.Mesh(new THREE.SphereGeometry(0.26, 7, 7), mats.amberGlass);
    drop1.position.set(-0.2, 0.2, 0.28);
    const drop2 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 7, 7), mats.amberGlass);
    drop2.position.set(0.65, -0.5, 0.24);
    g.add(root, drop1, drop2);
  } else if (vein === 'spore') {
    for (const [ox, oy, sc] of [[-0.65, -0.4, 0.9], [0.45, 0.3, 1.1], [0.1, -0.75, 0.75]]) {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32 * sc, 0.38 * sc, 6), mats.mushroomCapJade);
      cap.position.set(ox, oy, 0.22);
      cap.rotation.x = 0.28;
      g.add(cap);
    }
  } else if (vein === 'crystal') {
    for (const [ox, oy, rz, sc] of [[-0.7, 0.25, 0.45, 0.95], [0.2, -0.1, -0.25, 1.25], [0.85, 0.4, -0.6, 0.85]]) {
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.36 * sc, 0), mats.crystalIce);
      shard.scale.set(0.65, 1.65, 0.65);
      shard.position.set(ox, oy, 0.24);
      shard.rotation.set(0.35, 0.2, rz);
      g.add(shard);
    }
  } else if (vein === 'river') {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.62, 0.28), mats.riverWater);
    seam.position.set(0, -0.55, 0.14);
    const gl1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), mats.crystalWhite);
    gl1.position.set(-1.1, -0.25, 0.26);
    const gl2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mats.crystalIce);
    gl2.position.set(1.0, -0.35, 0.26);
    g.add(seam, gl1, gl2);
  } else if (vein === 'chest') {
    const chest = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.78, 0.65), mats.woodDark);
    chest.position.set(0.1, -0.2, 0.08);
    chest.rotation.set(0.15, -0.25, 0.12);
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.18, 0.7), mats.brass);
    band.position.copy(chest.position);
    band.rotation.copy(chest.rotation);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), mats.lanternGlow);
    gem.position.set(0.1, -0.05, 0.44);
    g.add(chest, band, gem);
  }
  return g;
}

/**
 * Create room facility mesh scaled comfortably to fit inside a 5.4×4.6×5.0 carved 3D cave chamber!
 */
export function createCaveFacilityMesh(type, mats) {
  let mesh;
  switch (type) {
    case 'sap_tap':
      mesh = createRootCollector(mats);
      mesh.scale.setScalar(0.86);
      break;
    case 'mushroom_bed':
      mesh = createMushroomBed(mats);
      mesh.scale.setScalar(0.84);
      break;
    case 'miner_hollow':
      mesh = createMossHollow(mats);
      mesh.scale.setScalar(0.76);
      break;
    case 'crystal_rig':
      mesh = createCrystalVeinMine(mats);
      mesh.scale.setScalar(0.82);
      break;
    case 'waterwheel_pump':
      mesh = createWaterwheelPump(mats);
      mesh.scale.setScalar(0.84);
      break;
    default:
      mesh = createMushroomBed(mats);
      mesh.scale.setScalar(0.82);
  }
  return mesh;
}

/**
 * Full-Screen 3D World + Interactive 45-Cell Diggable Underground Cross-Section!
 * - 0F sunlit meadow & hills stretch edge-to-edge (160 units wide!)
 * - Left, right & deep bedrock skirts fill 100% of screen edge-to-edge (ZERO floating box!)
 * - Every cell can shatter from Solid Earth -> Carved 3D Cave Chamber with seamless wall merging,
 *   automatic wooden ladders, switchable cave lanterns, river water & pooled PointLights!
 */
export function createDiggableWorld(mats, initialCells) {
  const root = new THREE.Group();
  const interactiveObjects = [];

  function makeInteractive(obj, meta) {
    obj.traverse((c) => {
      if (c.isMesh) c.userData.interactive = meta;
    });
    if (!interactiveObjects.includes(obj)) interactiveObjects.push(obj);
  }

  // =========================================================================
  // 1. FULL-SCREEN 0F SUNLIT MEADOW, ROLLING HILLS & WOODLAND CAMP (y = 0)
  // =========================================================================
  const surfaceGroup = new THREE.Group();

  // Vast meadow ground stretching x: -85..+85, z: -55..+0.25 (sliced cleanly at front cutaway plane!)
  const meadowW = 170;
  const meadowD = 56;
  const meadowGeo = new THREE.PlaneGeometry(meadowW, meadowD, 48, 22);
  meadowGeo.rotateX(-Math.PI / 2);
  const posAttr = meadowGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i) - meadowD * 0.5 + 0.25;
    posAttr.setZ(i, z);
    // Flat camp clearing along front (z > -7), gentle rolling Ghibli hills receding behind!
    let h = 0;
    if (z < -6.5) {
      const t = Math.min(1, (-6.5 - z) / 26);
      const smooth = t * t * (3 - 2 * t);
      h = smooth * (4.8 + Math.sin(x * 0.09) * 2.4 + Math.cos(x * 0.17 + z * 0.1) * 1.6);
    }
    posAttr.setY(i, h);
  }
  meadowGeo.computeVertexNormals();
  const meadowMesh = new THREE.Mesh(meadowGeo, mats.dioramaGrass);
  meadowMesh.receiveShadow = true;
  surfaceGroup.add(meadowMesh);

  // Front grass lip along the top of the geological cutaway (left & right of the wellhead entry!)
  const lipMat = mats.dioramaGrass;
  const lipLeft = new THREE.Mesh(new THREE.BoxGeometry(82, SURFACE_THICKNESS + 0.08, 1.2), lipMat);
  lipLeft.position.set(-43.7, -SURFACE_THICKNESS * 0.5, -0.2);
  const lipRight = new THREE.Mesh(new THREE.BoxGeometry(82, SURFACE_THICKNESS + 0.08, 1.2), lipMat);
  lipRight.position.set(43.7, -SURFACE_THICKNESS * 0.5, -0.2);
  // Warm timber shaft lintel framing the 0F wellhead entrance cleanly (closes sky sliver!)
  const wellLintel = new THREE.Mesh(new THREE.BoxGeometry(CELL_W + 0.2, SURFACE_THICKNESS + 0.1, 1.35), mats.woodDark);
  wellLintel.position.set(0, -SURFACE_THICKNESS * 0.5, -0.22);
  const wellTrim = new THREE.Mesh(new THREE.BoxGeometry(CELL_W + 0.4, 0.16, 1.5), mats.woodWarm);
  wellTrim.position.set(0, -0.02, -0.18);
  surfaceGroup.add(
    setShadows(lipLeft, false, true),
    setShadows(lipRight, false, true),
    setShadows(wellLintel, true, true),
    setShadows(wellTrim, true, true)
  );

  // Woodland Pine & Broadleaf Trees spanning far across the full screen width (x: -44 .. +44)
  const randT = seeded(77);
  for (let i = 0; i < 34; i++) {
    const tx = -42 + (i / 33) * 84 + (randT() - 0.5) * 1.8;
    const tz = -4.2 - randT() * 14.5;
    if (Math.abs(tx) < 15 && tz > -6.8) continue; // keep front camp landmarks unobstructed!
    const tr = new THREE.Group();
    const sc = 0.85 + randT() * 0.72;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.6, 6), mats.bark);
    trunk.position.y = 0.8;
    tr.add(trunk);
    if (i % 2 === 0) {
      for (let k = 0; k < 3; k++) {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(1.22 - k * 0.26, 1.45, 7),
          k === 2 ? mats.foliageLight : mats.foliageDeep
        );
        cone.position.y = 1.7 + k * 0.9;
        tr.add(cone);
      }
    } else {
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.22, 1), mats.foliageMid);
      crown.scale.set(1.12, 0.88, 1.05);
      crown.position.y = 2.25;
      tr.add(crown);
    }
    const hillLift = tz < -6.5 ? Math.min(1, (-6.5 - tz) / 26) * 2.5 : 0;
    tr.position.set(tx, hillLift, tz);
    tr.scale.setScalar(sc);
    surfaceGroup.add(setShadows(tr, true, true));
  }

  // Fluffy Ghibli Clouds drifting high across the sunny sky
  const clouds = [];
  for (const [cx, cy, cz, sc] of [[-18, 8.8, -14, 1.5], [16, 9.6, -16, 1.7], [-2, 11.4, -22, 2.0], [34, 8.2, -18, 1.4]]) {
    const cl = new THREE.Group();
    for (const [ox, oy, r] of [[-1.1, 0, 1.05], [0, 0.35, 1.4], [1.15, -0.05, 0.98]]) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mats.cloudSoft);
      puff.scale.set(1.25, 0.7, 0.9);
      puff.position.set(ox, oy, 0);
      cl.add(puff);
    }
    cl.position.set(cx, cy, cz);
    cl.scale.setScalar(sc);
    surfaceGroup.add(cl);
    clouds.push({ node: cl, baseX: cx, ph: cx * 0.2 });
  }

  // Interactive 0F Surface Landmarks!
  const wellhead = createWellhead(mats);
  wellhead.position.set(0, 0, -1.6);
  surfaceGroup.add(wellhead);

  const motherTree = createSunMotherTree(mats);
  motherTree.position.set(-7.2, 0, -2.6);
  surfaceGroup.add(motherTree);
  makeInteractive(motherTree, { kind: 'sun_tree' });

  const pickForge = createPickaxeForge(mats);
  pickForge.position.set(-13.2, 0, -2.2);
  surfaceGroup.add(pickForge);
  makeInteractive(pickForge, { kind: 'forge' });

  const curioShop = createCurioShop(mats);
  curioShop.position.set(7.6, 0, -2.5);
  curioShop.rotation.y = -0.22;
  surfaceGroup.add(curioShop);
  makeInteractive(curioShop, { kind: 'order_shop' });

  const campfire = createCampfire(mats);
  campfire.group.position.set(3.6, 0, -1.6);
  surfaceGroup.add(campfire.group);

  root.add(surfaceGroup);

  // =========================================================================
  // 2. EDGE-TO-EDGE STRATIFIED UNDERGROUND EARTH WINGS & DEEP BEDROCK SKIRT
  //    (Guarantees 100% FULL-SCREEN coverage with ZERO floating edges!)
  // =========================================================================
  const skirtGroup = new THREE.Group();
  const playableHalfW = ((GRID_MAX_COL - GRID_MIN_COL + 1) * CELL_W) * 0.5; // 24.3
  const wingW = 64;

  for (let r = 1; r <= GRID_ROWS; r++) {
    const st = STRATA_BY_ROW[r];
    const cy = -(SURFACE_THICKNESS + (r - 0.5) * CELL_H);
    const bandMat = new THREE.MeshStandardMaterial({
      color: st.rockColor,
      roughness: 0.94,
      metalness: 0.0,
      flatShading: true,
    });
    const wingGeo = new THREE.BoxGeometry(wingW, CELL_H + 0.04, CAVE_DEPTH + 0.6);
    const leftWing = new THREE.Mesh(wingGeo, bandMat);
    leftWing.position.set(-(playableHalfW + wingW * 0.5), cy, -CAVE_DEPTH * 0.5 + 0.25);
    const rightWing = new THREE.Mesh(wingGeo, bandMat);
    rightWing.position.set(playableHalfW + wingW * 0.5, cy, -CAVE_DEPTH * 0.5 + 0.25);
    skirtGroup.add(leftWing, rightWing);
  }

  // Deep solid bedrock floor extending far below Row 5 so dragging down NEVER reveals empty void
  const bottomY = -(SURFACE_THICKNESS + GRID_ROWS * CELL_H);
  const deepBedrock = new THREE.Mesh(
    new THREE.BoxGeometry(180, 42, CAVE_DEPTH + 1.0),
    mats.strataBedrock
  );
  deepBedrock.position.set(0, bottomY - 21, -CAVE_DEPTH * 0.5 + 0.25);
  skirtGroup.add(deepBedrock);

  // Warm geothermal ember crevices peeking far down in the bedrock
  for (let i = -5; i <= 5; i++) {
    const emb = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), mats.emberCrevice);
    emb.scale.set(2.2, 0.35, 0.5);
    emb.position.set(i * 4.8 + (i % 2) * 1.1, bottomY - 2.4 - Math.abs(i % 3) * 1.2, 0.32);
    skirtGroup.add(emb);
  }

  root.add(skirtGroup);

  // =========================================================================
  // 3. 45 INTERACTIVE 3D DIGGABLE GRID CELLS (SOLID ROCK <-> CARVED 3D CAVE!)
  // =========================================================================
  const gridGroup = new THREE.Group();
  const cellNodes = new Map();
  const rockGeo = new THREE.BoxGeometry(CELL_W + 0.04, CELL_H + 0.04, CAVE_DEPTH + 0.45);
  const backWallGeo = new THREE.PlaneGeometry(CELL_W + 0.06, CELL_H + 0.06);
  const sideWallGeo = new THREE.PlaneGeometry(CAVE_DEPTH + 0.1, CELL_H + 0.06);
  const floorGeo = new THREE.BoxGeometry(CELL_W + 0.06, 0.24, CAVE_DEPTH + 0.1);
  const ceilGeo = new THREE.BoxGeometry(CELL_W + 0.06, 0.22, CAVE_DEPTH + 0.1);

  // Shared chisel-outline cue geometry for reachable solid cells
  const cueOutlineGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(CELL_W - 0.35, CELL_H - 0.35, 0.12));

  function buildCellNode(cell) {
    const key = cellKey(cell.row, cell.col);
    const strata = STRATA_BY_ROW[cell.row];
    const center = cellToWorldCenter(cell.row, cell.col);

    const group = new THREE.Group();
    group.position.set(center.x, center.y, 0);

    // ---- A. SOLID EARTH / ROCK BLOCK (shown when state === 'solid') ----
    const solidGroup = new THREE.Group();
    const rockMat = new THREE.MeshStandardMaterial({
      color: strata.rockColor,
      roughness: 0.93,
      metalness: 0.02,
      flatShading: true,
    });
    const rockMesh = new THREE.Mesh(rockGeo, rockMat);
    rockMesh.position.z = -CAVE_DEPTH * 0.5 + 0.24;
    rockMesh.receiveShadow = true;
    solidGroup.add(rockMesh);

    // Subtle organic beveled relief bumps on the front face so it looks handcrafted Low-Poly, not flat boxes!
    const bumpMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(strata.rockColor).multiplyScalar(0.92),
      roughness: 0.94,
      flatShading: true,
    });
    const bump = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), bumpMat);
    const sRand = seeded(cell.row * 97 + (cell.col + 10) * 31);
    bump.scale.set(1.6, 0.85, 0.28);
    bump.position.set((sRand() - 0.5) * 2.4, (sRand() - 0.5) * 1.6, 0.38);
    bump.rotation.z = sRand() * 3;
    solidGroup.add(bump);

    // Embedded 3D buried treasure / vein clue peeking out of the front cutaway rock face!
    let veinGroup = null;
    if (cell.vein) {
      veinGroup = createVeinClue(cell.vein, mats);
      veinGroup.position.z = 0.42;
      solidGroup.add(veinGroup);
    }

    // Reachable chisel outline frame (glows gently when adjacent to a dug cave!)
    const cueMat = new THREE.LineBasicMaterial({
      color: cell.row >= 4 ? 0x8ef2ff : 0xffe094,
      transparent: true,
      opacity: 0.0,
    });
    const digCue = new THREE.LineSegments(cueOutlineGeo, cueMat);
    digCue.position.z = 0.56;
    solidGroup.add(digCue);

    // Subtle 3D HP progress bar shown once player starts chipping this block!
    const hpBg = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.28),
      new THREE.MeshBasicMaterial({ color: 0x162220, transparent: true, opacity: 0.85 })
    );
    hpBg.position.set(0, -1.65, 0.58);
    const hpFill = new THREE.Mesh(
      new THREE.PlaneGeometry(3.04, 0.16),
      new THREE.MeshBasicMaterial({ color: 0xffd274 })
    );
    hpFill.position.set(0, -1.65, 0.6);
    hpBg.visible = false;
    hpFill.visible = false;
    solidGroup.add(hpBg, hpFill);

    makeInteractive(solidGroup, { kind: 'cell_solid', key, row: cell.row, col: cell.col });
    group.add(solidGroup);

    // ---- B. CARVED 3D CAVE CHAMBER (shown when state === 'dug') ----
    const caveGroup = new THREE.Group();

    const backWallMat = new THREE.MeshStandardMaterial({
      color: strata.wallColor,
      roughness: 0.93,
      metalness: 0.0,
      flatShading: true,
    });
    const backWall = new THREE.Mesh(backWallGeo, backWallMat);
    backWall.position.z = -CAVE_DEPTH;
    backWall.receiveShadow = true;
    caveGroup.add(backWall);

    // Floor slab (for River Row 4, lush cerulean water flows right across the cave floor!)
    const floorMat = strata.isRiverRow
      ? mats.riverWater
      : new THREE.MeshStandardMaterial({ color: strata.floorColor, roughness: 0.91, flatShading: true });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.set(0, -CELL_H * 0.5 + 0.12, -CAVE_DEPTH * 0.5);
    floorMesh.receiveShadow = true;
    caveGroup.add(floorMesh);

    if (strata.isRiverRow) {
      // Wooden river boardwalk planks so residents & facilities stand dry above the glowing cerulean water!
      const walk = new THREE.Mesh(new THREE.BoxGeometry(CELL_W, 0.12, 1.9), mats.woodWarm);
      walk.position.set(0, -CELL_H * 0.5 + 0.34, -CAVE_DEPTH * 0.62);
      caveGroup.add(walk);
    }

    // Ceiling rock beam
    const ceilMesh = new THREE.Mesh(ceilGeo, backWallMat);
    ceilMesh.position.set(0, CELL_H * 0.5 - 0.1, -CAVE_DEPTH * 0.5);
    caveGroup.add(ceilMesh);

    // Interior side walls (automatically HIDDEN when horizontally neighboring cell is also DUG -> seamless halls!)
    const leftWall = new THREE.Mesh(sideWallGeo, backWallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-CELL_W * 0.5 + 0.04, 0, -CAVE_DEPTH * 0.5);
    const rightWall = new THREE.Mesh(sideWallGeo, backWallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(CELL_W * 0.5 - 0.04, 0, -CAVE_DEPTH * 0.5);
    caveGroup.add(leftWall, rightWall);

    // Subtle timber archway post shown where two dug rooms merge horizontally!
    const archPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, CELL_H - 0.2, 6), mats.woodDark);
    archPostL.position.set(-CELL_W * 0.5 + 0.16, 0, -0.45);
    archPostL.visible = false;
    caveGroup.add(archPostL);

    // Biome Ceiling Decorations (dangling Mother Tree roots in Rows 1-2, glowing ice stalactites in Rows 3-5!)
    if (cell.row <= 2) {
      const rootDangle = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.05, 5), mats.rootWood);
      rootDangle.rotation.x = Math.PI;
      rootDangle.position.set(-1.7, CELL_H * 0.5 - 0.62, -1.6);
      caveGroup.add(rootDangle);
    } else {
      const stal = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.15, 5), mats.crystalIce);
      stal.rotation.x = Math.PI;
      stal.position.set(1.75, CELL_H * 0.5 - 0.66, -1.5);
      caveGroup.add(stal);
    }

    // Automatic Wooden Ladder (shown whenever connected vertically to dug cell above or 0F entry!)
    const ladder = new THREE.Group();
    ladder.position.set(0, 0, -CAVE_DEPTH + 0.42);
    for (const rx of [-0.32, 0.32]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, CELL_H + 0.1, 5), mats.woodWarm);
      rail.position.x = rx;
      ladder.add(rail);
    }
    for (let k = 0; k < 6; k++) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.08), mats.woodPale);
      rung.position.y = -CELL_H * 0.42 + (k / 5) * (CELL_H * 0.84);
      ladder.add(rung);
    }
    ladder.visible = false;
    caveGroup.add(ladder);

    // Interactive Hanging Cave Lantern (click to switch ON/OFF and brighten the cave!)
    const isCyanLamp = cell.row >= 4;
    const lampGroup = new THREE.Group();
    lampGroup.position.set(1.65, CELL_H * 0.5 - 0.85, -1.15);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 5), mats.ironDark);
    cord.position.y = 0.42;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.2, 6), mats.ironDark);
    cap.position.y = 0.14;
    const bulbMat = mats.lampUnlit.clone();
    const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), bulbMat);
    bulb.scale.set(0.92, 1.25, 0.92);
    bulb.position.y = -0.1;
    const lampCueMat = new THREE.MeshBasicMaterial({
      color: isCyanLamp ? 0x8ef2ff : 0xffd27a,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const lampCue = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.52, 18), lampCueMat);
    lampCue.position.y = -0.1;
    const lampHit = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
    lampGroup.add(cord, cap, bulb, lampCue, lampHit);
    makeInteractive(lampGroup, { kind: 'room_lamp', key, row: cell.row, col: cell.col });
    caveGroup.add(lampGroup);

    // Facility mount inside the carved chamber
    const facilityMount = new THREE.Group();
    facilityMount.position.set(-0.2, -CELL_H * 0.5 + (strata.isRiverRow ? 0.36 : 0.24), -CAVE_DEPTH * 0.52);
    caveGroup.add(facilityMount);

    // Cave room click plane (to inspect/build inside this carved room!)
    const roomHit = new THREE.Mesh(
      new THREE.PlaneGeometry(CELL_W - 0.5, CELL_H - 0.6),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    roomHit.position.set(0, -0.2, -CAVE_DEPTH + 0.12);
    roomHit.userData.interactive = { kind: 'cell_dug', key, row: cell.row, col: cell.col };
    caveGroup.add(roomHit);
    interactiveObjects.push(roomHit);

    group.add(caveGroup);
    gridGroup.add(group);

    cellNodes.set(key, {
      key,
      row: cell.row,
      col: cell.col,
      strata,
      center,
      group,
      solidGroup,
      caveGroup,
      rockMat,
      backWallMat,
      leftWall,
      rightWall,
      archPostL,
      ladder,
      digCue,
      cueMat,
      hpBg,
      hpFill,
      lampGroup,
      bulbMat,
      lampCue,
      lampCueMat,
      isCyanLamp,
      facilityMount,
      facilityMesh: null,
      facilityType: null,
      shakeTimer: 0,
      litAmount: cell.lit ? 1 : 0,
    });
  }

  for (const cell of Object.values(initialCells)) {
    buildCellNode(cell);
  }
  root.add(gridGroup);

  // =========================================================================
  // 4. POOLED 3D FLYING ROCK DEBRIS PARTICLES (JUICY DIGGING SHATTER!)
  // =========================================================================
  const debrisPool = [];
  const debrisGeo = new THREE.DodecahedronGeometry(0.24, 0);
  for (let i = 0; i < 42; i++) {
    const m = new THREE.Mesh(
      debrisGeo,
      new THREE.MeshStandardMaterial({ color: 0x7b5a42, roughness: 0.92, flatShading: true })
    );
    m.visible = false;
    root.add(m);
    debrisPool.push({ mesh: m, vel: new THREE.Vector3(), life: 0, maxLife: 0.7 });
  }
  let debrisCursor = 0;

  function spawnRockDebris(worldX, worldY, colorHex, count = 10) {
    for (let i = 0; i < count; i++) {
      const d = debrisPool[debrisCursor % debrisPool.length];
      debrisCursor += 1;
      d.mesh.material.color.setHex(colorHex);
      d.mesh.position.set(
        worldX + (Math.random() - 0.5) * 2.4,
        worldY + (Math.random() - 0.5) * 1.8,
        0.55 + Math.random() * 0.4
      );
      d.mesh.scale.setScalar(0.55 + Math.random() * 0.95);
      d.vel.set((Math.random() - 0.5) * 7.5, 2.5 + Math.random() * 5.2, 2.2 + Math.random() * 3.8);
      d.life = 0.55 + Math.random() * 0.35;
      d.maxLife = d.life;
      d.mesh.visible = true;
    }
  }

  // =========================================================================
  // 5. REUSABLE 6-LIGHT DYNAMIC POINTLIGHT POOL (ZERO SHADER RECOMPILES!)
  // =========================================================================
  const lightPool = [];
  for (let i = 0; i < 6; i++) {
    const pl = new THREE.PointLight(0xffc268, 0, 22, 1.25);
    pl.position.set(0, -10, -1.2);
    root.add(pl);
    lightPool.push({ light: pl, targetIntensity: 0, targetPos: new THREE.Vector3(0, -10, -1.2), targetColor: new THREE.Color(0xffc268) });
  }

  // Subtle floating dust / crystal motes across the cross-section
  const glowTex = createSoftGlowTexture();
  const moteCount = 70;
  const mPos = new Float32Array(moteCount * 3);
  const mCol = new Float32Array(moteCount * 3);
  const cWarm = new THREE.Color(0xfff0be);
  const cIce = new THREE.Color(0x9cf2ff);
  for (let i = 0; i < moteCount; i++) {
    mPos[i * 3] = (Math.random() - 0.5) * 44;
    mPos[i * 3 + 1] = 6 - Math.random() * 30;
    mPos[i * 3 + 2] = -0.5 - Math.random() * 3.5;
    const c = mPos[i * 3 + 1] < -14 ? cIce : cWarm;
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
      size: 0.36,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  root.add(motes);

  // =========================================================================
  // 6. SYNC CELLS STATE -> 3D MESHES (WALL MERGING, LADDERS, FACILITIES!)
  // =========================================================================
  function isCellReachable(cells, row, col) {
    const cell = cells[cellKey(row, col)];
    if (!cell || cell.state !== 'solid') return false;
    const neighbors = [
      cells[cellKey(row - 1, col)],
      cells[cellKey(row + 1, col)],
      cells[cellKey(row, col - 1)],
      cells[cellKey(row, col + 1)],
    ];
    return neighbors.some((n) => n && n.state === 'dug');
  }

  function syncGrid(cells, selectedKey, hoveredKey) {
    for (const [key, node] of cellNodes.entries()) {
      const cell = cells[key];
      const isDug = cell.state === 'dug';

      node.solidGroup.visible = !isDug;
      node.caveGroup.visible = isDug;

      if (!isDug) {
        const reach = isCellReachable(cells, cell.row, cell.col);
        node.digCue.visible = reach;
        const isHov = hoveredKey === key;
        const isSel = selectedKey === key;
        node.cueMat.opacity = reach ? (isHov || isSel ? 0.95 : 0.46) : 0;

        const damaged = cell.hp < cell.maxHp && cell.hp > 0;
        node.hpBg.visible = damaged;
        node.hpFill.visible = damaged;
        if (damaged) {
          const pct = Math.max(0.08, cell.hp / cell.maxHp);
          node.hpFill.scale.x = pct;
          node.hpFill.position.x = -1.52 * (1 - pct);
        }
      } else {
        // Seamless horizontal wall merging!
        const leftNeighbor = cells[cellKey(cell.row, cell.col - 1)];
        const rightNeighbor = cells[cellKey(cell.row, cell.col + 1)];
        const upNeighbor = cells[cellKey(cell.row - 1, cell.col)];
        const downNeighbor = cells[cellKey(cell.row + 1, cell.col)];

        const leftDug = Boolean(leftNeighbor && leftNeighbor.state === 'dug');
        const rightDug = Boolean(rightNeighbor && rightNeighbor.state === 'dug');
        node.leftWall.visible = !leftDug;
        node.rightWall.visible = !rightDug;
        node.archPostL.visible = leftDug;

        // Automatic vertical climbing ladder whenever connected to dug cell above/below OR 0F wellhead!
        const hasUpper = (cell.row === 1 && cell.col === 0) || Boolean(upNeighbor && upNeighbor.state === 'dug');
        const hasLower = Boolean(downNeighbor && downNeighbor.state === 'dug');
        node.ladder.visible = hasUpper || hasLower;

        // Mount or update room facility
        if (cell.facility !== node.facilityType) {
          if (node.facilityMesh) {
            node.facilityMount.remove(node.facilityMesh);
            node.facilityMesh = null;
          }
          node.facilityType = cell.facility;
          if (cell.facility) {
            const fm = createCaveFacilityMesh(cell.facility, mats);
            node.facilityMesh = fm;
            node.facilityMount.add(fm);
          }
        }
      }
    }
  }

  function triggerBlockShake(key) {
    const node = cellNodes.get(key);
    if (node) node.shakeTimer = 0.22;
  }

  const colDim = new THREE.Color();
  const colLitWarm = new THREE.Color(0x927858);
  const colLitCyan = new THREE.Color(0x478294);
  const colBulbOff = new THREE.Color(0x4f6166);
  const colEmOff = new THREE.Color(0x283a3f);
  const colBulbAmber = new THREE.Color(0xfff2cc);
  const colEmAmber = new THREE.Color(0xffb84d);
  const colBulbCyan = new THREE.Color(0xe6feff);
  const colEmCyan = new THREE.Color(0x64e6ff);

  function update(elapsed, dt, cells, cameraTarget) {
    if (motherTree.userData.update) motherTree.userData.update(elapsed);
    if (campfire.update) campfire.update(elapsed);

    for (const cl of clouds) {
      cl.node.position.x = cl.baseX + Math.sin(elapsed * 0.14 + cl.ph) * 2.2;
    }

    // Collect currently lit dug cells sorted by proximity to camera target for our 6-PointLight pool
    const litCandidates = [];

    for (const [key, node] of cellNodes.entries()) {
      const cell = cells[key];
      if (!cell) continue;

      if (node.shakeTimer > 0) {
        node.shakeTimer = Math.max(0, node.shakeTimer - dt);
        const amp = (node.shakeTimer / 0.22) * 0.18;
        node.solidGroup.position.set(
          Math.sin(elapsed * 62) * amp,
          Math.cos(elapsed * 54) * amp * 0.7,
          0
        );
      } else {
        node.solidGroup.position.set(0, 0, 0);
      }

      if (cell.state === 'dug') {
        const targetLit = cell.lit ? 1 : 0;
        node.litAmount = THREE.MathUtils.lerp(node.litAmount, targetLit, Math.min(1, dt * 6));

        // Dramatically brighten carved cave backwall & lantern bulb when lit!
        colDim.setHex(node.strata.wallColor).multiplyScalar(0.58);
        const litTarget = node.isCyanLamp ? colLitCyan : colLitWarm;
        node.backWallMat.color.copy(colDim).lerp(litTarget, node.litAmount);

        node.bulbMat.color.copy(colBulbOff).lerp(node.isCyanLamp ? colBulbCyan : colBulbAmber, node.litAmount);
        node.bulbMat.emissive.copy(colEmOff).lerp(node.isCyanLamp ? colEmCyan : colEmAmber, node.litAmount);
        node.bulbMat.emissiveIntensity = THREE.MathUtils.lerp(0.35, 2.75, node.litAmount);

        node.lampCue.visible = !cell.lit;
        if (!cell.lit) {
          const pulse = 0.85 + 0.26 * Math.sin(elapsed * 3.4 + node.col);
          node.lampCue.scale.setScalar(pulse);
          node.lampCueMat.opacity = 0.45 + 0.35 * Math.sin(elapsed * 3.4 + node.col);
        }
        node.lampGroup.rotation.z = Math.sin(elapsed * 1.4 + node.col) * 0.04;

        if (node.facilityMesh && node.facilityMesh.userData.update) {
          node.facilityMesh.userData.update(elapsed, dt);
        }

        if (cell.lit) {
          const distSq =
            Math.pow(node.center.x - cameraTarget.x, 2) +
            Math.pow(node.center.y - cameraTarget.y, 2);
          litCandidates.push({ node, distSq });
        }
      }
    }

    // Assign the 6 reusable PointLights cleanly to the closest lit cave chambers!
    litCandidates.sort((a, b) => a.distSq - b.distSq);
    for (let i = 0; i < lightPool.length; i++) {
      const slot = lightPool[i];
      const cand = litCandidates[i];
      if (cand) {
        slot.targetPos.set(cand.node.center.x, cand.node.center.y + 0.6, -1.4);
        slot.targetIntensity = cand.node.isCyanLamp ? 26 : 28;
        slot.targetColor.setHex(cand.node.isCyanLamp ? 0x7ceeff : 0xffc268);
      } else {
        slot.targetIntensity = 0;
      }
      slot.light.position.lerp(slot.targetPos, Math.min(1, dt * 8));
      slot.light.intensity = THREE.MathUtils.lerp(slot.light.intensity, slot.targetIntensity, Math.min(1, dt * 6));
      slot.light.color.lerp(slot.targetColor, Math.min(1, dt * 6));
    }

    // Update flying 3D rock debris physics
    for (const d of debrisPool) {
      if (d.life <= 0) continue;
      d.life -= dt;
      if (d.life <= 0) {
        d.mesh.visible = false;
        continue;
      }
      d.vel.y -= 16 * dt;
      d.mesh.position.addScaledVector(d.vel, dt);
      d.mesh.rotation.x += 7 * dt;
      d.mesh.rotation.y += 5 * dt;
      d.mesh.scale.setScalar((d.life / d.maxLife) * 0.9);
    }

    // Gentle sparkle drift
    const pa = mGeo.attributes.position;
    for (let i = 0; i < moteCount; i++) {
      let y = pa.getY(i) + 0.22 * dt;
      if (y > 7) y = -23;
      pa.setY(i, y);
    }
    pa.needsUpdate = true;
  }

  return {
    root,
    interactiveObjects,
    cellNodes,
    syncGrid,
    isCellReachable,
    spawnRockDebris,
    triggerBlockShake,
    update,
  };
}
