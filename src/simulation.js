import * as THREE from 'three';
import {
  BURIED_WONDERS,
  CARVE_TOOLS,
  FREEFORM_FACILITIES,
  INITIAL_STATE,
  STORAGE_KEY,
  TRAVELER_ORDERS,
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

  let activeTool = 'carve'; // 'carve' | 'lamp' | 'build' | 'pan'
  let buildSelection = 'mushroom_bed';
  let selectedModal = null; // null | { kind: 'tool' | 'order' }
  let saveTimer = 0;
  let carveDropAccum = 0;
  let prodAccum = { wood: 0, mushroom: 0, sap: 0, gold: 0, crystal: 0 };

  // Sync saved lanterns, facilities & discovered wonders into 3D world
  world.syncLanterns(state.lanterns);
  world.syncFacilities(state.facilities);
  world.syncDiscoveredWonders(state.discoveredWonders);
  state.carvedAreaPct = world.getCarvedPercent();

  // ---------- LIVING RESIDENTS ROAMING YOUR HAND-SCULPTED CAVES ----------
  const residents = [];
  const snails = [];

  // Visiting Surface Traveler on 0F
  const travelerMesh = createSurfaceTraveler(mats, 0);
  travelerMesh.position.set(5.4, 0.04, -1.6);
  world.root.add(travelerMesh);

  function syncResidents() {
    const hollowCount = state.facilities.filter((f) => f.type === 'moss_hollow').length;
    const want = 2 + hollowCount;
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
      const startY = idx === 1 ? 0.04 : world.findCaveFloorY(0, -2.2) ?? -4.4;
      mesh.position.set(idx === 1 ? -3.0 : -0.8, startY, idx === 1 ? -1.4 : -2.0);
      world.root.add(mesh);
      residents.push({
        mesh,
        isSurface: idx === 1,
        targetX: mesh.position.x,
        targetY: startY,
        phase: idx * 2.1,
        pauseTimer: 1.0 + idx * 0.8,
      });
    }

    // Spawn gentle Glow Snails once the Moss Pond wonder is discovered!
    if (state.discoveredWonders.includes('w_pond') && snails.length === 0) {
      for (let i = 0; i < 2; i++) {
        const sMesh = createGlowSnail(mats, i);
        const fy = world.findCaveFloorY(8.4 + i * 1.2, -5.8) ?? -7.2;
        sMesh.position.set(8.4 + i * 1.2, fy + 0.04, -1.7);
        world.root.add(sMesh);
        snails.push({ mesh: sMesh, baseX: 8.4 + i * 1.2, y: fy + 0.04, ph: i * 2.4 });
      }
    }
  }
  syncResidents();

  function saveState() {
    try {
      state.fieldB64 = world.serializeField();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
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

  // ---------- CORE VERB #1: FREEFORM ORGANIC CAVE SCULPTING! ----------
  function carveAt(wx, wy, silentIfUnreachable = false) {
    if (!world.isNearCarvedSpace(wx, wy, 3.3)) {
      if (!silentIfUnreachable) {
        emitFloat(wx, wy + 0.8, 0.8, '请顺着已挖开的洞口向外自由延展挖掘！', '#f4c094');
      }
      return false;
    }

    const tool = getToolConfig();
    const rx = tool.brushRadius;
    const ry = tool.brushRadius * 0.88;
    const delta = world.carveEllipseRaw(wx, wy, rx, ry, 1.38);
    if (delta <= 0.12) return false;

    world.rebuildSculptedMeshes();
    world.spawnCarveCrumbs(wx, wy, Math.min(14, Math.max(5, Math.round(delta * 0.9))));
    state.carvedAreaPct = world.getCarvedPercent();

    // Reward natural geological materials continuously as you sculpt!
    carveDropAccum += delta;
    if (carveDropAccum >= 6.5) {
      carveDropAccum -= 6.5;
      if (wy > -9) {
        const res = Math.random() < 0.55 ? { wood: 2 } : { sap: 1, mushroom: 1 };
        emitFloat(wx, wy + 0.9, 0.9, addResources(res), '#ffe6a2');
      } else if (wy > -16) {
        const res = Math.random() < 0.5 ? { mushroom: 2, gold: 3 } : { sap: 1, crystal: 1 };
        emitFloat(wx, wy + 0.9, 0.9, addResources(res), '#9cf0d4');
      } else {
        const res = { crystal: 1, gold: 4 };
        emitFloat(wx, wy + 0.9, 0.9, addResources(res), '#8ef2ff');
      }
    }

    // Check if player's custom carved tunnel just broke into any of the 7 buried dreamy wonders!
    for (const w of BURIED_WONDERS) {
      if (state.discoveredWonders.includes(w.id)) continue;
      if (Math.hypot(wx - w.x, wy - w.y) <= w.radius + rx * 0.72) {
        state.discoveredWonders.push(w.id);
        // Gently open a scenic organic alcove right around the discovered wonder!
        world.carveEllipseRaw(w.x, w.y, w.radius + 0.7, w.radius * 0.86, 1.45);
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

  // ---------- CORE VERB #2: FREEFORM HANGING LANTERNS & LIGHT TOGGLING! ----------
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
    // Check if clicking close to an existing lantern -> toggle it!
    const near = state.lanterns.find((l) => Math.hypot(l.x - wx, l.y - wy) < 1.65);
    if (near) return toggleLanternById(near.id);

    const isFree = getLitCount() === 0;
    const cost = isFree ? {} : { sap: 1 };
    if (!canAfford(cost)) {
      emitFloat(wx, wy + 0.6, 0.8, '需要 1 滴琥珀树汁挂上新洞灯', '#f0a686');
      return false;
    }
    spend(cost);
    const style = wy < -14.5 ? 'cyan' : 'amber';
    state.lanterns.push({
      id: `lan_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      x: Number(wx.toFixed(2)),
      y: Number(wy.toFixed(2)),
      style,
      on: true,
    });
    world.syncLanterns(state.lanterns);
    emitFloat(
      wx,
      wy + 0.9,
      0.9,
      style === 'cyan' ? '挂上冰晶微光灯！' : '挂上暖琥珀提灯！',
      style === 'cyan' ? '#92f2ff' : '#ffe498'
    );
    saveState();
    if (onStateChange) onStateChange();
    return true;
  }

  // ---------- CORE VERB #3: FREEFORM BUILDING ANYWHERE ON CARVED CAVE FLOORS! ----------
  function placeFacilityAt(wx, wy, type = buildSelection) {
    const def = FREEFORM_FACILITIES[type];
    if (!def) return false;
    if (!world.isPointOpen(wx, wy)) {
      emitFloat(wx, wy + 0.6, 0.8, '请先挖出足够空间，再把设施摆进洞窟！', '#f4c094');
      return false;
    }
    const floorY = world.findCaveFloorY(wx, wy);
    if (floorY === null) return false;

    const crowded = state.facilities.some((f) => Math.hypot(f.x - wx, f.y - floorY) < 2.3);
    if (crowded) {
      emitFloat(wx, floorY + 1.0, 0.8, '旁边已有设施，请往空旷的洞底摆放', '#f4c094');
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
      type === 'waterwheel_pump' ? '水力水车运转！全地心产速 ×2！' : `建成 ${def.name}！`,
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

  // ---------- 0F SURFACE INTERACTIONS (MOTHER TREE, TOOL UPGRADE, ORDERS) ----------
  function tapSunTree() {
    state.resources.wood = (state.resources.wood || 0) + 2;
    state.sunBuffTimer = 20;
    emitFloat(-8.4, 3.8, -2.0, '+2 木材 · 阳光滋养树根 20s！', '#ffe68e');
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
    emitFloat(0, 2.2, 0.4, `升级成功 · ${next.name}（雕刻范围更大！）`, '#ffe282');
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

  // ---------- PRODUCTION & ORGANIC RESIDENT ROAMING ----------
  function updateProduction(dt) {
    if (state.sunBuffTimer > 0) state.sunBuffTimer = Math.max(0, state.sunBuffTimer - dt);
    const pumpMult = isWaterPumping() ? 2.0 : 1.0;
    const sunMult = state.sunBuffTimer > 0 ? 1.55 : 1.0;

    prodAccum.wood += (8 / 60) * dt;
    let changed = false;

    for (const f of state.facilities) {
      const def = FREEFORM_FACILITIES[f.type];
      if (!def || !def.produces || !def.ratePerMin) continue;

      const nearLit = state.lanterns.some((l) => l.on && Math.hypot(l.x - f.x, l.y - f.y) < 7.5);
      let mult = (f.level || 1) * (nearLit ? 1.45 : 0.85) * pumpMult;
      if (f.type === 'sap_tap') mult *= sunMult;
      if (f.type === 'crystal_rig' && f.y < -15) mult *= 1.4;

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

      const dx = r.targetX - r.mesh.position.x;
      const floorNow = world.findCaveFloorY(r.mesh.position.x, r.mesh.position.y + 0.5);
      if (floorNow !== null && r.mesh.position.y > floorNow + 0.12) {
        // Gently drop down onto newly carved deeper floor!
        r.mesh.position.y = Math.max(floorNow, r.mesh.position.y - 6.5 * dt);
        r.targetY = floorNow;
      }

      const dy = r.targetY - r.mesh.position.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.25) {
        const spd = 2.0 * dt;
        const step = Math.min(dist, spd);
        r.mesh.position.x += (dx / dist) * step;
        const nextFloor = world.findCaveFloorY(r.mesh.position.x, r.mesh.position.y + 0.8);
        if (nextFloor !== null) {
          r.mesh.position.y = THREE.MathUtils.lerp(r.mesh.position.y, nextFloor, Math.min(1, dt * 8));
        } else {
          r.mesh.position.y += (dy / dist) * step;
        }
        r.mesh.rotation.y = dx > 0 ? Math.PI / 2 : -Math.PI / 2;
        r.mesh.rotation.z = Math.sin(elapsed * 8.5 + r.phase) * 0.09;
      } else {
        r.mesh.rotation.z = 0;
        r.pauseTimer -= dt;
        if (r.pauseTimer <= 0) {
          r.pauseTimer = 2.0 + Math.random() * 2.4;
          // Pick a random open spot in the player's sculpted caves & snap to its floor!
          for (let tries = 0; tries < 10; tries++) {
            const rx = r.mesh.position.x + (Math.random() - 0.5) * 10;
            const ry = r.mesh.position.y + (Math.random() - 0.5) * 6;
            const fy = world.findCaveFloorY(rx, ry);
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
    world.update(elapsed, dt, cameraTarget);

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
    isWaterPumping,
    getLitCount,
    canAfford,
    carveAt,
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
