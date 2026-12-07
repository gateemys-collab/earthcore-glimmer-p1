import * as THREE from 'three';
import {
  BEDROCK_DIVIDERS,
  BURIED_WONDERS,
  CARVE_TOOLS,
  FREEFORM_FACILITIES,
  INITIAL_STATE,
  STORAGE_KEY,
  STRATA_LAYERS,
  TRAVELER_ORDERS,
  getLayerIdAtY,
} from './config.js';
import {
  createBeaverWorker,
  createShroomkin,
  createSurfaceArtisan,
  createSurfaceTraveler,
} from './models/characters.js';
import { createGlowSnail } from './models/critters.js';

function loadState() {
  const base = JSON.parse(JSON.stringify(INITIAL_STATE));
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return base;
    return {
      ...base,
      ...saved,
      resources: { ...base.resources, ...(saved.resources || {}) },
      unlockedLayers: Array.isArray(saved.unlockedLayers) ? saved.unlockedLayers : base.unlockedLayers,
      connectors: Array.isArray(saved.connectors) ? saved.connectors : base.connectors,
      lanterns: Array.isArray(saved.lanterns) ? saved.lanterns : base.lanterns,
      facilities: Array.isArray(saved.facilities) ? saved.facilities : base.facilities,
      discoveredWonders: Array.isArray(saved.discoveredWonders) ? saved.discoveredWonders : [],
    };
  } catch {
    return base;
  }
}

export function createSimulation({ mats, world, onStateChange, onFloatingText }) {
  const state = loadState();
  if (state.fieldB64) {
    world.loadSerializedField(state.fieldB64);
    world.rebuildSculptedMeshes();
  }

  let activeTool = 'carve'; // 'carve' | 'connect' | 'lamp' | 'build' | 'pan'
  let buildSelection = 'sap_tap';
  let selectedModal = null; // null | { kind: 'tool' | 'order' | 'connect_divider', dividerId? }
  let saveTimer = 0;
  let carveDropAccum = 0;
  let liftSettleTimer = 6.5;
  let prodAccum = { wood: 0, mushroom: 0, sap: 0, gold: 0, crystal: 0 };

  // Sync 3D world immediately
  world.syncConnectors(state.connectors, state.unlockedLayers);
  world.syncLanterns(state.lanterns);
  world.syncFacilities(state.facilities);
  world.syncDiscoveredWonders(state.discoveredWonders);
  state.carvedAreaPct = world.getCarvedPercent();

  // ---------- LIVING RESIDENTS & SNAILS ----------
  const residents = [];
  const snails = [];

  const travelerMesh = createSurfaceTraveler(mats, 0);
  travelerMesh.position.set(5.4, 0.04, -1.6);
  world.root.add(travelerMesh);

  function syncResidents() {
    const extraCount = state.facilities.filter(
      (f) => f.type === 'moss_hollow' || f.type === 'snail_sanctuary'
    ).length;
    const want = 2 + extraCount;
    while (residents.length < want) {
      const idx = residents.length;
      const mesh =
        idx === 0
          ? createShroomkin(mats, 0)
          : idx === 1
          ? createSurfaceArtisan(mats, 0)
          : idx % 2 === 0
          ? createShroomkin(mats, idx)
          : createBeaverWorker(mats, idx);
      const layerPref = idx === 1 ? 0 : idx % 2 === 0 ? 1 : state.unlockedLayers.includes(2) ? 2 : 1;
      const startY =
        layerPref === 0
          ? 0.04
          : world.findCaveFloorY(0, STRATA_LAYERS[layerPref].midY) ?? STRATA_LAYERS[layerPref].yBot + 0.3;
      mesh.position.set(idx === 1 ? -3.0 : -0.6, startY, idx === 1 ? -1.4 : -2.0);
      world.root.add(mesh);
      residents.push({
        mesh,
        isSurface: idx === 1,
        layer: layerPref,
        targetX: mesh.position.x,
        targetY: startY,
        phase: idx * 2.1,
        pauseTimer: 1.0 + idx * 0.8,
      });
    }

    if (
      (state.discoveredWonders.includes('w2_pond') ||
        state.facilities.some((f) => f.type === 'snail_sanctuary')) &&
      snails.length === 0
    ) {
      for (let i = 0; i < 2; i++) {
        const sMesh = createGlowSnail(mats, i);
        const fy = world.findCaveFloorY(8.2 + i * 1.1, -13.0) ?? -14.8;
        sMesh.position.set(8.2 + i * 1.1, fy + 0.04, -1.7);
        world.root.add(sMesh);
        snails.push({ mesh: sMesh, baseX: 8.2 + i * 1.1, y: fy + 0.04, ph: i * 2.4 });
      }
    }
  }
  syncResidents();

  function saveState() {
    try {
      state.fieldB64 = world.serializeField();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota
    }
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

  function addResources(bag) {
    const labels = { wood: '木材', mushroom: '荧光菌', sap: '树汁', gold: '金币', crystal: '水晶' };
    const parts = [];
    for (const [k, v] of Object.entries(bag || {})) {
      if (!v) continue;
      state.resources[k] = (state.resources[k] || 0) + v;
      parts.push(`+${v} ${labels[k] || k}`);
    }
    return parts.join(' ');
  }

  function emitFloat(x, y, z, text, color = '#fff0c4') {
    if (onFloatingText) onFloatingText(new THREE.Vector3(x, y, z), text, color);
  }

  function getToolConfig() {
    return CARVE_TOOLS[state.toolLevel || 1] || CARVE_TOOLS[1];
  }

  function getActiveOrder() {
    return TRAVELER_ORDERS[(state.orderIndex || 0) % TRAVELER_ORDERS.length];
  }

  function isWaterPumping() {
    return state.facilities.some((f) => f.type === 'waterwheel_pump');
  }

  function getLitCount() {
    return state.lanterns.filter((l) => l.on).length;
  }

  function getNextLockedDivider() {
    return BEDROCK_DIVIDERS.find(
      (d) => state.unlockedLayers.includes(d.fromLayer) && !state.unlockedLayers.includes(d.toLayer)
    );
  }

  // ---------- VERB #1: LAYER-BOUNDED FREEFORM ORGANIC CARVING! ----------
  function carveAt(wx, wy, silentIfBlocked = false) {
    const layerId = getLayerIdAtY(wy);

    if (layerId === -12 || layerId === -23) {
      if (!silentIfBlocked) {
        const divId = layerId === -12 ? 'div_1_2' : 'div_2_3';
        emitFloat(wx, wy + 0.9, 1.0, '硬岩隔层！请用【连接通道】架设竖井梯道打通下一层', '#ffe298');
        selectedModal = { kind: 'connect_divider', dividerId: divId, x: THREE.MathUtils.clamp(wx, -16, 16) };
        if (onStateChange) onStateChange();
      }
      return false;
    }

    if (layerId <= 0 || !state.unlockedLayers.includes(layerId)) {
      if (!silentIfBlocked && layerId > 0) {
        emitFloat(wx, wy + 0.9, 1.0, `需先架设连接竖井打通 -${layerId}F 层！`, '#f4c094');
      }
      return false;
    }

    if (!world.isNearCarvedSpace(wx, wy, 3.3)) {
      if (!silentIfBlocked) {
        emitFloat(wx, wy + 0.8, 0.8, '请顺着本层已挖开的洞口向外自由雕凿！', '#f4c094');
      }
      return false;
    }

    const tool = getToolConfig();
    const rx = tool.brushRadius;
    const ry = tool.brushRadius * 0.86;
    const delta = world.carveRaw(wx, wy, rx, ry, 1.38, false, layerId);
    if (delta <= 0.12) return false;

    world.rebuildSculptedMeshes();
    world.spawnCarveCrumbs(wx, wy, Math.min(14, Math.max(5, Math.round(delta * 0.9))));
    state.carvedAreaPct = world.getCarvedPercent();

    carveDropAccum += delta;
    if (carveDropAccum >= 6.0) {
      carveDropAccum -= 6.0;
      if (layerId === 1) {
        const res = Math.random() < 0.55 ? { wood: 2 } : { sap: 1, wood: 1 };
        emitFloat(wx, wy + 0.9, 0.9, addResources(res), '#ffe6a2');
      } else if (layerId === 2) {
        const res = Math.random() < 0.6 ? { mushroom: 2 } : { sap: 1, gold: 4 };
        emitFloat(wx, wy + 0.9, 0.9, addResources(res), '#9cf0d4');
      } else {
        const res = { crystal: 1, gold: 5 };
        emitFloat(wx, wy + 0.9, 0.9, addResources(res), '#8ef2ff');
      }
    }

    // Check discovery of wonders within this layer!
    for (const w of BURIED_WONDERS) {
      if (w.layer !== layerId || state.discoveredWonders.includes(w.id)) continue;
      if (Math.hypot(wx - w.x, wy - w.y) <= w.radius + rx * 0.72) {
        state.discoveredWonders.push(w.id);
        world.carveRaw(w.x, w.y, w.radius + 0.7, w.radius * 0.82, 1.45, false, layerId);
        world.rebuildSculptedMeshes();
        world.syncDiscoveredWonders(state.discoveredWonders);
        syncResidents();
        const rTxt = addResources(w.reward);
        emitFloat(w.x, w.y + 1.4, 1.0, `发现奇观【${w.name}】！${rTxt}`, '#ffe492');
      }
    }

    if (onStateChange) onStateChange();
    return true;
  }

  // ---------- VERB #2: INSTALL VERTICAL CONNECTORS THROUGH BEDROCK DIVIDERS! ----------
  function installConnector(dividerId, customX = null) {
    const div = BEDROCK_DIVIDERS.find((d) => d.id === dividerId);
    if (!div) return false;
    if (!state.unlockedLayers.includes(div.fromLayer)) {
      emitFloat(0, div.yTop, 1.0, `需先打通 -${div.fromLayer}F 层！`, '#f0a686');
      return false;
    }

    const alreadyUnlockedTo = state.unlockedLayers.includes(div.toLayer);
    // Allow building extra parallel ladder shafts too (at half cost!), or unlocking the new layer at full cost
    const cost = alreadyUnlockedTo
      ? { wood: Math.round(div.cost.wood * 0.6), gold: Math.round(div.cost.gold * 0.6) }
      : div.cost;

    if (!canAfford(cost)) {
      emitFloat(customX ?? div.defaultX, div.yTop, 1.0, `物资不足，无法架设【${div.name}】`, '#f0a686');
      return false;
    }

    const xPos = THREE.MathUtils.clamp(customX !== null ? customX : div.defaultX, -18, 18);
    // Prevent overlapping existing connector at nearly identical X
    if (state.connectors.some((c) => c.dividerId === dividerId && Math.abs(c.x - xPos) < 3.6)) {
      emitFloat(xPos, div.yTop, 1.0, '此处附近已有竖井通道，可换个横向位置架设', '#f4c094');
      return false;
    }

    spend(cost);
    if (!alreadyUnlockedTo) {
      state.unlockedLayers.push(div.toLayer);
    }

    // Ensure upper approach is cleanly carved right above the shaft
    world.carveRaw(xPos, STRATA_LAYERS[div.fromLayer].midY - 0.8, 2.4, 2.2, 1.4, false, div.fromLayer);
    // Bore cleanly through bedrock divider + open cozy organic landing alcove in lower layer!
    world.boreConnectorShaft(xPos, div);

    state.connectors.push({
      id: `conn_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      dividerId: div.id,
      fromLayer: div.fromLayer,
      toLayer: div.toLayer,
      x: Number(xPos.toFixed(2)),
      hasWaterPipe: div.hasWaterPipe,
    });

    // Place a cozy starter unlit/lit lantern right in the newly opened layer landing!
    const toCfg = STRATA_LAYERS[div.toLayer];
    if (!alreadyUnlockedTo) {
      state.lanterns.push({
        id: `lan_entry_${div.toLayer}`,
        x: Number((xPos + 1.4).toFixed(2)),
        y: Number((toCfg.midY + 1.1).toFixed(2)),
        layer: div.toLayer,
        style: toCfg.lampStyle,
        on: true,
      });
    }

    world.syncConnectors(state.connectors, state.unlockedLayers);
    world.syncLanterns(state.lanterns);
    state.carvedAreaPct = world.getCarvedPercent();
    syncResidents();

    emitFloat(
      xPos,
      (div.yTop + div.yBot) * 0.5 + 1.0,
      1.1,
      alreadyUnlockedTo
        ? `新增竖井通道！连接 -${div.fromLayer}F ↔ -${div.toLayer}F`
        : `架设【${div.name}】成功！解锁 ${toCfg.label}·${toCfg.title}！`,
      div.hasWaterPipe ? '#92f2ff' : '#ffe494'
    );

    selectedModal = null;
    saveState();
    if (onStateChange) onStateChange();
    return true;
  }

  // ---------- VERB #3: FREEFORM LANTERNS & TOGGLE ON / OFF ----------
  function toggleLanternById(id) {
    const lan = state.lanterns.find((l) => l.id === id);
    if (!lan) return false;
    lan.on = !lan.on;
    world.syncLanterns(state.lanterns);
    emitFloat(
      lan.x,
      lan.y + 0.8,
      0.8,
      lan.on ? '已开灯 · 微光照亮洞窟！' : '已关灯',
      lan.on ? (lan.style === 'cyan' ? '#92f2ff' : '#ffe498') : '#b6cbd0'
    );
    saveState();
    if (onStateChange) onStateChange();
    return true;
  }

  function placeLanternAt(wx, wy) {
    if (!world.isPointOpen(wx, wy)) {
      emitFloat(wx, wy + 0.6, 0.8, '请先挖开这片泥土，再在洞内挂灯！', '#f4c094');
      return false;
    }
    const near = state.lanterns.find((l) => Math.hypot(l.x - wx, l.y - wy) < 1.65);
    if (near) return toggleLanternById(near.id);

    const isFree = getLitCount() === 0;
    const cost = isFree ? {} : { sap: 1 };
    if (!canAfford(cost)) {
      emitFloat(wx, wy + 0.6, 0.8, '需要 1 滴 -1F 琥珀树汁挂上新洞灯', '#f0a686');
      return false;
    }
    spend(cost);
    const layerId = Math.max(1, getLayerIdAtY(wy));
    const style = layerId >= 3 ? 'cyan' : 'amber';
    state.lanterns.push({
      id: `lan_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      x: Number(wx.toFixed(2)),
      y: Number(wy.toFixed(2)),
      layer: layerId,
      style,
      on: true,
    });
    world.syncLanterns(state.lanterns);
    emitFloat(wx, wy + 0.9, 0.9, style === 'cyan' ? '挂上冰晶微光灯！' : '挂上暖琥珀提灯！', style === 'cyan' ? '#92f2ff' : '#ffe498');
    saveState();
    if (onStateChange) onStateChange();
    return true;
  }

  // ---------- VERB #4: LAYER-SPECIALIZED FREEFORM BUILDING! ----------
  function placeFacilityAt(wx, wy, type = buildSelection) {
    const def = FREEFORM_FACILITIES[type];
    if (!def) return false;
    const layerId = getLayerIdAtY(wy);
    if (layerId !== def.layer) {
      emitFloat(wx, wy + 0.8, 0.9, `【${def.name}】需建在 ${STRATA_LAYERS[def.layer].label} 的洞窟里！`, '#f4c094');
      return false;
    }
    if (!world.isPointOpen(wx, wy)) {
      emitFloat(wx, wy + 0.6, 0.8, '请先在本层挖出空间，再摆放设施！', '#f4c094');
      return false;
    }
    const floorY = world.findCaveFloorY(wx, wy);
    if (floorY === null) return false;

    if (state.facilities.some((f) => Math.hypot(f.x - wx, f.y - floorY) < 2.2)) {
      emitFloat(wx, floorY + 1.0, 0.8, '旁边已有设施，请往旁边空旷的洞底摆放', '#f4c094');
      return false;
    }
    if (!canAfford(def.cost)) {
      emitFloat(wx, floorY + 1.0, 0.8, `资源不足，无法建造【${def.name}】`, '#f0a686');
      return false;
    }

    spend(def.cost);
    state.facilities.push({
      id: `fac_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      type,
      layer: def.layer,
      x: Number(wx.toFixed(2)),
      y: Number(floorY.toFixed(2)),
      level: 1,
    });
    world.syncFacilities(state.facilities);
    syncResidents();

    emitFloat(
      wx,
      floorY + 1.6,
      0.9,
      type === 'waterwheel_pump'
        ? '水力水车运转！青碧净水沿铜管泵回 -2F/-1F，产速 ×2！'
        : `在 ${STRATA_LAYERS[def.layer].label} 建成 ${def.name}！`,
      type === 'waterwheel_pump' ? '#8ef2ff' : '#ffe494'
    );
    saveState();
    if (onStateChange) onStateChange();
    return true;
  }

  function harvestFacilityById(facId) {
    const f = state.facilities.find((x) => x.id === facId);
    if (!f) return false;
    const def = FREEFORM_FACILITIES[f.type];
    if (!def || !def.produces) return false;
    const amt = (def.clickYield || 1) * (f.level || 1);
    const txt = addResources({ [def.produces]: amt });
    emitFloat(f.x, f.y + 1.4, 0.9, txt, '#94f2d8');
    saveState();
    if (onStateChange) onStateChange();
    return true;
  }

  // ---------- 0F SURFACE ACTIONS ----------
  function tapSunTree() {
    state.resources.wood = (state.resources.wood || 0) + 4;
    state.sunBuffTimer = 20;
    emitFloat(-8.6, 3.8, -2.0, '+4 木材 · 阳光滋养 -1F 树根产树汁 ×1.6！', '#ffe68e');
    saveState();
    if (onStateChange) onStateChange();
    return true;
  }

  function upgradeCarveTool() {
    const cur = getToolConfig();
    if (!cur.nextCost || !canAfford(cur.nextCost)) return false;
    spend(cur.nextCost);
    state.toolLevel = Math.min(3, (state.toolLevel || 1) + 1);
    const next = getToolConfig();
    emitFloat(0, 2.2, 0.4, `升级成功 · ${next.name}！`, '#ffe282');
    saveState();
    if (onStateChange) onStateChange();
    return true;
  }

  function deliverOrder() {
    const ord = getActiveOrder();
    if (!ord || !canAfford(ord.req)) return false;
    spend(ord.req);
    state.resources.gold = (state.resources.gold || 0) + ord.rewardGold;
    state.orderIndex = ((state.orderIndex || 0) + 1) % TRAVELER_ORDERS.length;
    state.ordersCompleted = (state.ordersCompleted || 0) + 1;
    emitFloat(6.4, 3.0, -1.6, `订单交付！+${ord.rewardGold} 金币`, '#ffd86b');
    saveState();
    if (onStateChange) onStateChange();
    return true;
  }

  function setActiveTool(t) {
    activeTool = t;
    selectedModal = null;
    if (onStateChange) onStateChange();
  }

  function setBuildSelection(facType) {
    buildSelection = facType;
    activeTool = 'build';
    selectedModal = null;
    if (onStateChange) onStateChange();
  }

  function openModal(m) {
    selectedModal = m;
    if (onStateChange) onStateChange();
  }

  function closeModal() {
    selectedModal = null;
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

  // ---------- CROSS-LAYER PRODUCTION & LIFT DELIVERY CYCLE ----------
  function updateProduction(dt) {
    if (state.sunBuffTimer > 0) state.sunBuffTimer = Math.max(0, state.sunBuffTimer - dt);
    const pumping = isWaterPumping();
    const sunMult = state.sunBuffTimer > 0 ? 1.6 : 1.0;
    const snailBonus = 1 + state.facilities.filter((f) => f.type === 'snail_sanctuary').length * 0.3;

    prodAccum.wood += (8 / 60) * dt;
    let changed = false;

    for (const f of state.facilities) {
      const def = FREEFORM_FACILITIES[f.type];
      if (!def || !def.produces || !def.ratePerMin) continue;

      const nearLit = state.lanterns.some((l) => l.on && Math.hypot(l.x - f.x, l.y - f.y) < 7.5);
      let mult = (f.level || 1) * (nearLit ? 1.45 : 0.85);
      if (f.layer === 1) {
        if (f.type === 'sap_tap') mult *= sunMult;
        if (pumping) mult *= 2.0; // -3F Waterwheel Pump boosts -1F ×2!
      } else if (f.layer === 2) {
        mult *= snailBonus * (pumping ? 2.0 : 1.0); // -3F Waterwheel Pump boosts -2F ×2!
      }
      prodAccum[def.produces] = (prodAccum[def.produces] || 0) + (def.ratePerMin / 60) * dt * mult;
    }

    for (const k of Object.keys(prodAccum)) {
      if (prodAccum[k] >= 1) {
        const w = Math.floor(prodAccum[k]);
        prodAccum[k] -= w;
        state.resources[k] = (state.resources[k] || 0) + w;
        changed = true;
      }
    }

    // Automatic cross-layer Winch Lift Gold Settlement once -2F or -3F is connected!
    if (state.unlockedLayers.length >= 2) {
      liftSettleTimer -= dt * (pumping ? 1.45 : 1.0);
      if (liftSettleTimer <= 0) {
        liftSettleTimer = 8.0;
        const mSell = Math.min(state.resources.mushroom || 0, 2);
        const cSell = Math.min(state.resources.crystal || 0, 1);
        const gain = mSell * 3 + cSell * 8;
        if (gain > 0) {
          state.resources.mushroom -= mSell;
          state.resources.crystal -= cSell;
          state.resources.gold = (state.resources.gold || 0) + gain;
          emitFloat(0.6, 1.8, -0.5, `升降梯运货结算 +${gain} 金币`, '#ffd86b');
          changed = true;
        }
      }
    }

    if (changed && onStateChange) onStateChange();
  }

  function updateLivingActors(elapsed, dt) {
    travelerMesh.position.x = 5.4 + Math.sin(elapsed * 0.48) * 1.1;
    travelerMesh.rotation.y = Math.cos(elapsed * 0.48) > 0 ? Math.PI / 2 : -Math.PI / 2;

    for (const s of snails) {
      s.mesh.position.x = s.baseX + Math.sin(elapsed * 0.35 + s.ph) * 1.2;
      s.mesh.rotation.y = Math.cos(elapsed * 0.35 + s.ph) > 0 ? Math.PI / 2 : -Math.PI / 2;
    }

    for (const r of residents) {
      if (r.isSurface) {
        r.mesh.position.x = -3.4 + Math.sin(elapsed * 0.55 + r.phase) * 2.2;
        r.mesh.rotation.y = Math.cos(elapsed * 0.55 + r.phase) > 0 ? Math.PI / 2 : -Math.PI / 2;
        r.mesh.position.y = 0.04 + Math.abs(Math.sin(elapsed * 7 + r.phase)) * 0.07;
        continue;
      }

      const floorNow = world.findCaveFloorY(r.mesh.position.x, r.mesh.position.y + 0.5);
      if (floorNow !== null && r.mesh.position.y > floorNow + 0.12) {
        r.mesh.position.y = Math.max(floorNow, r.mesh.position.y - 6.5 * dt);
        r.targetY = floorNow;
      }

      const dx = r.targetX - r.mesh.position.x;
      const dist = Math.abs(dx);
      if (dist > 0.25) {
        const step = Math.min(dist, 2.0 * dt);
        r.mesh.position.x += Math.sign(dx) * step;
        const nextFloor = world.findCaveFloorY(r.mesh.position.x, r.mesh.position.y + 0.8);
        if (nextFloor !== null) {
          r.mesh.position.y = THREE.MathUtils.lerp(r.mesh.position.y, nextFloor, Math.min(1, dt * 8));
        }
        r.mesh.rotation.y = dx > 0 ? Math.PI / 2 : -Math.PI / 2;
        r.mesh.rotation.z = Math.sin(elapsed * 8.5 + r.phase) * 0.09;
      } else {
        r.mesh.rotation.z = 0;
        r.pauseTimer -= dt;
        if (r.pauseTimer <= 0) {
          r.pauseTimer = 2.0 + Math.random() * 2.4;
          for (let tries = 0; tries < 10; tries++) {
            const rx = r.mesh.position.x + (Math.random() - 0.5) * 9;
            const fy = world.findCaveFloorY(rx, r.mesh.position.y + 1.0);
            if (fy !== null) {
              r.targetX = rx;
              r.targetY = fy;
              break;
            }
          }
        }
      }
    }
  }

  function update(elapsed, dt, cameraTarget) {
    updateProduction(dt);
    updateLivingActors(elapsed, dt);
    world.update(elapsed, dt, cameraTarget, isWaterPumping());

    saveTimer += dt;
    if (saveTimer >= 5.0) {
      saveTimer = 0;
      saveState();
    }
  }

  return {
    state,
    get activeTool() {
      return activeTool;
    },
    get buildSelection() {
      return buildSelection;
    },
    get selectedModal() {
      return selectedModal;
    },
    getToolConfig,
    getActiveOrder,
    getNextLockedDivider,
    isWaterPumping,
    getLitCount,
    canAfford,
    carveAt,
    installConnector,
    toggleLanternById,
    placeLanternAt,
    placeFacilityAt,
    harvestFacilityById,
    tapSunTree,
    upgradeCarveTool,
    deliverOrder,
    setActiveTool,
    setBuildSelection,
    openModal,
    closeModal,
    resetProgress,
    update,
  };
}
