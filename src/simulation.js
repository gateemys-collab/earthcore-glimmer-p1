import * as THREE from 'three';
import {
  BUILDINGS,
  BUILD_PLOTS,
  CAMPFIRE_POS,
  CAVE_LIGHTS,
  INITIAL_STATE,
  INITIAL_STRUCTURES,
  LAYER_Y,
  SHAFT_POS,
  SHAFT_UPGRADES,
  STORAGE_KEY,
  TRAVELER_ORDERS,
} from './config.js';
import {
  createBeaverWorker,
  createShroomkin,
  createSurfaceArtisan,
  createSurfaceTraveler,
} from './models/characters.js';
import { createGlowSnail, createMossBeetle } from './models/critters.js';
import {
  createDriftCrate,
  createFacilityMesh,
  createOrganicPlotMarker,
  sampleDioramaRiverZ,
} from './models/diorama.js';
import { LADDER_POS } from './models/shaft.js';

function cloneInitialState() {
  const s = JSON.parse(JSON.stringify(INITIAL_STATE));
  s.plots = {};
  for (const st of INITIAL_STRUCTURES) {
    s.plots[st.slotId] = {
      slotId: st.slotId,
      layer: st.layer,
      type: st.type,
      level: st.level || 1,
      fixed: true,
    };
  }
  for (const pl of BUILD_PLOTS) {
    if (pl.starterType) {
      s.plots[pl.slotId] = {
        slotId: pl.slotId,
        layer: pl.layer,
        type: pl.starterType,
        level: 1,
        fixed: false,
      };
    }
  }
  return s;
}

function loadState() {
  const base = cloneInitialState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return base;
    return {
      ...base,
      ...saved,
      resources: { ...base.resources, ...(saved.resources || {}) },
      lights: { ...base.lights, ...(saved.lights || {}) },
      plots: { ...base.plots, ...(saved.plots || {}) },
      elevatorPending: { ...base.elevatorPending, ...(saved.elevatorPending || {}) },
    };
  } catch {
    return base;
  }
}

export function createSimulation({ mats, diorama, shaft, onStateChange, onFloatingText }) {
  const state = loadState();
  shaft.setUpgradeLevel(state.shaftLevel || 1);

  // Sync saved cave light states into 3D fixtures immediately
  for (const cfg of CAVE_LIGHTS) {
    const st = state.lights[cfg.id] || { unlocked: false, on: false };
    state.lights[cfg.id] = st;
    diorama.caveLights.syncLightState(cfg.id, Boolean(st.on), false);
  }

  // Interactive objects collected across the ENTIRE 3-story diorama (all 3 layers always pickable!)
  const interactiveObjects = [shaft.root, diorama.caveLights.group];
  const plotRecords = new Map();
  const residents = [];
  const travelers = [];
  const critters = [];
  const driftCrates = [];
  let riverBoat = null;

  function registerInteractive(obj, meta) {
    obj.traverse((c) => {
      if (c.isMesh) {
        c.userData.interactive = meta;
      }
    });
    if (!interactiveObjects.includes(obj)) {
      interactiveObjects.push(obj);
    }
  }

  // ---------- MOUNT FIXED LANDMARKS & CURATED BUILD PLOTS ----------
  const allDefs = [
    ...INITIAL_STRUCTURES.map((s) => ({ ...s, radius: 2.0 })),
    ...BUILD_PLOTS.map((p) => ({ ...p, fixed: false })),
  ];

  function mountBuildingOnRecord(rec, type, animatePop = false) {
    if (rec.buildingGroup) {
      rec.root.remove(rec.buildingGroup);
      rec.buildingGroup = null;
    }
    const mesh = createFacilityMesh(type, mats);
    rec.buildingGroup = mesh;
    rec.root.add(mesh);
    if (rec.marker) rec.marker.visible = false;

    if (animatePop) {
      mesh.scale.set(0.05, 0.05, 0.05);
      rec.popAnim = { elapsed: 0, duration: 0.44 };
    }
    registerInteractive(rec.root, { kind: 'slot', slotId: rec.def.slotId, layer: rec.def.layer });
  }

  for (const def of allDefs) {
    const root = new THREE.Group();
    root.position.set(def.x, 0, def.z);
    root.rotation.y = def.rotY || 0;
    diorama.layerGroups[def.layer].add(root);

    let marker = null;
    if (!def.fixed) {
      marker = createOrganicPlotMarker(def.layer, def.radius || 1.75, mats);
      root.add(marker);
    }

    const rec = {
      def,
      root,
      marker,
      buildingGroup: null,
      popAnim: null,
      bounceAnim: null,
    };
    plotRecords.set(def.slotId, rec);

    const existing = state.plots[def.slotId];
    if (existing) {
      mountBuildingOnRecord(rec, existing.type, false);
    } else {
      registerInteractive(root, { kind: 'slot', slotId: def.slotId, layer: def.layer });
    }
  }

  // ---------- 0F VISITING SURFACE TRAVELERS (CLICKABLE FOR CROSS-LAYER ORDERS!) ----------
  function spawnTravelers() {
    const layer0 = diorama.layerGroups[0];
    const specs = [
      { variant: 0, x: 4.2, z: 2.5, targetX: 5.4, targetZ: 2.1 },
      { variant: 1, x: -0.6, z: 4.5, targetX: -1.4, targetZ: 4.2 },
    ];
    specs.forEach((s, idx) => {
      const mesh = createSurfaceTraveler(mats, s.variant);
      mesh.position.set(s.x, 0.04, s.z);
      layer0.add(mesh);
      registerInteractive(mesh, { kind: 'order_guest', guestIdx: idx, layer: 0 });
      travelers.push({
        mesh,
        phase: idx * 2.1,
        speed: 1.05,
        pauseTimer: 1.5 + idx * 1.4,
        moving: false,
        targetPos: new THREE.Vector3(s.targetX, 0.04, s.targetZ),
      });
    });
  }
  spawnTravelers();

  // ---------- -1F CRITTERS (GLOW SNAILS & MOSS BEETLES) ----------
  function spawnCritters() {
    const layer1 = diorama.layerGroups['-1'];
    const specs = [
      { kind: 'snail', variant: 0, x: -2.2, z: 4.2, homeX: -2.4, homeZ: 4.0, radius: 2.2, speed: 0.42 },
      { kind: 'snail', variant: 1, x: 4.8, z: 4.4, homeX: 4.6, homeZ: 4.0, radius: 2.0, speed: 0.38 },
      { kind: 'beetle', variant: 0, x: -5.4, z: 1.8, homeX: -5.4, homeZ: 1.8, radius: 2.4, speed: 0.8 },
    ];
    specs.forEach((s, idx) => {
      const mesh = s.kind === 'snail' ? createGlowSnail(mats, s.variant) : createMossBeetle(mats, s.variant);
      mesh.position.set(s.x, 0.04, s.z);
      layer1.add(mesh);
      const agent = {
        id: `critter_${idx}`,
        layer: -1,
        mesh,
        homeX: s.homeX,
        homeZ: s.homeZ,
        radius: s.radius,
        speed: s.speed,
        phase: idx * 1.8,
        moving: true,
        timer: 0,
        cooldown: 0,
        boopAnim: null,
        targetPos: new THREE.Vector3(s.x + 1.1, 0.04, s.z - 0.6),
      };
      registerInteractive(mesh, { kind: 'critter', critterId: agent.id, layer: -1 });
      critters.push(agent);
    });
  }
  spawnCritters();

  // ---------- -2F RIVERBOAT + FLOATING CLICKABLE DRIFT CRATES ----------
  function spawnRiverActors() {
    const layer2 = diorama.layerGroups['-2'];
    const boatMesh = diorama.createRiverBoat();
    boatMesh.position.set(-4.8, 0.04, sampleDioramaRiverZ(-4.8));
    layer2.add(boatMesh);
    registerInteractive(boatMesh, { kind: 'riverboat', layer: -2 });
    riverBoat = {
      mesh: boatMesh,
      x: -4.8,
      dir: 1,
      speed: 2.0,
      rockAnim: null,
      cooldown: 0,
    };

    // 3 Glowing Drift Crates floating downstream along the cerulean river for active "暗河打捞"!
    for (let i = 0; i < 3; i++) {
      const crateMesh = createDriftCrate(mats);
      const startX = -10.5 + i * 7.2;
      crateMesh.position.set(startX, 0.04, sampleDioramaRiverZ(startX));
      layer2.add(crateMesh);
      const crate = {
        id: `drift_${i}`,
        mesh: crateMesh,
        x: startX,
        speed: 1.15 + i * 0.14,
        phase: i * 2.1,
        respawnTimer: 0,
      };
      registerInteractive(crateMesh, { kind: 'drift_crate', crateId: crate.id, layer: -2 });
      driftCrates.push(crate);
    }
  }
  spawnRiverActors();

  // ---------- RESIDENTS (SURFACE CAMPERS + REAL LADDER-CLIMBING SHROOMKIN & BEAVERS!) ----------
  function syncResidents() {
    const built = Object.values(state.plots);
    const wantSurface = 1 + built.filter((b) => b.type === 'camp_cabin').length;
    const wantShroom = 1 + built.filter((b) => b.type === 'moss_hollow').length;
    const wantBeaver = 1 + built.filter((b) => b.type === 'beaver_dock').length;

    const countOf = (kind) => residents.filter((r) => r.kind === kind).length;

    while (countOf('surface') < wantSurface) {
      const idx = countOf('surface');
      const mesh = createSurfaceArtisan(mats, idx);
      mesh.position.set(-1.5 + idx * 2.2, 0.04, 2.2);
      diorama.root.add(mesh);
      residents.push({
        kind: 'surface',
        homeLayer: 0,
        mesh,
        mode: 'wander',
        targetPos: new THREE.Vector3(3.4, 0.04, 1.8),
        timer: 0.8 + idx,
        speed: 1.45,
        phase: idx * 1.7,
        climbGoalY: 0,
      });
    }

    while (countOf('shroomkin') < wantShroom) {
      const idx = countOf('shroomkin');
      const mesh = createShroomkin(mats, idx);
      mesh.position.set(3.2 - idx * 2.1, LAYER_Y['-1'] + 0.04, 1.8);
      diorama.root.add(mesh);
      residents.push({
        kind: 'shroomkin',
        homeLayer: -1,
        mesh,
        mode: idx === 0 ? 'to_ladder_up' : 'wander',
        targetPos: new THREE.Vector3(LADDER_POS.x, LAYER_Y['-1'] + 0.04, LADDER_POS.z + 0.5),
        timer: 1.0 + idx * 1.4,
        speed: 1.55,
        climbSpeed: 2.55,
        phase: idx * 2.3,
        climbGoalY: LAYER_Y[0] + 0.04,
      });
    }

    while (countOf('beaver') < wantBeaver) {
      const idx = countOf('beaver');
      const mesh = createBeaverWorker(mats, idx);
      mesh.position.set(-4.2 + idx * 2.4, LAYER_Y['-2'] + 0.04, -1.2);
      diorama.root.add(mesh);
      residents.push({
        kind: 'beaver',
        homeLayer: -2,
        mesh,
        mode: idx === 0 ? 'to_ladder_up' : 'wander',
        targetPos: new THREE.Vector3(LADDER_POS.x, LAYER_Y['-2'] + 0.04, LADDER_POS.z + 0.5),
        timer: 1.6 + idx * 1.5,
        speed: 1.5,
        climbSpeed: 2.4,
        phase: idx * 1.9 + 0.7,
        climbGoalY: LAYER_Y[0] + 0.04,
      });
    }
  }
  syncResidents();

  // ---------- SYNERGY & ECONOMY HELPERS ----------
  let selectedTarget = null;
  let hoveredSlotId = null;
  let saveTimer = 0;
  let prodAccum = { wood: 0, mushroom: 0, sap: 0, gold: 0, crystal: 0 };
  let elevatorNormDepth = 0;
  let elevatorPhase = 0;
  let elevatorHasCargo = true;

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }

  function getShaftConfig() {
    return SHAFT_UPGRADES[state.shaftLevel || 1] || SHAFT_UPGRADES[1];
  }

  function isWaterPumping() {
    return Object.values(state.plots).some((p) => p && p.type === 'waterwheel_pump');
  }

  function hasSunGreenhouse() {
    return Object.values(state.plots).some((p) => p && p.type === 'sun_greenhouse');
  }

  function getLitCountForLayer(layerId) {
    return CAVE_LIGHTS.filter((c) => c.layer === layerId && state.lights[c.id]?.on).length;
  }

  function getTotalLitCount() {
    return CAVE_LIGHTS.filter((c) => state.lights[c.id]?.on).length;
  }

  function getLayerLightMultiplier(layerId) {
    if (layerId === 0) return 1.0;
    const lit = getLitCountForLayer(layerId);
    return lit === 0 ? 0.55 : 1.0 + lit * 0.35;
  }

  function getActiveOrder() {
    const idx = (state.orderIndex || 0) % TRAVELER_ORDERS.length;
    return TRAVELER_ORDERS[idx];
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

  function emitFloat(worldPos, text, color = '#fff0c4') {
    if (onFloatingText) onFloatingText(worldPos, text, color);
  }

  function emitFloatAtSlot(slotId, text, color) {
    const rec = plotRecords.get(slotId);
    if (!rec) return;
    emitFloat(new THREE.Vector3(rec.def.x, LAYER_Y[rec.def.layer] + 2.6, rec.def.z), text, color);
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

  // ---------- PLAYER INTERACTIONS ----------

  /**
   * Switch a cave light ON / OFF (or kindle it on first click if affordable!).
   */
  function interactCaveLight(lightId, openDrawerIfCantAfford = true) {
    const cfg = CAVE_LIGHTS.find((c) => c.id === lightId);
    if (!cfg) return false;
    const st = state.lights[lightId] || { unlocked: false, on: false };
    state.lights[lightId] = st;

    if (!st.unlocked) {
      if (!canAfford(cfg.unlockCost)) {
        if (openDrawerIfCantAfford) {
          selectedTarget = { kind: 'cave_light', lightId };
          if (onStateChange) onStateChange();
        }
        return false;
      }
      spend(cfg.unlockCost);
      st.unlocked = true;
      st.on = true;
      diorama.caveLights.syncLightState(lightId, true, true);
      emitFloat(
        new THREE.Vector3(cfg.pos[0], cfg.pos[1] + 0.8, cfg.pos[2]),
        `点亮 ${cfg.name}！`,
        cfg.style === 'cyan' ? '#9cf4ff' : '#ffe29c'
      );
      if (selectedTarget && selectedTarget.kind === 'cave_light' && selectedTarget.lightId === lightId) {
        selectedTarget = null;
      }
      saveState();
      if (onStateChange) onStateChange();
      return true;
    }

    // Already unlocked: freely toggle ON / OFF so player can enjoy switching cave lights!
    st.on = !st.on;
    diorama.caveLights.syncLightState(lightId, st.on, st.on);
    emitFloat(
      new THREE.Vector3(cfg.pos[0], cfg.pos[1] + 0.8, cfg.pos[2]),
      st.on ? `${cfg.name} · 已开灯` : `${cfg.name} · 已关灯`,
      st.on ? (cfg.style === 'cyan' ? '#9cf4ff' : '#ffe29c') : '#b8cbd0'
    );
    saveState();
    if (onStateChange) onStateChange();
    return true;
  }

  /**
   * Quick HUD light switch: toggles or kindles lamps on the active underground layer (or all caves in overview).
   */
  function quickToggleLights(layerId) {
    const targetLights =
      layerId === 0 ? CAVE_LIGHTS : CAVE_LIGHTS.filter((c) => c.layer === layerId);

    // 1. If any affordable locked lamp exists, kindle the first one immediately!
    const nextAffordable = targetLights.find(
      (c) => !state.lights[c.id]?.unlocked && canAfford(c.unlockCost)
    );
    if (nextAffordable) {
      return interactCaveLight(nextAffordable.id, false);
    }

    // 2. Otherwise toggle all unlocked lamps in targetLights ON (if any off) or OFF (if all on)
    const unlocked = targetLights.filter((c) => state.lights[c.id]?.unlocked);
    if (unlocked.length > 0) {
      const anyOff = unlocked.some((c) => !state.lights[c.id].on);
      for (const c of unlocked) {
        state.lights[c.id].on = anyOff;
        diorama.caveLights.syncLightState(c.id, anyOff, anyOff);
      }
      const first = unlocked[0];
      emitFloat(
        new THREE.Vector3(first.pos[0], first.pos[1] + 0.8, first.pos[2]),
        anyOff ? '洞窟照明 · 全部开启' : '洞窟照明 · 全部关闭',
        anyOff ? '#ffe29c' : '#b8cbd0'
      );
      saveState();
      if (onStateChange) onStateChange();
      return true;
    }

    // 3. No unlocked & cannot afford next: open unlock drawer for the first locked lamp
    if (targetLights[0]) {
      selectedTarget = { kind: 'cave_light', lightId: targetLights[0].id };
      if (onStateChange) onStateChange();
    }
    return false;
  }

  /**
   * Deliver current Surface Traveler cross-layer order!
   */
  function deliverOrder() {
    const order = getActiveOrder();
    if (!order || !canAfford(order.req)) return false;

    spend(order.req);
    const cabinBonus = 1 + Object.values(state.plots).filter((p) => p.type === 'camp_cabin').length * 0.2;
    const goldGain = Math.round(order.rewardGold * cabinBonus);
    state.resources.gold = (state.resources.gold || 0) + goldGain;
    if (order.rewardSap) {
      state.resources.sap = (state.resources.sap || 0) + order.rewardSap;
    }
    state.orderIndex = ((state.orderIndex || 0) + 1) % TRAVELER_ORDERS.length;
    state.ordersCompleted = (state.ordersCompleted || 0) + 1;

    emitFloat(
      new THREE.Vector3(5.2, 2.4, 2.2),
      `订单交付！+${goldGain} 金币${order.rewardSap ? ` +${order.rewardSap} 树汁` : ''}`,
      '#ffe17a'
    );
    saveState();
    if (onStateChange) onStateChange();
    return true;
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

    if (type === 'waterwheel_pump') {
      emitFloatAtSlot(slotId, '水力启动！净水泵向 -1F · 菌菇 ×2', '#8ef2ff');
    } else {
      emitFloatAtSlot(slotId, `建成 ${def.name}`, '#f5d47a');
    }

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

  function upgradeShaft() {
    const cur = getShaftConfig();
    if (!cur.nextCost || !canAfford(cur.nextCost)) return false;

    spend(cur.nextCost);
    state.shaftLevel = Math.min(3, (state.shaftLevel || 1) + 1);
    shaft.setUpgradeLevel(state.shaftLevel);

    const nextCfg = getShaftConfig();
    emitFloat(new THREE.Vector3(SHAFT_POS.x, 4.2, SHAFT_POS.z), `竖井升级 · ${nextCfg.name}`, '#ffe28a');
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
    rec.bounceAnim = { elapsed: 0, duration: 0.28 };

    // Clicking 0F Sun Mother Tree triggers 20s Sunlight Root Nourishment buff for -1F!
    if (slot.type === 'sun_tree') {
      state.sunBuffTimer = 20;
      emitFloatAtSlot(slotId, `+${amount} 木材 · 阳光滋养 -1F 树根！`, '#ffe58f');
    } else {
      const labelMap = { wood: '木材', mushroom: '荧光菌', sap: '树汁', gold: '金币', crystal: '水晶' };
      const colorMap = { wood: '#e7c18c', mushroom: '#8be8cc', sap: '#ffcb72', gold: '#ffd66b', crystal: '#8be8ff' };
      emitFloatAtSlot(slotId, `+${amount} ${labelMap[def.produces]}`, colorMap[def.produces]);
    }

    saveState();
    if (onStateChange) onStateChange();
    return true;
  }

  function boopCritter(critterId) {
    const agent = critters.find((c) => c.id === critterId);
    if (!agent) return false;
    agent.boopAnim = { elapsed: 0, duration: 0.45 };
    const meta = agent.mesh.userData.critter;
    if (agent.cooldown <= 0 && meta) {
      agent.cooldown = 3.5;
      const res = meta.yieldResource;
      state.resources[res] = (state.resources[res] || 0) + 1;
      const label = res === 'mushroom' ? '荧光菌' : '树汁';
      emitFloat(
        new THREE.Vector3(agent.mesh.position.x, LAYER_Y['-1'] + 1.3, agent.mesh.position.z),
        `${meta.name} +1 ${label}`,
        res === 'mushroom' ? '#95f0d4' : '#ffcf7d'
      );
      saveState();
      if (onStateChange) onStateChange();
    }
    return true;
  }

  function scoopRiverBoat() {
    if (!riverBoat) return false;
    riverBoat.rockAnim = { elapsed: 0, duration: 0.5 };
    if (riverBoat.cooldown <= 0) {
      riverBoat.cooldown = 3.0;
      const litBonus = getLitCountForLayer(-2) > 0 ? 1 : 0;
      const gain = 1 + litBonus;
      state.resources.crystal = (state.resources.crystal || 0) + gain;
      state.riverScoops = (state.riverScoops || 0) + 1;
      emitFloat(
        new THREE.Vector3(riverBoat.mesh.position.x, LAYER_Y['-2'] + 1.8, riverBoat.mesh.position.z),
        `河狸船打捞 +${gain} 水晶`,
        '#94f0ff'
      );
      saveState();
      if (onStateChange) onStateChange();
    }
    return true;
  }

  function salvageDriftCrate(crateId) {
    const cr = driftCrates.find((c) => c.id === crateId);
    if (!cr || cr.respawnTimer > 0) return false;

    const lit = getLitCountForLayer(-2) > 0;
    const crystalGain = lit ? 2 : 1;
    const goldGain = lit ? 5 : 2;
    state.resources.crystal = (state.resources.crystal || 0) + crystalGain;
    state.resources.gold = (state.resources.gold || 0) + goldGain;
    state.riverScoops = (state.riverScoops || 0) + 1;

    emitFloat(
      new THREE.Vector3(cr.mesh.position.x, LAYER_Y['-2'] + 1.4, cr.mesh.position.z),
      `暗河捞宝 +${crystalGain} 水晶 +${goldGain} 金币`,
      '#94f0ff'
    );

    cr.mesh.visible = false;
    cr.respawnTimer = 4.5;
    saveState();
    if (onStateChange) onStateChange();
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

  function selectCaveLight(lightId) {
    selectedTarget = { kind: 'cave_light', lightId };
    if (onStateChange) onStateChange();
  }

  function selectOrder() {
    selectedTarget = { kind: 'order' };
    if (onStateChange) onStateChange();
  }

  function clearSelection() {
    selectedTarget = null;
    if (onStateChange) onStateChange();
  }

  function resetProgress() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    window.location.reload();
  }

  // ---------- SIMULATION UPDATES ----------

  function updateProduction(dt) {
    if (state.sunBuffTimer > 0) {
      state.sunBuffTimer = Math.max(0, state.sunBuffTimer - dt);
    }

    const pumping = isWaterPumping();
    const greenhouseBonus = hasSunGreenhouse() ? 1.25 : 1.0;
    const sunRootBonus = state.sunBuffTimer > 0 ? 1.6 : 1.0;

    let changed = false;
    for (const slot of Object.values(state.plots)) {
      const def = BUILDINGS[slot.type];
      if (!def || !def.produces || !def.ratePerMin) continue;

      let mult = (slot.level || 1) * getLayerLightMultiplier(slot.layer);
      if (slot.type === 'root_tap') mult *= sunRootBonus * greenhouseBonus;
      if (slot.type === 'mushroom_bed') mult *= (pumping ? 2.0 : 1.0) * greenhouseBonus;

      const delta = (def.ratePerMin / 60) * dt * mult;
      prodAccum[def.produces] = (prodAccum[def.produces] || 0) + delta;
      if (prodAccum[def.produces] >= 1) {
        const whole = Math.floor(prodAccum[def.produces]);
        prodAccum[def.produces] -= whole;
        state.resources[def.produces] = (state.resources[def.produces] || 0) + whole;
        if (def.produces === 'mushroom' || def.produces === 'sap' || def.produces === 'crystal') {
          state.elevatorPending[def.produces] = (state.elevatorPending[def.produces] || 0) + whole;
        }
        changed = true;
      }
    }
    if (changed && onStateChange) onStateChange();
  }

  function updateElevator(dt) {
    const cfg = getShaftConfig();
    const pumpSpeed = isWaterPumping() ? 1.5 : 1.0;
    const prevCycle = Math.floor(elevatorPhase / (Math.PI * 2));
    elevatorPhase += dt * 0.48 * cfg.speedMult * pumpSpeed;
    const curCycle = Math.floor(elevatorPhase / (Math.PI * 2));

    // Smooth continuous triangle-cosine vertical travel: 0F <-> -1F <-> -2F
    elevatorNormDepth = 0.5 - 0.5 * Math.cos(elevatorPhase);
    elevatorHasCargo = Math.sin(elevatorPhase) < 0; // rising back to 0F with cargo!

    // Each full return to 0F settles transported subterranean goods for Gold!
    if (curCycle > prevCycle) {
      const m = Math.min(state.elevatorPending.mushroom || 0, 4);
      const c = Math.min(state.elevatorPending.crystal || 0, 3);
      if (m > 0 || c > 0) {
        state.elevatorPending.mushroom = Math.max(0, (state.elevatorPending.mushroom || 0) - m);
        state.elevatorPending.crystal = Math.max(0, (state.elevatorPending.crystal || 0) - c);
        const earned = Math.round((m * 2 + c * 6) * cfg.valueMult);
        if (earned > 0) {
          state.resources.gold = (state.resources.gold || 0) + earned;
          emitFloat(new THREE.Vector3(SHAFT_POS.x + 1.8, 2.2, SHAFT_POS.z + 1.5), `电梯运货 +${earned} 金币`, '#ffd86b');
          if (onStateChange) onStateChange();
        }
      }
    }
  }

  function pickFloorSpot(layerId, kind) {
    if (layerId === 0) {
      const spots = [
        [CAMPFIRE_POS.x + 1.6, CAMPFIRE_POS.z - 0.5],
        [4.8, 1.8],
        [-4.2, 1.4],
        [2.6, -2.5],
      ];
      return spots[Math.floor(Math.random() * spots.length)];
    }
    if (layerId === -1) {
      const spots = [
        [-4.5, 0.2],
        [4.4, -0.4],
        [4.8, 2.2],
        [-2.8, -2.6],
      ];
      return spots[Math.floor(Math.random() * spots.length)];
    }
    const spots = [
      [-4.6, -1.6],
      [4.8, -1.2],
      [-3.5, -3.4],
      [3.8, -3.2],
    ];
    return spots[Math.floor(Math.random() * spots.length)];
  }

  function updateResidents(elapsed, dt) {
    for (const r of residents) {
      const yHome = LAYER_Y[r.homeLayer] + 0.04;
      const yTop = LAYER_Y[0] + 0.04;

      if (r.mode === 'climb_up' || r.mode === 'climb_down') {
        // REAL LADDER CLIMBING! Facing the wooden rungs at LADDER_POS, climbing smoothly rung-by-rung!
        r.mesh.position.x = THREE.MathUtils.lerp(r.mesh.position.x, LADDER_POS.x, Math.min(1, dt * 8));
        r.mesh.position.z = THREE.MathUtils.lerp(r.mesh.position.z, LADDER_POS.z + 0.24, Math.min(1, dt * 8));
        r.mesh.rotation.y = Math.PI; // face the ladder rungs

        const dir = r.mode === 'climb_up' ? 1 : -1;
        r.mesh.position.y += dir * r.climbSpeed * dt;
        // Cute alternating rung-climbing rock!
        r.mesh.rotation.z = Math.sin(elapsed * 11 + r.phase) * 0.14;
        if (r.mesh.userData.carry) r.mesh.userData.carry.visible = r.mode === 'climb_up';

        if ((dir > 0 && r.mesh.position.y >= r.climbGoalY) || (dir < 0 && r.mesh.position.y <= r.climbGoalY)) {
          r.mesh.position.y = r.climbGoalY;
          r.mesh.rotation.z = 0;
          if (r.mode === 'climb_up') {
            r.mode = 'deliver_surface';
            r.targetPos.set(5.4, yTop, 1.4);
          } else {
            r.mode = 'wander';
            const [nx, nz] = pickFloorSpot(r.homeLayer, r.kind);
            r.targetPos.set(nx, yHome, nz);
            r.timer = 4.5 + Math.random() * 4.5;
          }
        }
        continue;
      }

      // Horizontal floor walking
      const dx = r.targetPos.x - r.mesh.position.x;
      const dz = r.targetPos.z - r.mesh.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist > 0.22) {
        const step = Math.min(dist, r.speed * dt);
        r.mesh.position.x += (dx / dist) * step;
        r.mesh.position.z += (dz / dist) * step;
        r.mesh.rotation.y = Math.atan2(dx, dz);
        r.mesh.rotation.z = Math.sin(elapsed * 8.5 + r.phase) * 0.08;
        const baseY = r.mode === 'deliver_surface' || r.mode === 'to_ladder_down' ? yTop : yHome;
        r.mesh.position.y = baseY + Math.abs(Math.sin(elapsed * 8.5 + r.phase)) * 0.1;
      } else {
        r.mesh.rotation.z = 0;
        if (r.mode === 'to_ladder_up') {
          r.mode = 'climb_up';
          r.climbGoalY = yTop;
        } else if (r.mode === 'deliver_surface') {
          if (r.mesh.userData.carry) r.mesh.userData.carry.visible = false;
          const bonus = r.kind === 'beaver' ? 5 : 3;
          state.resources.gold = (state.resources.gold || 0) + bonus;
          if (onStateChange) onStateChange();
          r.mode = 'to_ladder_down';
          r.targetPos.set(LADDER_POS.x, yTop, LADDER_POS.z + 0.55);
        } else if (r.mode === 'to_ladder_down') {
          r.mode = 'climb_down';
          r.climbGoalY = yHome;
        } else {
          // Idle wander at home floor
          r.timer -= dt;
          if (r.timer <= 0) {
            if (r.homeLayer < 0 && Math.random() < 0.6) {
              // Head to the wooden ladder to climb up to 0F with subterranean harvest!
              r.mode = 'to_ladder_up';
              r.targetPos.set(LADDER_POS.x, yHome, LADDER_POS.z + 0.55);
              if (r.mesh.userData.carry) r.mesh.userData.carry.visible = true;
            } else {
              const [nx, nz] = pickFloorSpot(r.homeLayer, r.kind);
              r.targetPos.set(nx, yHome, nz);
              r.timer = 2.8 + Math.random() * 3.2;
            }
          }
        }
      }
    }
  }

  function updateTravelers(elapsed, dt) {
    for (const tr of travelers) {
      const dx = tr.targetPos.x - tr.mesh.position.x;
      const dz = tr.targetPos.z - tr.mesh.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.25) {
        const step = Math.min(dist, tr.speed * dt);
        tr.mesh.position.x += (dx / dist) * step;
        tr.mesh.position.z += (dz / dist) * step;
        tr.mesh.rotation.y = Math.atan2(dx, dz);
        tr.mesh.position.y = 0.04 + Math.abs(Math.sin(elapsed * 7 + tr.phase)) * 0.08;
      } else {
        tr.mesh.position.y = 0.04;
        tr.pauseTimer -= dt;
        if (tr.pauseTimer <= 0) {
          tr.pauseTimer = 3.2 + Math.random() * 3.2;
          tr.targetPos.set(
            2.2 + Math.random() * 4.5,
            0.04,
            1.6 + Math.random() * 2.8
          );
        }
      }
    }
  }

  function updateCritters(elapsed, dt) {
    for (const c of critters) {
      if (c.cooldown > 0) c.cooldown = Math.max(0, c.cooldown - dt);
      const dx = c.targetPos.x - c.mesh.position.x;
      const dz = c.targetPos.z - c.mesh.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.2) {
        const step = Math.min(dist, c.speed * dt);
        c.mesh.position.x += (dx / dist) * step;
        c.mesh.position.z += (dz / dist) * step;
        c.mesh.rotation.y = Math.atan2(dx, dz);
      } else {
        c.timer -= dt;
        if (c.timer <= 0) {
          c.timer = 2.0 + Math.random() * 2.6;
          const a = Math.random() * Math.PI * 2;
          const rad = 0.7 + Math.random() * c.radius;
          c.targetPos.set(
            THREE.MathUtils.clamp(c.homeX + Math.cos(a) * rad, -9.5, 9.5),
            0.04,
            THREE.MathUtils.clamp(c.homeZ + Math.sin(a) * rad, -4.5, 5.2)
          );
        }
      }
      let hopY = 0;
      if (c.boopAnim) {
        c.boopAnim.elapsed += dt;
        const t = Math.min(1, c.boopAnim.elapsed / c.boopAnim.duration);
        hopY = Math.sin(t * Math.PI) * 0.55;
        if (t >= 1) c.boopAnim = null;
      }
      c.mesh.position.y = 0.04 + hopY;
    }
  }

  function updateRiverActors(elapsed, dt) {
    const lit = getLitCountForLayer(-2) > 0;
    if (riverBoat) {
      if (riverBoat.cooldown > 0) riverBoat.cooldown = Math.max(0, riverBoat.cooldown - dt);
      const speed = lit ? riverBoat.speed : riverBoat.speed * 0.45;
      riverBoat.x += riverBoat.dir * speed * dt;
      if (riverBoat.x > 9.4) riverBoat.dir = -1;
      if (riverBoat.x < -9.4) riverBoat.dir = 1;

      const z = sampleDioramaRiverZ(riverBoat.x);
      const slope = (sampleDioramaRiverZ(riverBoat.x + riverBoat.dir * 0.4) - z) / 0.4;
      riverBoat.mesh.position.set(riverBoat.x, 0.04 + Math.sin(elapsed * 2.8) * 0.04, z);
      riverBoat.mesh.rotation.y = riverBoat.dir > 0 ? -Math.atan(slope) : Math.PI + Math.atan(slope);

      const rig = riverBoat.mesh.userData.boat;
      if (rig) {
        rig.oarPivot.rotation.y = Math.sin(elapsed * (lit ? 4.4 : 2.2)) * 0.45;
        let rockZ = Math.sin(elapsed * 2.2) * 0.05;
        if (riverBoat.rockAnim) {
          riverBoat.rockAnim.elapsed += dt;
          const t = Math.min(1, riverBoat.rockAnim.elapsed / riverBoat.rockAnim.duration);
          rockZ += Math.sin(t * Math.PI * 3) * (1 - t) * 0.25;
          if (t >= 1) riverBoat.rockAnim = null;
        }
        rig.boatPivot.rotation.x = rockZ;
      }
    }

    // Drifting glowing treasure crates along the river
    for (const cr of driftCrates) {
      if (cr.respawnTimer > 0) {
        cr.respawnTimer = Math.max(0, cr.respawnTimer - dt);
        if (cr.respawnTimer === 0) {
          cr.x = -11.2;
          cr.mesh.visible = true;
        }
        continue;
      }
      cr.x += cr.speed * dt;
      if (cr.x > 11.4) cr.x = -11.4;
      const cz = sampleDioramaRiverZ(cr.x) + Math.sin(elapsed + cr.phase) * 0.35;
      cr.mesh.position.set(cr.x, 0.04 + Math.sin(elapsed * 3.0 + cr.phase) * 0.05, cz);
      cr.mesh.rotation.y = elapsed * 0.8 + cr.phase;
      if (cr.mesh.userData.crystal) {
        cr.mesh.userData.crystal.rotation.y = -elapsed * 1.5;
      }
    }
  }

  function updateVisuals(elapsed, dt) {
    for (const rec of plotRecords.values()) {
      if (rec.marker && rec.marker.visible) {
        const isSel = selectedTarget && selectedTarget.kind === 'slot' && selectedTarget.slotId === rec.def.slotId;
        const isHov = hoveredSlotId === rec.def.slotId;
        const halo = rec.marker.userData.haloMat;
        if (halo) {
          halo.opacity = isSel ? 0.82 : isHov ? 0.62 : 0.26 + 0.12 * Math.sin(elapsed * 2.2);
        }
      }
      if (rec.popAnim && rec.buildingGroup) {
        rec.popAnim.elapsed += dt;
        const t = Math.min(1, rec.popAnim.elapsed / rec.popAnim.duration);
        const s = t < 0.7 ? (t / 0.7) * 1.12 : 1.12 - ((t - 0.7) / 0.3) * 0.12;
        rec.buildingGroup.scale.setScalar(Math.max(0.05, s));
        if (t >= 1) {
          rec.buildingGroup.scale.setScalar(1);
          rec.popAnim = null;
        }
      }
      if (rec.bounceAnim && rec.buildingGroup) {
        rec.bounceAnim.elapsed += dt;
        const t = Math.min(1, rec.bounceAnim.elapsed / rec.bounceAnim.duration);
        const s = 1 + Math.sin(t * Math.PI) * 0.1;
        rec.buildingGroup.scale.set(s, 1 + Math.sin(t * Math.PI) * 0.14, s);
        if (t >= 1) {
          rec.buildingGroup.scale.setScalar(1);
          rec.bounceAnim = null;
        }
      }
      if (rec.buildingGroup && rec.buildingGroup.userData.update) {
        rec.buildingGroup.userData.update(elapsed, dt);
      }
    }
  }

  function update(elapsed, dt, camera) {
    updateProduction(dt);
    updateElevator(dt);
    const pumping = isWaterPumping();
    shaft.update(elapsed, dt, elevatorNormDepth, elevatorHasCargo, pumping);
    diorama.update(elapsed, dt, camera, state.sunBuffTimer > 0);
    updateResidents(elapsed, dt);
    updateTravelers(elapsed, dt);
    updateCritters(elapsed, dt);
    updateRiverActors(elapsed, dt);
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
    getInteractiveObjects: () => interactiveObjects,
    get selectedTarget() {
      return selectedTarget;
    },
    get elevatorNormDepth() {
      return elevatorNormDepth;
    },
    get sunBuffActive() {
      return state.sunBuffTimer > 0;
    },
    isWaterPumping,
    getLitCountForLayer,
    getTotalLitCount,
    getLayerLightMultiplier,
    getActiveOrder,
    getShaftConfig,
    getUpgradeCost,
    canAfford,
    interactCaveLight,
    quickToggleLights,
    deliverOrder,
    buildOnSlot,
    upgradeSlot,
    upgradeShaft,
    harvestSlot,
    boopCritter,
    scoopRiverBoat,
    salvageDriftCrate,
    selectSlot,
    selectShaft,
    selectCaveLight,
    selectOrder,
    clearSelection,
    setHoveredSlot: (id) => {
      hoveredSlotId = id;
    },
    resetProgress,
    update,
  };
}
