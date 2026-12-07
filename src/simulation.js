import * as THREE from 'three';
import {
  BEDROCK_DIVIDERS,
  BURIED_WONDERS,
  CARVE_TOOLS,
  ECO_MILESTONES,
  FREEFORM_FACILITIES,
  INITIAL_STATE,
  MAGIC_SPELLS,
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
import { animateCritter, createGlowSnail, createMossBeetle } from './models/critters.js';
import {
  animateSpirit,
  createCrystalButterfly,
  createForestWisp,
  createSporeSprite,
} from './models/spirits.js';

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
      enchantments: Array.isArray(saved.enchantments) ? saved.enchantments : [],
      claimedMilestones: Array.isArray(saved.claimedMilestones) ? saved.claimedMilestones : [],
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

  let activeTool = 'carve'; // 'carve' | 'magic' | 'connect' | 'lamp' | 'build' | 'pan'
  let activeSpell = 'forest'; // 'forest' | 'mushroom' | 'crystal'
  let buildSelection = 'tea_nook';
  let selectedModal = null; // null | { kind: 'tool' | 'order' | 'connect_divider', dividerId?, x? }
  let saveTimer = 0;
  let carveDropAccum = 0;
  let liftSettleTimer = 6.5;
  let prodAccum = { wood: 0, mushroom: 0, sap: 0, gold: 0, crystal: 0 };

  // Sync 3D world immediately
  world.syncConnectors(state.connectors, state.unlockedLayers);
  world.syncLanterns(state.lanterns);
  world.syncEnchantments(state.enchantments);
  world.syncFacilities(state.facilities);
  world.syncDiscoveredWonders(state.discoveredWonders);
  state.carvedAreaPct = world.getCarvedPercent();

  // ---------- LIVING RESIDENTS, CRITTERS & AWAKENED MAGICAL SPIRITS ----------
  const residents = [];
  const livingSpirits = new Map(); // id -> { id, kind, isCritter, mesh, baseX, baseY, floorY, layer, phase, cooldown, boopAnim }

  const travelerMesh = createSurfaceTraveler(mats, 0);
  travelerMesh.position.set(5.4, 0.04, -1.6);
  world.root.add(travelerMesh);

  function spawnSpiritAgent(id, kind, x, floorY, ceilY, layer, variant = 0) {
    if (livingSpirits.has(id)) return;
    let mesh;
    let isCritter = false;
    let y = floorY + 0.04;

    if (kind === 'glow_snail') {
      mesh = createGlowSnail(mats, variant);
      isCritter = true;
    } else if (kind === 'moss_beetle') {
      mesh = createMossBeetle(mats, variant);
      isCritter = true;
    } else if (kind === 'forest_wisp') {
      mesh = createForestWisp(mats, variant);
      y = floorY + 0.72;
    } else if (kind === 'spore_sprite') {
      mesh = createSporeSprite(mats, variant);
      y = floorY + 0.95;
    } else {
      mesh = createCrystalButterfly(mats, variant);
      y = (floorY + ceilY) * 0.52;
    }

    const z = isCritter ? -1.55 : -1.75;
    mesh.position.set(x, y, z);
    world.registerInteractive(mesh, { kind: 'spirit_critter', agentId: id });
    world.root.add(mesh);

    livingSpirits.set(id, {
      id,
      kind,
      isCritter,
      mesh,
      baseX: x,
      baseY: y,
      floorY,
      layer,
      phase: (livingSpirits.size + 1) * 1.9,
      moving: true,
      cooldown: 0,
      boopAnim: null,
    });
  }

  function syncResidentsAndSpirits() {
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

    // Spawn spirits & critters from enchanted Magic Wand groves!
    for (let i = 0; i < state.enchantments.length; i++) {
      const e = state.enchantments[i];
      if (e.spellId === 'forest') {
        spawnSpiritAgent(`sp_wisp_${e.id}`, 'forest_wisp', e.x - 0.55, e.floorY, e.ceilY, e.layer, i);
        if (i % 2 === 0) {
          spawnSpiritAgent(`sp_beetle_${e.id}`, 'moss_beetle', e.x + 0.7, e.floorY, e.ceilY, e.layer, i);
        }
      } else if (e.spellId === 'mushroom') {
        spawnSpiritAgent(`sp_snail_${e.id}`, 'glow_snail', e.x + 0.5, e.floorY, e.ceilY, e.layer, i);
        spawnSpiritAgent(`sp_spore_${e.id}`, 'spore_sprite', e.x - 0.65, e.floorY, e.ceilY, e.layer, i);
      } else {
        spawnSpiritAgent(`sp_bfly1_${e.id}`, 'crystal_butterfly', e.x - 0.45, e.floorY, e.ceilY, e.layer, i);
        spawnSpiritAgent(`sp_bfly2_${e.id}`, 'crystal_butterfly', e.x + 0.65, e.floorY, e.ceilY, e.layer, i + 1);
      }
    }

    // Also spawn Glow Snails when Moss Pond wonder or Snail Pavilion exists
    if (
      state.discoveredWonders.includes('w2_pond') ||
      state.facilities.some((f) => f.type === 'snail_sanctuary')
    ) {
      const fy = world.findCaveFloorY(8.4, -13.0) ?? -14.8;
      spawnSpiritAgent('sp_pond_snail_0', 'glow_snail', 8.2, fy, -11.0, 2, 0);
      spawnSpiritAgent('sp_pond_snail_1', 'glow_snail', 9.2, fy, -11.0, 2, 1);
    }
  }
  syncResidentsAndSpirits();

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

  function recomputeEcoVitality(triggerMilestones = true) {
    let score = Math.round((state.carvedAreaPct || 2) * 0.8);
    score += getLitCount() * 4;
    for (const e of state.enchantments) {
      const sp = MAGIC_SPELLS[e.spellId];
      score += sp ? sp.vitality : 10;
    }
    const uniqueTypes = new Set();
    for (const f of state.facilities) {
      const def = FREEFORM_FACILITIES[f.type];
      score += def ? def.vitality || 8 : 8;
      uniqueTypes.add(f.type);
    }
    // Diversity bonus rewards varied storybook architecture!
    score += uniqueTypes.size * 6;
    score += (state.discoveredWonders || []).length * 5;
    state.ecoVitality = score;

    if (triggerMilestones) {
      for (const m of ECO_MILESTONES) {
        if (score >= m.target && !state.claimedMilestones.includes(m.id)) {
          state.claimedMilestones.push(m.id);
          const txt = addResources(m.reward);
          world.spawnWandSparkles(0, -4.5, 'forest', 22);
          emitFloat(0, -2.5, 1.2, `生机里程碑【${m.title}】！${txt}`, '#ffe894');
        }
      }
    }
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

  function hasObservatory() {
    return state.facilities.some((f) => f.type === 'firefly_observatory');
  }

  function hasHotSpring() {
    return state.facilities.some((f) => f.type === 'hotspring_pavilion');
  }

  function getLitCount() {
    return state.lanterns.filter((l) => l.on).length;
  }

  function getSpiritCount() {
    return livingSpirits.size;
  }

  function getNextLockedDivider() {
    return BEDROCK_DIVIDERS.find(
      (d) => state.unlockedLayers.includes(d.fromLayer) && !state.unlockedLayers.includes(d.toLayer)
    );
  }

  recomputeEcoVitality(false);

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

    for (const w of BURIED_WONDERS) {
      if (w.layer !== layerId || state.discoveredWonders.includes(w.id)) continue;
      if (Math.hypot(wx - w.x, wy - w.y) <= w.radius + rx * 0.72) {
        state.discoveredWonders.push(w.id);
        world.carveRaw(w.x, w.y, w.radius + 0.7, w.radius * 0.82, 1.45, false, layerId);
        world.rebuildSculptedMeshes();
        world.syncDiscoveredWonders(state.discoveredWonders);
        syncResidentsAndSpirits();
        const rTxt = addResources(w.reward);
        emitFloat(w.x, w.y + 1.4, 1.0, `发现奇观【${w.name}】！${rTxt}`, '#ffe492');
      }
    }

    recomputeEcoVitality(true);
    if (onStateChange) onStateChange();
    return true;
  }

  // ---------- VERB #2: ECOLOGICAL MAGIC WAND (SWIPE TO BLOOM LIVING FAIRY GROVES!) ----------
  function castMagicAt(wx, wy, spellId = activeSpell, silentIfClose = false) {
    const spell = MAGIC_SPELLS[spellId] || MAGIC_SPELLS.forest;
    const layerId = getLayerIdAtY(wy);
    if (layerId <= 0 || !world.isPointOpen(wx, wy)) {
      if (!silentIfClose) {
        emitFloat(wx, wy + 0.7, 0.9, '请先挖开洞窟，再用【生态魔杖】在洞内轻轻一划！', '#ffe6a2');
      }
      return false;
    }

    // Keep enchanted groves nicely spaced so swiping creates a continuous fairy forest without clutter!
    if (state.enchantments.some((e) => e.layer === layerId && Math.abs(e.x - wx) < 3.4)) {
      world.spawnWandSparkles(wx, wy, spell.id, 6);
      return false;
    }

    const isFreeFirst = state.enchantments.length === 0;
    const cost = isFreeFirst ? {} : spell.cost;
    if (!canAfford(cost)) {
      if (!silentIfClose) {
        emitFloat(wx, wy + 0.8, 0.9, `施法物资不足，无法施放【${spell.name}】`, '#f0a686');
      }
      return false;
    }

    const floorY = world.findCaveFloorY(wx, wy);
    const ceilY = world.findCaveCeilingY(wx, wy);
    if (floorY === null || ceilY === null) return false;

    spend(cost);
    const node = {
      id: `ench_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      spellId: spell.id,
      layer: layerId,
      x: Number(wx.toFixed(2)),
      y: Number(((floorY + ceilY) * 0.5).toFixed(2)),
      floorY: Number(floorY.toFixed(2)),
      ceilY: Number(ceilY.toFixed(2)),
      seed: Math.floor(Math.abs(wx * 17 + wy * 31) + state.enchantments.length * 13),
    };
    state.enchantments.push(node);

    world.syncEnchantments(state.enchantments);
    world.spawnWandSparkles(wx, (floorY + ceilY) * 0.5, spell.id, 18);
    syncResidentsAndSpirits();
    recomputeEcoVitality(true);

    const msg =
      spell.id === 'forest'
        ? '森灵萤火咒绽放！唤醒萤火虫与森灵小精灵！'
        : spell.id === 'mushroom'
        ? '幽光菌海咒绽放！唤醒荧光蜗牛与伞菌小精灵！'
        : '星晶泉流咒绽放！唤醒水晶彩蝶与星泉水帘！';
    emitFloat(wx, ceilY - 0.3, 1.0, msg, spell.id === 'crystal' ? '#92f4ff' : '#d8ff9e');

    saveState();
    if (onStateChange) onStateChange();
    return true;
  }

  // ---------- INTERACTIVE SPIRIT / CRITTER BOOP REWARD! ----------
  function boopSpiritById(agentId) {
    const ag = livingSpirits.get(agentId);
    if (!ag) return false;
    ag.boopAnim = { elapsed: 0, duration: 0.45 };
    world.spawnWandSparkles(
      ag.mesh.position.x,
      ag.mesh.position.y + 0.3,
      ag.kind === 'crystal_butterfly' ? 'crystal' : ag.kind === 'glow_snail' ? 'mushroom' : 'forest',
      10
    );

    if (ag.cooldown > 0) {
      emitFloat(ag.mesh.position.x, ag.mesh.position.y + 0.9, 0.9, '小精灵开心转了个圈！', '#fff2c4');
      return true;
    }

    ag.cooldown = 8.0;
    const meta = ag.mesh.userData.critter || ag.mesh.userData.spirit;
    const resKey = (meta && meta.yieldResource) || 'gold';
    const amt = resKey === 'gold' ? 5 : 2;
    const txt = addResources({ [resKey]: amt });
    emitFloat(
      ag.mesh.position.x,
      ag.mesh.position.y + 1.0,
      0.9,
      `${meta ? meta.name : '小精灵'}赠礼 ${txt}`,
      resKey === 'crystal' ? '#92f4ff' : '#ffe89c'
    );
    saveState();
    if (onStateChange) onStateChange();
    return true;
  }

  // ---------- VERB #3: INSTALL VERTICAL CONNECTORS THROUGH BEDROCK DIVIDERS! ----------
  function installConnector(dividerId, customX = null) {
    const div = BEDROCK_DIVIDERS.find((d) => d.id === dividerId);
    if (!div) return false;
    if (!state.unlockedLayers.includes(div.fromLayer)) {
      emitFloat(0, div.yTop, 1.0, `需先打通 -${div.fromLayer}F 层！`, '#f0a686');
      return false;
    }

    const alreadyUnlockedTo = state.unlockedLayers.includes(div.toLayer);
    const cost = alreadyUnlockedTo
      ? { wood: Math.round(div.cost.wood * 0.6), gold: Math.round(div.cost.gold * 0.6) }
      : div.cost;

    if (!canAfford(cost)) {
      emitFloat(customX ?? div.defaultX, div.yTop, 1.0, `物资不足，无法架设【${div.name}】`, '#f0a686');
      return false;
    }

    const xPos = THREE.MathUtils.clamp(customX !== null ? customX : div.defaultX, -18, 18);
    if (state.connectors.some((c) => c.dividerId === dividerId && Math.abs(c.x - xPos) < 3.6)) {
      emitFloat(xPos, div.yTop, 1.0, '此处附近已有竖井通道，可换个横向位置架设', '#f4c094');
      return false;
    }

    spend(cost);
    if (!alreadyUnlockedTo) {
      state.unlockedLayers.push(div.toLayer);
    }

    world.carveRaw(xPos, STRATA_LAYERS[div.fromLayer].midY - 0.8, 2.4, 2.2, 1.4, false, div.fromLayer);
    world.boreConnectorShaft(xPos, div);

    state.connectors.push({
      id: `conn_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      dividerId: div.id,
      fromLayer: div.fromLayer,
      toLayer: div.toLayer,
      x: Number(xPos.toFixed(2)),
      hasWaterPipe: div.hasWaterPipe,
    });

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
    syncResidentsAndSpirits();
    recomputeEcoVitality(true);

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

  // ---------- VERB #4: FREEFORM LANTERNS & TOGGLE ON / OFF ----------
  function toggleLanternById(id) {
    const lan = state.lanterns.find((l) => l.id === id);
    if (!lan) return false;
    lan.on = !lan.on;
    world.syncLanterns(state.lanterns);
    recomputeEcoVitality(true);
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
    recomputeEcoVitality(true);
    emitFloat(wx, wy + 0.9, 0.9, style === 'cyan' ? '挂上冰晶微光灯！' : '挂上暖琥珀提灯！', style === 'cyan' ? '#92f2ff' : '#ffe498');
    saveState();
    if (onStateChange) onStateChange();
    return true;
  }

  // ---------- VERB #5: 9 DISTINCT LAYER-SPECIALIZED BUILDINGS WITH VARIANT DIVERSITY! ----------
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
    const sameCount = state.facilities.filter((f) => f.type === type).length;
    state.facilities.push({
      id: `fac_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      type,
      layer: def.layer,
      x: Number(wx.toFixed(2)),
      y: Number(floorY.toFixed(2)),
      level: 1,
      variant: sameCount,
    });
    world.syncFacilities(state.facilities);
    syncResidentsAndSpirits();
    recomputeEcoVitality(true);

    emitFloat(
      wx,
      floorY + 1.6,
      0.9,
      type === 'waterwheel_pump'
        ? '水力水车运转！青碧净水沿铜管泵回 -2F/-1F，产速 ×2！'
        : type === 'hotspring_pavilion'
        ? '秘境晶泉浴亭落成！旅人订单赏金 ×1.5！'
        : `在 ${STRATA_LAYERS[def.layer].label} 建成 ${def.name}！`,
      type === 'waterwheel_pump' || type === 'hotspring_pavilion' ? '#8ef2ff' : '#ffe494'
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
    const bonusGold = Math.round(ord.rewardGold * (hasHotSpring() ? 1.5 : 1.0));
    state.resources.gold = (state.resources.gold || 0) + bonusGold;
    state.orderIndex = ((state.orderIndex || 0) + 1) % TRAVELER_ORDERS.length;
    state.ordersCompleted = (state.ordersCompleted || 0) + 1;
    emitFloat(6.4, 3.0, -1.6, `订单交付！+${bonusGold} 金币`, '#ffd86b');
    saveState();
    if (onStateChange) onStateChange();
    return true;
  }

  function setActiveTool(t) {
    activeTool = t;
    selectedModal = null;
    if (onStateChange) onStateChange();
  }

  function setActiveSpell(spId) {
    if (!MAGIC_SPELLS[spId]) return;
    activeSpell = spId;
    activeTool = 'magic';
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

  // ---------- CROSS-LAYER PRODUCTION, MAGIC GROVE GIFTS & LIFT DELIVERY ----------
  function updateProduction(dt) {
    if (state.sunBuffTimer > 0) state.sunBuffTimer = Math.max(0, state.sunBuffTimer - dt);
    const pumping = isWaterPumping();
    const sunMult = state.sunBuffTimer > 0 ? 1.6 : 1.0;
    const obsMult = hasObservatory() ? 1.5 : 1.0;
    const snailBonus = 1 + state.facilities.filter((f) => f.type === 'snail_sanctuary').length * 0.3;

    prodAccum.wood += (9 / 60) * dt;
    let changed = false;

    // Enchanted Magic Wand groves gently gift natural resources!
    for (const e of state.enchantments) {
      if (e.spellId === 'forest') prodAccum.sap += (5 / 60) * dt * obsMult;
      else if (e.spellId === 'mushroom') prodAccum.mushroom += (6 / 60) * dt * obsMult;
      else prodAccum.crystal += (4 / 60) * dt * obsMult;
    }

    for (const f of state.facilities) {
      const def = FREEFORM_FACILITIES[f.type];
      if (!def || !def.produces || !def.ratePerMin) continue;

      const nearLit = state.lanterns.some((l) => l.on && Math.hypot(l.x - f.x, l.y - f.y) < 7.5);
      const nearEnch = state.enchantments.some((e) => e.layer === f.layer && Math.abs(e.x - f.x) < 5.2);
      let mult = (f.level || 1) * (nearLit ? 1.35 : 0.9) * (nearEnch ? 1.28 : 1.0);
      if (f.layer === 1) {
        if (f.type === 'sap_tap') mult *= sunMult;
        if (pumping) mult *= 2.0;
      } else if (f.layer === 2) {
        mult *= snailBonus * (pumping ? 2.0 : 1.0);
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

    for (const ag of livingSpirits.values()) {
      if (ag.cooldown > 0) ag.cooldown = Math.max(0, ag.cooldown - dt);
      if (ag.isCritter) {
        const nx = ag.baseX + Math.sin(elapsed * 0.36 + ag.phase) * 1.35;
        ag.mesh.position.x = nx;
        const fy = world.findCaveFloorY(nx, ag.floorY + 0.8);
        if (fy !== null) ag.mesh.position.y = fy + 0.04;
        ag.mesh.rotation.y = Math.cos(elapsed * 0.36 + ag.phase) > 0 ? Math.PI / 2 : -Math.PI / 2;
        animateCritter(ag.mesh, elapsed, dt, ag);
      } else {
        const radius = ag.kind === 'crystal_butterfly' ? 1.9 : 1.15;
        const spd = ag.kind === 'crystal_butterfly' ? 0.85 : 0.46;
        ag.mesh.position.x = ag.baseX + Math.sin(elapsed * spd + ag.phase) * radius;
        ag.mesh.position.y = ag.baseY + Math.sin(elapsed * spd * 1.7 + ag.phase) * 0.32;
        ag.mesh.rotation.y = Math.cos(elapsed * spd + ag.phase) > 0 ? Math.PI / 2 : -Math.PI / 2;
        animateSpirit(ag.mesh, elapsed, dt, ag);
      }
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
    get activeSpell() {
      return activeSpell;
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
    getSpiritCount,
    canAfford,
    carveAt,
    castMagicAt,
    boopSpiritById,
    installConnector,
    toggleLanternById,
    placeLanternAt,
    placeFacilityAt,
    harvestFacilityById,
    tapSunTree,
    upgradeCarveTool,
    deliverOrder,
    setActiveTool,
    setActiveSpell,
    setBuildSelection,
    openModal,
    closeModal,
    resetProgress,
    update,
  };
}
