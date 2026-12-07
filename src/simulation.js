import * as THREE from 'three';
import {
  BUILD_PLOTS,
  BUILDINGS,
  CAMPFIRE_POS,
  ELEVATOR_CYCLE_SECONDS,
  INITIAL_STATE,
  INITIAL_STRUCTURES,
  SHAFT_POS,
  SHAFT_UPGRADES,
  STORAGE_KEY,
} from './config.js';
import { createPlotRingTexture } from './textures.js';
import { createCampCabin, createCurioShop, createLumberCamp } from './models/surface.js';
import { createMossHollow, createMushroomBed, createRootCollector } from './models/cavern.js';
import {
  animateResident,
  createShroomkin,
  createSurfaceArtisan,
  createSurfaceTraveler,
} from './models/characters.js';
import { animateCritter, createGlowSnail, createMossBeetle } from './models/critters.js';

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function smoothstep(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

function cloneDefaultState() {
  const plots = {};
  for (const s of INITIAL_STRUCTURES) {
    plots[s.slotId] = {
      slotId: s.slotId,
      layer: s.layer,
      type: s.type,
      level: s.level || 1,
      fixed: true,
    };
  }
  for (const p of BUILD_PLOTS) {
    if (p.starterType) {
      plots[p.slotId] = {
        slotId: p.slotId,
        layer: p.layer,
        type: p.starterType,
        level: 1,
        fixed: false,
      };
    }
  }
  return {
    resources: { ...INITIAL_STATE.resources },
    shaftLevel: INITIAL_STATE.shaftLevel,
    unlockedLayers: [...INITIAL_STATE.unlockedLayers],
    elevatorPending: { ...INITIAL_STATE.elevatorPending },
    plots,
    manualHarvests: 0,
    visitedCavern: false,
  };
}

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneDefaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.resources || !parsed.plots) {
      return cloneDefaultState();
    }
    const base = cloneDefaultState();
    return {
      resources: { ...base.resources, ...parsed.resources },
      shaftLevel: Math.max(1, Math.min(3, parsed.shaftLevel || 1)),
      unlockedLayers: Array.isArray(parsed.unlockedLayers) ? parsed.unlockedLayers : [...base.unlockedLayers],
      elevatorPending: { ...base.elevatorPending, ...(parsed.elevatorPending || {}) },
      plots: { ...parsed.plots },
      manualHarvests: parsed.manualHarvests || 0,
      visitedCavern: Boolean(parsed.visitedCavern),
    };
  } catch {
    return cloneDefaultState();
  }
}

export function createSimulation({ mats, layerRegistry, shaft, onStateChange, onFloatingText }) {
  const state = loadSavedState();

  // Ensure saved unlocked layers are active in registry & shaft visuals match saved level
  for (const id of state.unlockedLayers) {
    layerRegistry.unlockLayer(id);
  }
  shaft.setUpgradeLevel(state.shaftLevel || 1, false);

  const interactiveByLayer = new Map(); // layerId -> Array<Object3D>
  const plotRecords = new Map();
  const residents = [];
  const travelers = [];
  const critters = [];

  const ringTexSurface = createPlotRingTexture('255, 244, 214');
  const ringTexCavern = createPlotRingTexture('164, 238, 212');

  function addInteractive(layerId, obj, meta) {
    obj.traverse((c) => {
      if (c.isMesh) c.userData.interactive = meta;
    });
    if (!interactiveByLayer.has(layerId)) interactiveByLayer.set(layerId, []);
    interactiveByLayer.get(layerId).push(obj);
  }

  // Register Central Shaft click targets for every layer
  for (const layer of layerRegistry.getAllLayers()) {
    const shObj = shaft.getInteractiveForLayer(layer.id);
    if (shObj) {
      if (!interactiveByLayer.has(layer.id)) interactiveByLayer.set(layer.id, []);
      interactiveByLayer.get(layer.id).push(shObj);
    }
  }

  function createBuildingMesh(type) {
    switch (type) {
      case 'lumber_camp':
        return createLumberCamp(mats);
      case 'curio_shop':
        return createCurioShop(mats);
      case 'camp_cabin':
        return createCampCabin(mats);
      case 'mushroom_bed':
        return createMushroomBed(mats);
      case 'root_collector':
        return createRootCollector(mats);
      case 'moss_hollow':
        return createMossHollow(mats);
      default:
        return new THREE.Group();
    }
  }

  function createEmptyPlotVisual(def) {
    const group = new THREE.Group();
    group.position.set(def.x, 0, def.z);
    group.rotation.y = def.rotY || 0;

    const emptyDecor = new THREE.Group();

    const padMat = def.layer === 0 ? mats.plotSoil : mats.plotSoilCavern;
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(def.radius * 0.78, def.radius * 0.88, 0.09, 10), padMat);
    pad.position.y = 0.045;
    pad.receiveShadow = true;
    emptyDecor.add(pad);

    const flagMat = def.layer === 0 ? mats.cobbleStone : mats.cavernRockMid;
    for (const [fx, fz, fr] of [[-0.42, 0.25, 0.36], [0.36, -0.3, 0.32], [0.08, 0.45, 0.28]]) {
      const flag = new THREE.Mesh(new THREE.CylinderGeometry(fr, fr * 1.08, 0.05, 6), flagMat);
      flag.position.set(fx, 0.09, fz);
      flag.rotation.y = fx * 2.1;
      flag.receiveShadow = true;
      emptyDecor.add(flag);
    }

    const stoneMatA = def.layer === 0 ? mats.pebbleLight : mats.cavernRockMid;
    const stoneMatB = def.layer === 0 ? mats.cobbleWarm : mats.cavernMoss;
    const stoneCount = 11;
    for (let i = 0; i < stoneCount; i++) {
      const a = (i / stoneCount) * Math.PI * 2 + def.x * 0.13;
      const jitterR = def.radius * (0.82 + ((i * 7) % 5) * 0.025);
      const s = 0.15 + ((i * 11) % 5) * 0.028;
      const pebble = new THREE.Mesh(
        new THREE.DodecahedronGeometry(s, 0),
        i % 3 === 0 ? stoneMatB : stoneMatA
      );
      pebble.scale.set(1.22, 0.56, 1.02);
      pebble.position.set(Math.cos(a) * jitterR, s * 0.36 + 0.02, Math.sin(a) * jitterR);
      pebble.rotation.set(i * 0.5, a, i * 0.3);
      pebble.receiveShadow = true;
      pebble.castShadow = true;
      emptyDecor.add(pebble);
    }

    const signGroup = new THREE.Group();
    signGroup.position.set(def.radius * 0.66, 0.06, def.radius * 0.56);
    signGroup.rotation.y = -0.35;

    const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.78, 6), mats.woodDark);
    stake.position.y = 0.39;
    stake.castShadow = true;
    signGroup.add(stake);

    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.32, 0.065), mats.woodPale);
    plank.position.set(0.02, 0.62, 0.02);
    plank.rotation.z = 0.07;
    plank.castShadow = true;
    signGroup.add(plank);

    if (def.layer < 0) {
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), mats.lanternGlow);
      bead.position.set(0, 0.84, 0);
      signGroup.add(bead);
    }
    emptyDecor.add(signGroup);

    const ringMat = new THREE.MeshBasicMaterial({
      map: def.layer === 0 ? ringTexSurface : ringTexCavern,
      transparent: true,
      opacity: def.layer === 0 ? 0.52 : 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const ringMesh = new THREE.Mesh(new THREE.PlaneGeometry(def.radius * 2.25, def.radius * 2.25), ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.14;
    ringMesh.renderOrder = 3;
    emptyDecor.add(ringMesh);

    group.add(emptyDecor);

    const hitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(def.radius * 1.05, def.radius * 1.05, 1.5, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 0.75;
    group.add(hitMesh);

    const layerRec = layerRegistry.getLayer(def.layer);
    if (layerRec) layerRec.contentGroup.add(group);

    addInteractive(def.layer, group, { kind: 'slot', slotId: def.slotId, layer: def.layer });

    return { group, emptyDecor, ringMesh, ringMat, signGroup };
  }

  function mountBuildingOnRecord(rec, type, animateSpawn = false) {
    if (rec.buildingGroup) {
      rec.padGroup.remove(rec.buildingGroup);
      rec.buildingGroup = null;
    }
    const mesh = createBuildingMesh(type);
    mesh.position.y = 0.02;
    rec.padGroup.add(mesh);
    rec.buildingGroup = mesh;
    if (rec.emptyDecor) rec.emptyDecor.visible = false;

    addInteractive(rec.def.layer, mesh, { kind: 'slot', slotId: rec.def.slotId, layer: rec.def.layer });

    if (animateSpawn) {
      mesh.scale.setScalar(0.01);
      rec.spawnAnim = { elapsed: 0, duration: 0.52 };
    } else {
      mesh.scale.setScalar(1);
      rec.spawnAnim = null;
    }
  }

  for (const s of INITIAL_STRUCTURES) {
    const padGroup = new THREE.Group();
    padGroup.position.set(s.x, 0, s.z);
    padGroup.rotation.y = s.rotY || 0;
    const layerRec = layerRegistry.getLayer(s.layer);
    if (layerRec) layerRec.contentGroup.add(padGroup);

    const rec = {
      def: { ...s, radius: 2.3 },
      padGroup,
      emptyDecor: null,
      ringMesh: null,
      ringMat: null,
      signGroup: null,
      buildingGroup: null,
      spawnAnim: null,
      bounceAnim: null,
    };
    plotRecords.set(s.slotId, rec);
    const saved = state.plots[s.slotId];
    if (saved) mountBuildingOnRecord(rec, saved.type, false);
  }

  for (const p of BUILD_PLOTS) {
    const visual = createEmptyPlotVisual(p);
    const rec = {
      def: p,
      padGroup: visual.group,
      emptyDecor: visual.emptyDecor,
      ringMesh: visual.ringMesh,
      ringMat: visual.ringMat,
      signGroup: visual.signGroup,
      buildingGroup: null,
      spawnAnim: null,
      bounceAnim: null,
    };
    plotRecords.set(p.slotId, rec);
    const saved = state.plots[p.slotId];
    if (saved) mountBuildingOnRecord(rec, saved.type, false);
  }

  function getLayerSlotsOfTypes(layerId, types) {
    const list = [];
    for (const [slotId, data] of Object.entries(state.plots)) {
      if (!data || data.layer !== layerId) continue;
      if (types.includes(data.type)) {
        const rec = plotRecords.get(slotId);
        if (rec) list.push({ slotId, data, rec });
      }
    }
    return list;
  }

  // ---------- AUTONOMOUS RESIDENTS (INCLUDING REAL CROSS-FLOOR ELEVATOR RIDERS!) ----------
  const riders = []; // residents currently mounted inside shaft.passengerMount

  function spawnResident(homeLayer, variant) {
    const mesh =
      homeLayer === 0
        ? createSurfaceArtisan(mats, variant)
        : createShroomkin(mats, variant);
    const layerRec = layerRegistry.getLayer(homeLayer);
    layerRec.contentGroup.add(mesh);

    const startX = homeLayer === 0 ? (variant % 2 === 0 ? -5.8 : 5.4) : (variant % 2 === 0 ? -4.2 : 4.2);
    const startZ = homeLayer === 0 ? 1.8 : 1.5;
    mesh.position.set(startX, 0.05, startZ);

    const r = {
      homeLayer,
      activeLayer: homeLayer,
      mesh,
      variant,
      phase: Math.random() * Math.PI * 2,
      speed: 2.38 + (variant % 3) * 0.24,
      // Modes: to_source | harvest_pause | to_dropoff | wait_elevator_up | riding_up | deliver_surface | wait_elevator_down | riding_down | idle_rest
      mode: 'to_source',
      timer: 0,
      moving: true,
      carrying: false,
      rideSlotIndex: -1,
      targetPos: new THREE.Vector3(startX, 0.05, startZ),
    };
    pickNextDestination(r);
    residents.push(r);
    return r;
  }

  function pickNextDestination(r) {
    if (r.homeLayer === 0) {
      const lumbers = getLayerSlotsOfTypes(0, ['lumber_camp']);
      const shops = getLayerSlotsOfTypes(0, ['curio_shop']);
      if (r.mode === 'to_source') {
        const chosen = lumbers.length ? lumbers[Math.floor(Math.random() * lumbers.length)] : null;
        if (chosen) r.targetPos.set(chosen.rec.def.x + 1.8, 0.05, chosen.rec.def.z + 1.3);
        else r.targetPos.set(CAMPFIRE_POS.x + 1.6, 0.05, CAMPFIRE_POS.z);
        r.carrying = false;
        r.moving = true;
      } else if (r.mode === 'to_dropoff') {
        const goShop = Math.random() > 0.3 && shops.length > 0;
        if (goShop) {
          const shop = shops[Math.floor(Math.random() * shops.length)];
          r.targetPos.set(shop.rec.def.x - 1.9, 0.05, shop.rec.def.z + 1.5);
        } else {
          r.targetPos.set(SHAFT_POS.x + (Math.random() - 0.5) * 2.2, 0.05, SHAFT_POS.z + 2.65);
        }
        r.carrying = true;
        r.moving = true;
      } else {
        const ang = Math.random() * Math.PI * 2;
        r.targetPos.set(CAMPFIRE_POS.x + Math.cos(ang) * 1.9, 0.05, CAMPFIRE_POS.z + Math.sin(ang) * 1.7);
        r.carrying = false;
        r.moving = true;
      }
      return;
    }

    // Subterranean Shroomkin resident (-1F)
    if (r.mode === 'to_source') {
      const producers = getLayerSlotsOfTypes(-1, ['mushroom_bed', 'root_collector']);
      if (producers.length) {
        const chosen = producers[Math.floor(Math.random() * producers.length)];
        const dirX = chosen.rec.def.x > 0 ? -1.65 : 1.65;
        r.targetPos.set(chosen.rec.def.x + dirX, 0.05, chosen.rec.def.z + 1.15);
      } else {
        r.targetPos.set(-4.5, 0.05, 1.5);
      }
      r.carrying = false;
      r.moving = true;
    } else if (r.mode === 'to_dropoff') {
      // Walk right to the -1F elevator boarding apron holding glowing mushroom overhead!
      r.targetPos.set(SHAFT_POS.x + (r.variant % 2 === 0 ? -0.55 : 0.55), 0.05, SHAFT_POS.z + 2.25);
      r.carrying = true;
      r.moving = true;
    } else if (r.mode === 'deliver_surface') {
      // Just stepped off the elevator on 0F! Walk to Curio Shop to deliver glowing goods!
      const shops = getLayerSlotsOfTypes(0, ['curio_shop']);
      const shop = shops.length ? shops[Math.floor(Math.random() * shops.length)] : null;
      if (shop) r.targetPos.set(shop.rec.def.x - 1.65, 0.05, shop.rec.def.z + 1.65);
      else r.targetPos.set(8.8, 0.05, 1.8);
      r.carrying = true;
      r.moving = true;
    } else if (r.mode === 'return_to_shaft_0f') {
      r.targetPos.set(SHAFT_POS.x + (r.variant % 2 === 0 ? -0.55 : 0.55), 0.05, SHAFT_POS.z + 2.25);
      r.carrying = false;
      r.moving = true;
    } else if (r.mode === 'idle_rest') {
      const hollows = getLayerSlotsOfTypes(-1, ['moss_hollow']);
      if (hollows.length) {
        const h = hollows[Math.floor(Math.random() * hollows.length)];
        r.targetPos.set(h.rec.def.x, 0.05, h.rec.def.z + 2.35);
      } else {
        r.targetPos.set(SHAFT_POS.x + (r.variant % 2 === 0 ? -2.8 : 2.8), 0.05, SHAFT_POS.z + 2.6);
      }
      r.carrying = false;
      r.moving = true;
    }
  }

  function boardElevator(r, direction) {
    const slotX = riders.length === 0 ? -0.45 : 0.45;
    r.rideSlotIndex = riders.length;
    riders.push(r);
    shaft.passengerMount.add(r.mesh);
    r.mesh.position.set(slotX, 0, 0);
    r.mesh.rotation.y = 0; // Face forward (+Z) proudly waving/carrying while riding!
    r.moving = false;
    r.mode = direction === 'up' ? 'riding_up' : 'riding_down';
  }

  function disembarkElevator(r, targetLayerId) {
    const idx = riders.indexOf(r);
    if (idx !== -1) riders.splice(idx, 1);
    const layerRec = layerRegistry.getLayer(targetLayerId);
    layerRec.contentGroup.add(r.mesh);
    r.activeLayer = targetLayerId;
    const exitX = r.rideSlotIndex === 0 ? -0.52 : 0.52;
    r.mesh.position.set(SHAFT_POS.x + exitX, 0.05, SHAFT_POS.z + 2.15);
    r.rideSlotIndex = -1;
    if (targetLayerId === 0) {
      r.mode = 'deliver_surface';
    } else {
      r.mode = Math.random() > 0.55 ? 'idle_rest' : 'to_source';
    }
    pickNextDestination(r);
  }

  function syncResidents() {
    const desired0 = 2 + getLayerSlotsOfTypes(0, ['camp_cabin']).length;
    const desired1 = 2 + getLayerSlotsOfTypes(-1, ['moss_hollow']).length;
    const current0 = residents.filter((r) => r.homeLayer === 0).length;
    const current1 = residents.filter((r) => r.homeLayer === -1).length;
    for (let i = current0; i < desired0; i++) spawnResident(0, i);
    for (let i = current1; i < desired1; i++) spawnResident(-1, i);
  }
  syncResidents();

  // ---------- 0F VISITING SURFACE TRAVELERS (LIVE CAMP GUESTS!) ----------
  function spawnTravelers() {
    const layer0 = layerRegistry.getLayer(0);
    const entries = [
      { startX: -14.8, startZ: 3.4, exitX: 15.2, exitZ: 4.8 },
      { startX: 15.0, startZ: 4.6, exitX: -15.2, exitZ: 3.6 },
    ];
    entries.forEach((cfg, idx) => {
      const mesh = createSurfaceTraveler(mats, idx);
      layer0.contentGroup.add(mesh);
      mesh.position.set(idx === 0 ? -6.2 : 12.6, 0.05, idx === 0 ? 4.8 : 3.2);
      const t = {
        mesh,
        variant: idx,
        phase: idx * 2.4,
        speed: 1.95 + idx * 0.15,
        mode: idx === 0 ? 'to_campfire' : 'to_shop', // to_campfire | admire | to_shop | browse_shop | exit_camp
        timer: 0,
        moving: true,
        carrying: false,
        entryPos: new THREE.Vector3(cfg.startX, 0.05, cfg.startZ),
        exitPos: new THREE.Vector3(cfg.exitX, 0.05, cfg.exitZ),
        targetPos: new THREE.Vector3(idx === 0 ? CAMPFIRE_POS.x + 1.8 : 9.4, 0.05, idx === 0 ? CAMPFIRE_POS.z + 1.6 : 2.3),
      };
      travelers.push(t);
    });
  }
  spawnTravelers();

  // ---------- -1F HEALING SUBTERRANEAN CRITTERS (GLOW SNAILS & MOSS BEETLES) ----------
  function spawnCavernCritters() {
    const layer1 = layerRegistry.getLayer(-1);
    const specs = [
      { kind: 'snail', variant: 0, x: -1.6, z: 4.6, homeX: -1.5, homeZ: 4.8, radius: 2.8, speed: 0.42 },
      { kind: 'snail', variant: 1, x: 6.2, z: 4.4, homeX: 5.8, homeZ: 4.5, radius: 2.6, speed: 0.38 },
      { kind: 'beetle', variant: 0, x: -8.2, z: -0.6, homeX: -8.0, homeZ: -0.4, radius: 3.2, speed: 0.82 },
      { kind: 'beetle', variant: 1, x: 8.4, z: -0.8, homeX: 8.2, homeZ: -0.6, radius: 3.0, speed: 0.78 },
    ];
    specs.forEach((s, idx) => {
      const mesh = s.kind === 'snail' ? createGlowSnail(mats, s.variant) : createMossBeetle(mats, s.variant);
      mesh.position.set(s.x, 0.04, s.z);
      layer1.contentGroup.add(mesh);

      const agent = {
        id: `critter_${idx}`,
        layer: -1,
        mesh,
        homeX: s.homeX,
        homeZ: s.homeZ,
        radius: s.radius,
        speed: s.speed,
        phase: idx * 1.9,
        moving: true,
        timer: 0,
        cooldown: 0,
        boopAnim: null,
        targetPos: new THREE.Vector3(s.x + 1.2, 0.04, s.z - 0.8),
      };
      addInteractive(-1, mesh, { kind: 'critter', critterId: agent.id, layer: -1 });
      critters.push(agent);
    });
  }
  spawnCavernCritters();

  // ---------- ECONOMY, ELEVATOR & UPGRADE STATE ----------
  let selectedTarget = null; // null | { kind: 'slot', slotId } | { kind: 'shaft' }
  let hoveredSlotId = null;
  let saveTimer = 0;
  let prodAccum = { wood: 0, mushroom: 0, sap: 0, gold: 0 };
  let elevatorTimer = 2.0;
  let elevatorPhase = 'top_dock';
  let elevatorHasCargo = false;
  let elevatorCarry = { mushroom: 0, sap: 0 };
  let elevatorNormDepth = 0;

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }

  function getShaftConfig() {
    return SHAFT_UPGRADES[state.shaftLevel || 1] || SHAFT_UPGRADES[1];
  }

  function getEfficiencyMultiplier(layerId) {
    const houses = getLayerSlotsOfTypes(layerId, layerId === 0 ? ['camp_cabin'] : ['moss_hollow']);
    const totalLevels = houses.reduce((sum, h) => sum + (h.data.level || 1), 0);
    return 1 + totalLevels * 0.15;
  }

  function getUpgradeCost(type, currentLevel) {
    const def = BUILDINGS[type];
    if (!def || !def.upgradeBase) return null;
    const mult = Math.pow(1.55, currentLevel - 1);
    const cost = {};
    for (const [k, v] of Object.entries(def.upgradeBase)) {
      cost[k] = Math.round(v * mult);
    }
    return cost;
  }

  function canAfford(cost) {
    if (!cost) return false;
    for (const [k, v] of Object.entries(cost)) {
      if ((state.resources[k] || 0) < v) return false;
    }
    return true;
  }

  function spend(cost) {
    for (const [k, v] of Object.entries(cost)) {
      state.resources[k] = Math.max(0, (state.resources[k] || 0) - v);
    }
  }

  function emitFloatAtWorld(worldPos, text, color, layerId) {
    if (onFloatingText) onFloatingText(worldPos, text, color, layerId);
  }

  function emitFloatAtSlot(slotId, text, color) {
    const rec = plotRecords.get(slotId);
    if (!rec) return;
    const layerRec = layerRegistry.getLayer(rec.def.layer);
    const worldPos = new THREE.Vector3(rec.def.x, layerRec.y + 2.6, rec.def.z);
    emitFloatAtWorld(worldPos, text, color, rec.def.layer);
  }

  function buildOnSlot(slotId, type) {
    const rec = plotRecords.get(slotId);
    const def = BUILDINGS[type];
    if (!rec || !def || state.plots[slotId]) return false;
    if (def.layer !== rec.def.layer) return false;
    if (!canAfford(def.cost)) return false;

    spend(def.cost);
    state.plots[slotId] = {
      slotId,
      layer: rec.def.layer,
      type,
      level: 1,
      fixed: false,
    };

    mountBuildingOnRecord(rec, type, true);
    syncResidents();
    emitFloatAtSlot(slotId, `建成 ${def.name}`, '#f2d07b');
    saveState();
    if (onStateChange) onStateChange();
    return true;
  }

  function upgradeSlot(slotId) {
    const slot = state.plots[slotId];
    const rec = plotRecords.get(slotId);
    if (!slot || !rec) return false;
    const cost = getUpgradeCost(slot.type, slot.level || 1);
    if (!canAfford(cost)) return false;

    spend(cost);
    slot.level = (slot.level || 1) + 1;
    rec.bounceAnim = { elapsed: 0, duration: 0.36 };
    emitFloatAtSlot(slotId, `升至 Lv.${slot.level}`, '#f5d47a');
    saveState();
    if (onStateChange) onStateChange();
    return true;
  }

  function upgradeShaft(currentLayerId = 0) {
    const cur = getShaftConfig();
    if (!cur.nextCost || !canAfford(cur.nextCost)) return false;

    spend(cur.nextCost);
    state.shaftLevel = Math.min(3, (state.shaftLevel || 1) + 1);
    shaft.setUpgradeLevel(state.shaftLevel, true);

    const nextCfg = getShaftConfig();
    const layerRec = layerRegistry.getLayer(currentLayerId);
    emitFloatAtWorld(
      new THREE.Vector3(SHAFT_POS.x, (layerRec ? layerRec.y : 0) + 4.8, SHAFT_POS.z),
      `竖井升级 · ${nextCfg.name}`,
      '#ffe28a',
      currentLayerId
    );
    saveState();
    if (onStateChange) onStateChange();
    return true;
  }

  function harvestSlot(slotId) {
    const slot = state.plots[slotId];
    const rec = plotRecords.get(slotId);
    if (!slot || !rec) return false;
    const def = BUILDINGS[slot.type];
    if (!def || !def.produces) return false;

    const amount = (def.clickYield || 1) * (slot.level || 1);
    state.resources[def.produces] = (state.resources[def.produces] || 0) + amount;
    state.manualHarvests += 1;
    rec.bounceAnim = { elapsed: 0, duration: 0.28 };

    const labelMap = { wood: '木材', mushroom: '荧光菌', sap: '树汁', gold: '金币' };
    const colorMap = { wood: '#e7c18c', mushroom: '#8be8cc', sap: '#ffcb72', gold: '#ffd66b' };
    emitFloatAtSlot(slotId, `+${amount} ${labelMap[def.produces]}`, colorMap[def.produces]);

    saveState();
    if (onStateChange) onStateChange();
    return true;
  }

  function boopCritter(critterId) {
    const agent = critters.find((c) => c.id === critterId);
    if (!agent) return false;
    agent.boopAnim = { elapsed: 0, duration: 0.48 };
    const meta = agent.mesh.userData.critter;
    if (agent.cooldown <= 0 && meta) {
      agent.cooldown = 4.0;
      const res = meta.yieldResource;
      state.resources[res] = (state.resources[res] || 0) + 1;
      const layerRec = layerRegistry.getLayer(agent.layer);
      const label = res === 'mushroom' ? '荧光菌' : '树汁';
      const color = res === 'mushroom' ? '#95f0d4' : '#ffcf7d';
      emitFloatAtWorld(
        new THREE.Vector3(agent.mesh.position.x, layerRec.y + 1.25, agent.mesh.position.z),
        `${meta.name} +1 ${label}`,
        color,
        agent.layer
      );
      saveState();
      if (onStateChange) onStateChange();
    }
    return true;
  }

  function selectSlot(slotId) {
    selectedTarget = slotId ? { kind: 'slot', slotId } : null;
    if (onStateChange) onStateChange();
  }

  function selectShaft() {
    selectedTarget = { kind: 'shaft' };
    if (onStateChange) onStateChange();
  }

  function clearSelection() {
    selectedTarget = null;
    if (onStateChange) onStateChange();
  }

  function markVisitedCavern() {
    if (!state.visitedCavern) {
      state.visitedCavern = true;
      saveState();
      if (onStateChange) onStateChange();
    }
  }

  function resetProgress() {
    localStorage.removeItem(STORAGE_KEY);
    window.location.reload();
  }

  function updateElevator(dt) {
    const cfg = getShaftConfig();
    const cycleLen = ELEVATOR_CYCLE_SECONDS / cfg.speedMult;
    const dockDur = cycleLen * 0.25;
    const moveDur = cycleLen * 0.25;

    elevatorTimer = (elevatorTimer + dt) % cycleLen;
    const t = elevatorTimer;

    let nextPhase = elevatorPhase;
    if (t < dockDur) {
      nextPhase = 'top_dock';
      elevatorNormDepth = 0;
    } else if (t < dockDur + moveDur) {
      nextPhase = 'descending';
      elevatorNormDepth = smoothstep((t - dockDur) / moveDur);
    } else if (t < dockDur * 2 + moveDur) {
      nextPhase = 'bottom_dock';
      elevatorNormDepth = 1;
    } else {
      nextPhase = 'ascending';
      elevatorNormDepth = 1 - smoothstep((t - (dockDur * 2 + moveDur)) / moveDur);
    }

    if (nextPhase !== elevatorPhase) {
      if (nextPhase === 'bottom_dock') {
        // Disembark any downward riders returning to -1F
        for (const r of [...riders]) {
          if (r.mode === 'riding_down') disembarkElevator(r, -1);
        }
        // Load cargo crates
        const mLoad = Math.max(1, Math.min(8, Math.floor(state.elevatorPending.mushroom + 1)));
        const sLoad = Math.min(6, Math.floor(state.elevatorPending.sap));
        state.elevatorPending.mushroom = Math.max(0, state.elevatorPending.mushroom - mLoad);
        state.elevatorPending.sap = Math.max(0, state.elevatorPending.sap - sLoad);
        elevatorCarry = { mushroom: mLoad, sap: sLoad };
        elevatorHasCargo = mLoad + sLoad > 0;
      } else if (nextPhase === 'top_dock') {
        // Disembark any upward Shroomkin riders arriving on 0F!
        for (const r of [...riders]) {
          if (r.mode === 'riding_up') disembarkElevator(r, 0);
        }
        // Settle elevator cargo into Gold
        if (elevatorHasCargo) {
          const shopCount = Math.max(1, getLayerSlotsOfTypes(0, ['curio_shop']).length);
          const goldEarned = Math.round(
            (elevatorCarry.mushroom * 2 + elevatorCarry.sap * 4) *
              (0.9 + shopCount * 0.2) *
              cfg.valueMult
          );
          if (goldEarned > 0) {
            state.resources.gold += goldEarned;
            emitFloatAtWorld(
              new THREE.Vector3(SHAFT_POS.x, 4.4, SHAFT_POS.z),
              `升降梯结算 +${goldEarned} 金币`,
              '#ffe07d',
              0
            );
            if (onStateChange) onStateChange();
          }
          elevatorCarry = { mushroom: 0, sap: 0 };
          elevatorHasCargo = false;
        }
      }
      elevatorPhase = nextPhase;
    }

    // Allow waiting residents to board whenever the elevator is docked at their floor!
    const maxP = cfg.maxPassengers || 1;
    if (elevatorPhase === 'bottom_dock' && riders.length < maxP) {
      for (const r of residents) {
        if (r.mode === 'wait_elevator_up' && riders.length < maxP) {
          boardElevator(r, 'up');
        }
      }
    } else if (elevatorPhase === 'top_dock' && riders.length < maxP) {
      for (const r of residents) {
        if (r.mode === 'wait_elevator_down' && riders.length < maxP) {
          boardElevator(r, 'down');
        }
      }
    }
  }

  function updateProduction(dt) {
    const mult0 = getEfficiencyMultiplier(0);
    const mult1 = getEfficiencyMultiplier(-1);
    let changed = false;

    for (const slot of Object.values(state.plots)) {
      if (!slot) continue;
      const def = BUILDINGS[slot.type];
      if (!def || !def.produces || !def.ratePerMin) continue;
      const mult = slot.layer === 0 ? mult0 : mult1;
      const perSec = (def.ratePerMin / 60) * (slot.level || 1) * mult;
      prodAccum[def.produces] += perSec * dt;
    }

    for (const key of ['wood', 'mushroom', 'sap', 'gold']) {
      if (prodAccum[key] >= 1) {
        const whole = Math.floor(prodAccum[key]);
        prodAccum[key] -= whole;
        state.resources[key] += whole;
        if (key === 'mushroom' || key === 'sap') {
          state.elevatorPending[key] = Math.min(20, (state.elevatorPending[key] || 0) + whole);
        }
        changed = true;
      }
    }

    if (changed && onStateChange) onStateChange();
  }

  function moveAgentToward(agent, dt) {
    const dx = agent.targetPos.x - agent.mesh.position.x;
    const dz = agent.targetPos.z - agent.mesh.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.24) return true;
    const step = Math.min(dist, agent.speed * dt);
    agent.mesh.position.x += (dx / dist) * step;
    agent.mesh.position.z += (dz / dist) * step;
    const desiredYaw = Math.atan2(dx, dz);
    let diff = desiredYaw - agent.mesh.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    agent.mesh.rotation.y += diff * Math.min(1, dt * 10);
    return false;
  }

  function updateResidents(elapsed, dt) {
    const shaftCfg = getShaftConfig();
    for (const r of residents) {
      if (r.mode === 'riding_up' || r.mode === 'riding_down') {
        animateResident(r.mesh, elapsed, r);
        continue;
      }
      if (r.mode === 'wait_elevator_up' || r.mode === 'wait_elevator_down') {
        r.moving = false;
        animateResident(r.mesh, elapsed, r);
        continue;
      }

      if (r.moving) {
        const arrived = moveAgentToward(r, dt);
        if (arrived) {
          r.moving = false;
          r.timer = 1.2 + Math.random() * 1.1;

          if (r.mode === 'to_source') {
            r.mode = 'harvest_pause';
          } else if (r.mode === 'to_dropoff') {
            if (r.homeLayer === -1) {
              // Wait at -1F shaft dock to actually ride the elevator up to 0F!
              r.mode = 'wait_elevator_up';
              r.mesh.rotation.y = Math.PI; // face shaft while waiting
            } else {
              r.carrying = false;
              r.mode = Math.random() > 0.6 ? 'idle_rest' : 'to_source';
              if (r.mode === 'idle_rest') pickNextDestination(r);
            }
          } else if (r.mode === 'deliver_surface') {
            // Shroomkin delivered its glowing mushroom straight to the 0F Curio Shop!
            r.carrying = false;
            const bonusGold = Math.round(4 * shaftCfg.valueMult);
            state.resources.gold += bonusGold;
            emitFloatAtWorld(
              new THREE.Vector3(r.mesh.position.x, 2.2, r.mesh.position.z),
              `菌灵交货 +${bonusGold} 金币`,
              '#ffe082',
              0
            );
            if (onStateChange) onStateChange();
            r.mode = 'surface_pause';
          } else if (r.mode === 'return_to_shaft_0f') {
            r.mode = 'wait_elevator_down';
            r.mesh.rotation.y = Math.PI;
          } else if (r.mode === 'idle_rest') {
            r.timer = 2.4 + Math.random() * 1.8;
          }
        }
      } else {
        r.timer -= dt;
        if (r.timer <= 0) {
          if (r.mode === 'harvest_pause') {
            r.mode = 'to_dropoff';
            pickNextDestination(r);
          } else if (r.mode === 'surface_pause') {
            r.mode = 'return_to_shaft_0f';
            pickNextDestination(r);
          } else {
            r.mode = 'to_source';
            pickNextDestination(r);
          }
        }
      }

      animateResident(r.mesh, elapsed, r);
    }
  }

  function updateTravelers(elapsed, dt) {
    const shops = getLayerSlotsOfTypes(0, ['curio_shop']);
    for (const tr of travelers) {
      if (tr.moving) {
        const arrived = moveAgentToward(tr, dt);
        if (arrived) {
          tr.moving = false;
          if (tr.mode === 'to_campfire') {
            tr.timer = 2.4 + Math.random() * 1.5;
            tr.mode = 'admire';
          } else if (tr.mode === 'to_shop') {
            tr.timer = 2.0 + Math.random() * 1.2;
            tr.mode = 'browse_shop';
            // Traveler buys a glowing souvenir from the Curio Shop!
            tr.carrying = true;
            const shopBonus = 5 + shops.reduce((s, x) => s + (x.data.level || 1), 0);
            state.resources.gold += shopBonus;
            emitFloatAtWorld(
              new THREE.Vector3(tr.mesh.position.x, 2.25, tr.mesh.position.z),
              `旅人采购 +${shopBonus} 金币`,
              '#ffd978',
              0
            );
            if (onStateChange) onStateChange();
          } else if (tr.mode === 'exit_camp') {
            // Re-enter cleanly from woodland edge after short interval
            tr.carrying = false;
            tr.mesh.position.copy(tr.entryPos);
            tr.timer = 2.5 + Math.random() * 2.5;
            tr.mode = 'offscreen_wait';
          }
        }
      } else {
        tr.timer -= dt;
        if (tr.timer <= 0) {
          if (tr.mode === 'admire' || tr.mode === 'offscreen_wait') {
            const shop = shops.length ? shops[Math.floor(Math.random() * shops.length)] : null;
            if (tr.mode === 'offscreen_wait' && Math.random() > 0.45) {
              tr.mode = 'to_campfire';
              tr.targetPos.set(CAMPFIRE_POS.x + 1.8, 0.05, CAMPFIRE_POS.z + 1.5);
            } else if (shop) {
              tr.mode = 'to_shop';
              tr.targetPos.set(shop.rec.def.x - 0.3, 0.05, shop.rec.def.z + 2.25);
            } else {
              tr.mode = 'to_shop';
              tr.targetPos.set(9.8, 0.05, 2.4);
            }
            tr.moving = true;
          } else if (tr.mode === 'browse_shop') {
            tr.mode = 'exit_camp';
            tr.targetPos.copy(tr.exitPos);
            tr.moving = true;
          }
        }
      }

      animateResident(tr.mesh, elapsed, tr);
    }
  }

  function updateCritters(elapsed, dt) {
    for (const c of critters) {
      if (c.cooldown > 0) c.cooldown = Math.max(0, c.cooldown - dt);

      if (c.moving) {
        const arrived = moveAgentToward(c, dt);
        if (arrived) {
          c.moving = false;
          c.timer = 2.0 + Math.random() * 3.0;
        }
      } else {
        c.timer -= dt;
        if (c.timer <= 0) {
          const ang = Math.random() * Math.PI * 2;
          const dist = 0.8 + Math.random() * c.radius;
          c.targetPos.set(c.homeX + Math.cos(ang) * dist, 0.04, c.homeZ + Math.sin(ang) * dist);
          c.moving = true;
        }
      }

      animateCritter(c.mesh, elapsed, dt, c);
    }
  }

  function updateVisuals(elapsed, dt) {
    const selectedSlotId = selectedTarget && selectedTarget.kind === 'slot' ? selectedTarget.slotId : null;
    for (const [slotId, rec] of plotRecords.entries()) {
      if (rec.emptyDecor && rec.emptyDecor.visible && rec.ringMesh) {
        const isSel = selectedSlotId === slotId;
        const isHov = hoveredSlotId === slotId;
        const active = isSel || isHov;
        const pulse = 1 + Math.sin(elapsed * 2.2 + rec.def.x) * (active ? 0.07 : 0.035);
        rec.ringMesh.scale.setScalar(isSel ? pulse * 1.14 : isHov ? pulse * 1.07 : pulse);
        rec.ringMesh.rotation.z = elapsed * (active ? 0.22 : 0.07);

        const baseOp = rec.def.layer === 0 ? 0.42 : 0.62;
        const targetOp = isSel ? 0.96 : isHov ? 0.82 : baseOp + 0.16 * Math.sin(elapsed * 2.2 + rec.def.z);
        rec.ringMat.opacity += (targetOp - rec.ringMat.opacity) * Math.min(1, dt * 10);

        if (rec.signGroup) {
          const targetY = active ? 0.16 : 0.06;
          rec.signGroup.position.y += (targetY - rec.signGroup.position.y) * Math.min(1, dt * 12);
          rec.signGroup.rotation.z = active ? Math.sin(elapsed * 5.0) * 0.06 : 0;
        }
      }

      if (rec.spawnAnim && rec.buildingGroup) {
        rec.spawnAnim.elapsed += dt;
        const t = Math.min(1, rec.spawnAnim.elapsed / rec.spawnAnim.duration);
        const s = Math.max(0.01, easeOutBack(t));
        rec.buildingGroup.scale.set(s, s, s);
        if (t >= 1) {
          rec.buildingGroup.scale.set(1, 1, 1);
          rec.spawnAnim = null;
        }
      } else if (rec.bounceAnim && rec.buildingGroup) {
        rec.bounceAnim.elapsed += dt;
        const t = Math.min(1, rec.bounceAnim.elapsed / rec.bounceAnim.duration);
        const wave = Math.sin(t * Math.PI);
        rec.buildingGroup.scale.set(
          1 + wave * 0.11,
          1 - wave * 0.1 + Math.sin(t * Math.PI * 2) * 0.06,
          1 + wave * 0.11
        );
        if (t >= 1) {
          rec.buildingGroup.scale.set(1, 1, 1);
          rec.bounceAnim = null;
        }
      }

      if (rec.buildingGroup && rec.buildingGroup.userData.update) {
        rec.buildingGroup.userData.update(elapsed, dt);
      }
    }
  }

  function setHoveredSlot(slotId) {
    hoveredSlotId = slotId;
  }

  function update(elapsed, dt) {
    updateElevator(dt);
    shaft.update(elapsed, dt, elevatorNormDepth, elevatorHasCargo);
    updateProduction(dt);
    updateResidents(elapsed, dt);
    updateTravelers(elapsed, dt);
    updateCritters(elapsed, dt);
    updateVisuals(elapsed, dt);

    saveTimer += dt;
    if (saveTimer >= 5.0) {
      saveTimer = 0;
      saveState();
    }
  }

  return {
    state,
    plotRecords,
    get selectedTarget() {
      return selectedTarget;
    },
    get selectedSlotId() {
      return selectedTarget && selectedTarget.kind === 'slot' ? selectedTarget.slotId : null;
    },
    get elevatorNormDepth() {
      return elevatorNormDepth;
    },
    get riderCount() {
      return riders.length;
    },
    getInteractiveObjects(layerId) {
      return interactiveByLayer.get(layerId) || [];
    },
    getShaftConfig,
    getUpgradeCost,
    canAfford,
    buildOnSlot,
    upgradeSlot,
    upgradeShaft,
    harvestSlot,
    boopCritter,
    selectSlot,
    selectShaft,
    clearSelection,
    setHoveredSlot,
    markVisitedCavern,
    resetProgress,
    update,
  };
}
