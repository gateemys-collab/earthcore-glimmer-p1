import * as THREE from 'three';
import {
  CELL_H,
  INITIAL_STATE,
  PICKAXE_LEVELS,
  ROOM_FACILITIES,
  STORAGE_KEY,
  STRATA_BY_ROW,
  TRAVELER_ORDERS,
  VEIN_META,
  WORKER_COSTS,
  buildInitialCells,
  cellKey,
  cellToWorldCenter,
} from './config.js';
import {
  createBeaverWorker,
  createShroomkin,
  createSurfaceArtisan,
  createSurfaceTraveler,
} from './models/characters.js';

function loadState() {
  const base = JSON.parse(JSON.stringify(INITIAL_STATE));
  base.cells = buildInitialCells();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object' || !saved.cells) return base;
    return {
      ...base,
      ...saved,
      resources: { ...base.resources, ...(saved.resources || {}) },
      cells: { ...base.cells, ...saved.cells },
    };
  } catch {
    return base;
  }
}

export function createSimulation({ mats, world, onStateChange, onFloatingText }) {
  const state = loadState();

  let selectedTarget = null;
  let hoveredKey = null;
  let saveTimer = 0;
  let prodAccum = { wood: 0, mushroom: 0, sap: 0, gold: 0, crystal: 0 };

  const workers = [];
  const travelers = [];

  // Spawn 0F visiting Traveler next to Curio Shop
  const travelerMesh = createSurfaceTraveler(mats, 0);
  travelerMesh.position.set(5.2, 0.04, -1.5);
  world.root.add(travelerMesh);
  travelers.push({ mesh: travelerMesh, baseX: 5.2, ph: 0 });

  // ---------- AUTONOMOUS CHIBI MINERS & LADDER CLIMBERS ----------
  function getTotalWorkerCapacity() {
    const hollowBonus = Object.values(state.cells).filter(
      (c) => c.state === 'dug' && c.facility === 'miner_hollow'
    ).length;
    return (state.hiredWorkers || 1) + hollowBonus;
  }

  function syncWorkers() {
    const want = getTotalWorkerCapacity();
    while (workers.length < want) {
      const idx = workers.length;
      const mesh =
        idx % 3 === 0
          ? createSurfaceArtisan(mats, idx)
          : idx % 3 === 1
          ? createShroomkin(mats, idx)
          : createBeaverWorker(mats, idx);
      const startCenter = cellToWorldCenter(1, 0);
      mesh.position.set(startCenter.x + (idx - 0.5) * 0.9, startCenter.floorY + 0.25, -2.4);
      world.root.add(mesh);
      workers.push({
        id: `worker_${idx}`,
        mesh,
        targetX: startCenter.x,
        targetY: startCenter.floorY + 0.25,
        digTargetKey: null,
        digCooldown: 0,
        phase: idx * 1.9,
        pauseTimer: 0.6 + idx * 0.7,
      });
    }
  }
  syncWorkers();

  function saveState() {
    try {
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

  function isWaterPumping() {
    return Object.values(state.cells).some(
      (c) => c.state === 'dug' && c.facility === 'waterwheel_pump'
    );
  }

  function getDugCount() {
    return Object.values(state.cells).filter((c) => c.state === 'dug').length;
  }

  function getLitCount() {
    return Object.values(state.cells).filter((c) => c.state === 'dug' && c.lit).length;
  }

  function getPickaxeConfig() {
    return PICKAXE_LEVELS[state.pickaxeLevel || 1] || PICKAXE_LEVELS[1];
  }

  function getNextWorkerCost() {
    return WORKER_COSTS[state.hiredWorkers || 1] || null;
  }

  function getActiveOrder() {
    return TRAVELER_ORDERS[(state.orderIndex || 0) % TRAVELER_ORDERS.length];
  }

  // ---------- CORE GAMEPLAY VERB #1: DIG & EXPAND CAVES! ----------
  function digCell(key, byPlayer = true) {
    const cell = state.cells[key];
    if (!cell || cell.state !== 'solid') return false;
    if (!world.isCellReachable(state.cells, cell.row, cell.col)) {
      if (byPlayer) {
        const c = cellToWorldCenter(cell.row, cell.col);
        emitFloat(c.x, c.y + 0.8, 0.8, '需先挖通相邻地洞才能触及', '#f0b892');
      }
      return false;
    }

    const pick = getPickaxeConfig();
    const strata = STRATA_BY_ROW[cell.row];
    const center = cellToWorldCenter(cell.row, cell.col);
    const dmg = byPlayer ? pick.power : Math.max(1, Math.floor(pick.power * 0.75));

    cell.hp = Math.max(0, cell.hp - dmg);
    world.triggerBlockShake(key);
    world.spawnRockDebris(center.x, center.y, strata.rockColor, cell.hp === 0 ? 18 : 8);

    // Dispatch nearest Chibi worker to run/climb over and help dig this block!
    if (byPlayer && workers.length > 0) {
      let best = workers[0];
      let bestD = Infinity;
      for (const w of workers) {
        const d = Math.hypot(w.mesh.position.x - center.x, w.mesh.position.y - center.floorY);
        if (d < bestD) {
          bestD = d;
          best = w;
        }
      }
      best.digTargetKey = key;
    }

    if (cell.hp > 0) {
      if (byPlayer) {
        const tip = pick.level < strata.recPickaxe ? ` (推荐升级 ${PICKAXE_LEVELS[strata.recPickaxe].name})` : '';
        emitFloat(center.x, center.y + 0.9, 0.9, `挖掘 -${dmg} · 剩余 ${cell.hp}${tip}`, '#ffe6a6');
      }
      world.syncGrid(state.cells, selectedTarget?.key, hoveredKey);
      if (onStateChange) onStateChange();
      return true;
    }

    // SHATTERED!! Carve out a brand-new 3D cave chamber!
    cell.state = 'dug';
    cell.lit = false;
    state.totalDug = getDugCount();

    const dropText = addResources(strata.baseDrop);
    let veinText = '';
    let popColor = '#ffe49e';
    if (cell.vein && VEIN_META[cell.vein]) {
      const vm = VEIN_META[cell.vein];
      veinText = ` · 发现${vm.name} ${addResources(vm.drop)}`;
      popColor = vm.color;
    }

    emitFloat(center.x, center.y + 1.1, 0.9, `挖通新洞窟！${dropText}${veinText}`, popColor);

    // Clear worker targets pointing at this now-dug cell
    for (const w of workers) {
      if (w.digTargetKey === key) w.digTargetKey = null;
    }

    world.syncGrid(state.cells, selectedTarget?.key, hoveredKey);
    saveState();
    if (onStateChange) onStateChange();
    return true;
  }

  // ---------- CORE GAMEPLAY VERB #2: SWITCH CAVE LIGHTS ON / OFF! ----------
  function toggleRoomLight(key) {
    const cell = state.cells[key];
    if (!cell || cell.state !== 'dug') return false;
    const center = cellToWorldCenter(cell.row, cell.col);

    if (!cell.lit) {
      const isFreeFirst = getLitCount() === 0;
      const cost = isFreeFirst ? {} : { sap: 1 };
      if (!canAfford(cost)) {
        emitFloat(center.x, center.y + 1.0, 0.6, '需要 1 滴琥珀树汁点亮此洞', '#f0a686');
        selectedTarget = { kind: 'cell_dug', key };
        if (onStateChange) onStateChange();
        return false;
      }
      spend(cost);
      cell.lit = true;
      emitFloat(
        center.x,
        center.y + 1.0,
        0.6,
        isFreeFirst ? '啪！免费点亮第一盏微光灯！' : '已开灯 · 洞窟照亮！',
        cell.row >= 4 ? '#94f2ff' : '#ffe498'
      );
    } else {
      cell.lit = false;
      emitFloat(center.x, center.y + 1.0, 0.6, '已关灯', '#b6cbd0');
    }

    saveState();
    if (onStateChange) onStateChange();
    return true;
  }

  // ---------- CORE GAMEPLAY VERB #3: BUILD & HARVEST INSIDE YOUR CARVED CAVES! ----------
  function buildFacilityInCell(key, facilityId) {
    const cell = state.cells[key];
    const def = ROOM_FACILITIES[facilityId];
    if (!cell || cell.state !== 'dug' || cell.facility || !def) return false;
    if (!def.allowedRows.includes(cell.row)) return false;
    if (!canAfford(def.cost)) return false;

    spend(def.cost);
    cell.facility = facilityId;
    cell.level = 1;
    // Auto-light the room cleanly when building a facility if dark & free, or keep player control
    const center = cellToWorldCenter(cell.row, cell.col);
    if (facilityId === 'waterwheel_pump') {
      emitFloat(center.x, center.y + 1.2, 0.8, '水力水泵启动！全浅层产速 ×2！', '#8ef2ff');
    } else {
      emitFloat(center.x, center.y + 1.2, 0.8, `建成 ${def.name}`, '#ffe28e');
    }

    syncWorkers();
    world.syncGrid(state.cells, selectedTarget?.key, hoveredKey);
    saveState();
    if (onStateChange) onStateChange();
    return true;
  }

  function harvestCellFacility(key) {
    const cell = state.cells[key];
    if (!cell || cell.state !== 'dug' || !cell.facility) return false;
    const def = ROOM_FACILITIES[cell.facility];
    if (!def || !def.produces) return false;

    const amount = (def.clickYield || 1) * (cell.level || 1);
    const bag = { [def.produces]: amount };
    const txt = addResources(bag);
    const center = cellToWorldCenter(cell.row, cell.col);
    emitFloat(center.x, center.y + 1.0, 0.8, txt, '#94f0d8');
    saveState();
    if (onStateChange) onStateChange();
    return true;
  }

  // ---------- SURFACE 0F ACTIONS (SUN TREE, PICKAXE FORGE, WORKER HIRE, ORDERS) ----------
  function tapSunTree() {
    state.resources.wood = (state.resources.wood || 0) + 2;
    state.sunBuffTimer = 20;
    emitFloat(-7.2, 3.6, -2.0, '+2 木材 · 阳光滋养浅层树根 20s！', '#ffe68e');
    saveState();
    if (onStateChange) onStateChange();
    return true;
  }

  function upgradePickaxe() {
    const cur = getPickaxeConfig();
    if (!cur.nextCost || !canAfford(cur.nextCost)) return false;
    spend(cur.nextCost);
    state.pickaxeLevel = Math.min(3, (state.pickaxeLevel || 1) + 1);
    const next = getPickaxeConfig();
    emitFloat(-13.2, 3.2, -1.6, `锻造成功 · ${next.name}（挖掘力 ${next.power}）！`, '#ffe082');
    saveState();
    if (onStateChange) onStateChange();
    return true;
  }

  function hireWorker() {
    const cost = getNextWorkerCost();
    if (!cost || !canAfford(cost)) return false;
    spend(cost);
    state.hiredWorkers = (state.hiredWorkers || 1) + 1;
    syncWorkers();
    emitFloat(0, 2.8, -1.0, `新小矿工入驻！当前 ${getTotalWorkerCapacity()} 名小居民`, '#9ef0d4');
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

  function selectTarget(target) {
    selectedTarget = target;
    world.syncGrid(state.cells, selectedTarget?.key, hoveredKey);
    if (onStateChange) onStateChange();
  }

  function clearSelection() {
    selectedTarget = null;
    world.syncGrid(state.cells, null, hoveredKey);
    if (onStateChange) onStateChange();
  }

  function setHoveredKey(key) {
    if (hoveredKey === key) return;
    hoveredKey = key;
    world.syncGrid(state.cells, selectedTarget?.key, hoveredKey);
  }

  function resetProgress() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    window.location.reload();
  }

  // ---------- PASSIVE PRODUCTION & AUTONOMOUS WORKER AI ----------
  function updateProduction(dt) {
    if (state.sunBuffTimer > 0) {
      state.sunBuffTimer = Math.max(0, state.sunBuffTimer - dt);
    }

    const pumping = isWaterPumping();
    const sunBonus = state.sunBuffTimer > 0 ? 1.55 : 1.0;

    // Gentle passive timber on 0F so player never soft-locks
    prodAccum.wood += (8 / 60) * dt;

    let changed = false;
    for (const cell of Object.values(state.cells)) {
      if (cell.state !== 'dug' || !cell.facility) continue;
      const def = ROOM_FACILITIES[cell.facility];
      if (!def || !def.produces || !def.ratePerMin) continue;

      let mult = (cell.level || 1) * (cell.lit ? 1.45 : 0.75);
      if (cell.row <= 2 && pumping) mult *= 2.0;
      if (cell.facility === 'sap_tap') mult *= sunBonus;

      prodAccum[def.produces] = (prodAccum[def.produces] || 0) + (def.ratePerMin / 60) * dt * mult;
    }

    for (const k of Object.keys(prodAccum)) {
      if (prodAccum[k] >= 1) {
        const whole = Math.floor(prodAccum[k]);
        prodAccum[k] -= whole;
        state.resources[k] = (state.resources[k] || 0) + whole;
        changed = true;
      }
    }
    if (changed && onStateChange) onStateChange();
  }

  function updateWorkers(elapsed, dt) {
    const dugList = Object.values(state.cells).filter((c) => c.state === 'dug');
    const speedMult = isWaterPumping() ? 1.4 : 1.0;

    for (const w of workers) {
      if (w.digCooldown > 0) w.digCooldown = Math.max(0, w.digCooldown - dt);

      // If assigned a solid dig target, walk/climb to an adjacent dug cell & chip it!
      if (w.digTargetKey) {
        const tCell = state.cells[w.digTargetKey];
        if (!tCell || tCell.state !== 'solid') {
          w.digTargetKey = null;
        } else {
          const tc = cellToWorldCenter(tCell.row, tCell.col);
          // Move toward target cell height & horizontal edge
          const destX = tc.x + (w.mesh.position.x < tc.x ? -1.8 : 1.8);
          const destY = tc.floorY + 0.25;
          const dy = destY - w.mesh.position.y;
          const dx = destX - w.mesh.position.x;

          if (Math.abs(dy) > 0.25) {
            // Climb vertically along ladders!
            w.mesh.position.y += Math.sign(dy) * Math.min(Math.abs(dy), 3.4 * speedMult * dt);
            w.mesh.rotation.y = Math.PI;
            w.mesh.rotation.z = Math.sin(elapsed * 12 + w.phase) * 0.14;
          } else if (Math.abs(dx) > 0.35) {
            w.mesh.position.x += Math.sign(dx) * Math.min(Math.abs(dx), 3.8 * speedMult * dt);
            w.mesh.rotation.y = dx > 0 ? Math.PI / 2 : -Math.PI / 2;
            w.mesh.rotation.z = Math.sin(elapsed * 9 + w.phase) * 0.08;
          } else {
            // Swing pickaxe!
            w.mesh.rotation.z = Math.sin(elapsed * 14 + w.phase) * 0.22;
            if (w.digCooldown <= 0) {
              w.digCooldown = 1.45;
              digCell(w.digTargetKey, false);
            }
          }
          continue;
        }
      }

      // Patrol cleanly across all player-dug cave chambers (climbing ladders vertically & walking halls horizontally!)
      const dy = w.targetY - w.mesh.position.y;
      const dx = w.targetX - w.mesh.position.x;
      if (Math.abs(dy) > 0.2) {
        w.mesh.position.y += Math.sign(dy) * Math.min(Math.abs(dy), 2.8 * speedMult * dt);
        w.mesh.rotation.y = Math.PI;
        w.mesh.rotation.z = Math.sin(elapsed * 10 + w.phase) * 0.13;
      } else if (Math.abs(dx) > 0.25) {
        w.mesh.position.x += Math.sign(dx) * Math.min(Math.abs(dx), 2.6 * speedMult * dt);
        w.mesh.rotation.y = dx > 0 ? Math.PI / 2 : -Math.PI / 2;
        w.mesh.rotation.z = Math.sin(elapsed * 8 + w.phase) * 0.08;
      } else {
        w.mesh.rotation.z = 0;
        w.pauseTimer -= dt;
        if (w.pauseTimer <= 0 && dugList.length > 0) {
          w.pauseTimer = 1.8 + Math.random() * 2.4;
          const pickCell = dugList[Math.floor(Math.random() * dugList.length)];
          const c = cellToWorldCenter(pickCell.row, pickCell.col);
          w.targetX = c.x + (Math.random() - 0.5) * 2.2;
          w.targetY = c.floorY + 0.25;
        }
      }
    }

    for (const tr of travelers) {
      tr.mesh.position.x = tr.baseX + Math.sin(elapsed * 0.5 + tr.ph) * 0.9;
      tr.mesh.rotation.y = Math.cos(elapsed * 0.5 + tr.ph) > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
  }

  // Initial sync of all 45 cells
  world.syncGrid(state.cells, null, null);

  function update(elapsed, dt, cameraTarget) {
    updateProduction(dt);
    updateWorkers(elapsed, dt);
    world.update(elapsed, dt, state.cells, cameraTarget);

    saveTimer += dt;
    if (saveTimer >= 5.0) {
      saveTimer = 0;
      saveState();
    }
  }

  return {
    state,
    get selectedTarget() {
      return selectedTarget;
    },
    getTotalWorkerCapacity,
    getDugCount,
    getLitCount,
    getPickaxeConfig,
    getNextWorkerCost,
    getActiveOrder,
    isWaterPumping,
    canAfford,
    digCell,
    toggleRoomLight,
    buildFacilityInCell,
    harvestCellFacility,
    tapSunTree,
    upgradePickaxe,
    hireWorker,
    deliverOrder,
    selectTarget,
    clearSelection,
    setHoveredKey,
    resetProgress,
    update,
  };
}
