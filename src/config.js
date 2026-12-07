// Core art direction palettes, layered lighting, building catalog, plots & economy config
// Palette rule: Strictly NO purple, magenta, fluorescent pink, or cyber-neon hues.

export const LAYER_Y = {
  0: 0,
  '-1': -45,
};

export const ELEVATOR_CYCLE_SECONDS = 15;

export const SHAFT_POS = { x: 0, z: -1.4 };

// Layered Ghibli / Shinkai lighting presets
export const LAYER_THEMES = {
  0: {
    id: 0,
    label: '0F 地表',
    subtitle: '林间大本营',
    bgHex: 0xcfeaf0,
    skyTopHex: 0x6ec0df,
    skyMidHex: 0xaedee9,
    skyHorizonHex: 0xdff2f5,
    fogHex: 0xcfeaf0,
    fogNear: 50,
    fogFar: 120,
    sunColor: 0xffe6b3,
    sunIntensity: 2.2,
    sunOffset: [22, 31, 18],
    hemiSky: 0x7ec8e3,
    hemiGround: 0x5a7d52,
    hemiIntensity: 1.15,
    rimColor: 0x9cd6e8,
    rimIntensity: 0.48,
    exposure: 1.1,
  },
  '-1': {
    id: -1,
    label: '-1F 树根洞',
    subtitle: '树根与苔藓洞窟',
    bgHex: 0x132a26,
    skyTopHex: 0x0d201d,
    skyMidHex: 0x15312c,
    skyHorizonHex: 0x20443c,
    fogHex: 0x132a26,
    fogNear: 42,
    fogFar: 105,
    sunColor: 0x9ed8c4,
    sunIntensity: 0.85,
    sunOffset: [-12, 26, 10],
    hemiSky: 0x28594f,
    hemiGround: 0x352c23,
    hemiIntensity: 1.1,
    rimColor: 0x458072,
    rimIntensity: 0.48,
    exposure: 1.1,
  },
};

export const RESOURCE_META = {
  gold: { id: 'gold', name: '金币', color: '#d89b32' },
  wood: { id: 'wood', name: '木材', color: '#9c6e44' },
  mushroom: { id: 'mushroom', name: '荧光菌', color: '#58b89c' },
  sap: { id: 'sap', name: '树汁', color: '#d98a36' },
};

// Building catalog
export const BUILDINGS = {
  lumber_camp: {
    id: 'lumber_camp',
    name: '林间伐木营地',
    layer: 0,
    desc: '持续采伐林间原木，点击可手动加速收割木材。',
    cost: { gold: 18, wood: 10 },
    produces: 'wood',
    ratePerMin: 12,
    clickYield: 1,
    upgradeBase: { gold: 22, wood: 14 },
    tag: '木材产出',
  },
  curio_shop: {
    id: 'curio_shop',
    name: '奇物杂货站',
    layer: 0,
    desc: '自动将木材与升降梯运回的地心特产售卖换取金币。',
    cost: { gold: 28, wood: 18 },
    produces: 'gold',
    ratePerMin: 10,
    clickYield: 2,
    upgradeBase: { gold: 30, wood: 16 },
    tag: '自动售卖',
  },
  camp_cabin: {
    id: 'camp_cabin',
    name: '营地木屋',
    layer: 0,
    desc: '温暖的林间居所，入住一位戴草帽的小工匠加快搬运与采伐。',
    cost: { gold: 15, wood: 14 },
    produces: null,
    residentType: 'artisan',
    bonusDesc: '+1 地表小工匠 · 全体产速 +15%',
    upgradeBase: { gold: 26, wood: 20 },
    tag: '居民住所',
  },
  mushroom_bed: {
    id: 'mushroom_bed',
    name: '荧光菌圃',
    layer: -1,
    desc: '在腐殖土床中培育发光伞菌，点击可手动采收荧光菌。',
    cost: { wood: 12, gold: 10 },
    produces: 'mushroom',
    ratePerMin: 14,
    clickYield: 1,
    upgradeBase: { gold: 20, wood: 12 },
    tag: '荧光菌产出',
  },
  root_collector: {
    id: 'root_collector',
    name: '树根采集器',
    layer: -1,
    desc: '沿古老树根导流，滴落收集温润发光的琥珀树汁。',
    cost: { wood: 14, mushroom: 4 },
    produces: 'sap',
    ratePerMin: 10,
    clickYield: 1,
    upgradeBase: { gold: 24, mushroom: 8 },
    tag: '琥珀树汁',
  },
  moss_hollow: {
    id: 'moss_hollow',
    name: '苔藓树洞屋',
    layer: -1,
    desc: '掩映在苔藓土坡中的圆窗暖屋，迎来一位可爱的菌灵小居民。',
    cost: { wood: 12, mushroom: 5, gold: 12 },
    produces: null,
    residentType: 'shroomkin',
    bonusDesc: '+1 菌灵小居民 · 洞窟暖光加成',
    upgradeBase: { gold: 28, sap: 6 },
    tag: '菌灵居所',
  },
};

export const BUILD_OPTIONS_BY_LAYER = {
  0: ['camp_cabin', 'lumber_camp', 'curio_shop'],
  '-1': ['mushroom_bed', 'root_collector', 'moss_hollow'],
};

// Preset fixed initial structures & interactive buildable plots on 0F and -1F
// Arranged horizontally left & right of central shaft (0, -1.4) for wide 16:9 composition
export const INITIAL_STRUCTURES = [
  {
    slotId: 's0_lumber_init',
    layer: 0,
    type: 'lumber_camp',
    x: -10.8,
    z: 0.4,
    rotY: 0.24,
    fixed: true,
    level: 1,
  },
  {
    slotId: 's0_shop_init',
    layer: 0,
    type: 'curio_shop',
    x: 10.6,
    z: 0.5,
    rotY: -0.26,
    fixed: true,
    level: 1,
  },
];

export const BUILD_PLOTS = [
  // 0F Surface: 5 glowing plots cleanly placed on the flat inner meadow flanking the shaft
  { slotId: 'p0_left_back', layer: 0, x: -6.8, z: -3.2, rotY: 0.18, radius: 1.75 },
  { slotId: 'p0_left_front', layer: 0, x: -8.6, z: 4.2, rotY: 0.32, radius: 1.75 },
  { slotId: 'p0_right_back', layer: 0, x: 6.4, z: -3.2, rotY: -0.18, radius: 1.75 },
  { slotId: 'p0_right_front', layer: 0, x: 5.8, z: 3.9, rotY: -0.28, radius: 1.75 },
  { slotId: 'p0_mid_right', layer: 0, x: 1.6, z: 4.5, rotY: -0.08, radius: 1.75 },

  // -1F Cavern: 6 plots (1 pre-seeded starter mushroom_bed + 5 empty glowing cavern plots)
  { slotId: 'p1_left_mid', layer: -1, x: -6.8, z: 1.8, rotY: 0.22, radius: 1.75, starterType: 'mushroom_bed' },
  { slotId: 'p1_left_far', layer: -1, x: -10.6, z: -1.0, rotY: 0.36, radius: 1.75 },
  { slotId: 'p1_left_back', layer: -1, x: -5.4, z: -3.4, rotY: 0.14, radius: 1.75 },
  { slotId: 'p1_right_mid', layer: -1, x: 6.6, z: 1.8, rotY: -0.22, radius: 1.75 },
  { slotId: 'p1_right_far', layer: -1, x: 10.5, z: -0.8, rotY: -0.34, radius: 1.75 },
  { slotId: 'p1_right_back', layer: -1, x: 5.5, z: -3.4, rotY: -0.16, radius: 1.75 },
];

export const CAMPFIRE_POS = { x: -4.2, z: 3.3 };

export const INITIAL_STATE = {
  resources: {
    gold: 48,
    wood: 48,
    mushroom: 12,
    sap: 6,
  },
  elevatorPending: {
    mushroom: 3,
    sap: 1,
  },
  manualHarvests: 0,
  visitedCavern: false,
};

export const STORAGE_KEY = 'earthcore_glimmer_p1_save_v1';

// Dynamic guided single-line hint progression
export function getActiveQuestText(state, currentLayer) {
  const built0 = Object.values(state.plots).filter((p) => p && p.layer === 0);
  const built1 = Object.values(state.plots).filter((p) => p && p.layer === -1);
  const hasCabin = built0.some((p) => p.type === 'camp_cabin');
  const hasCollector = built1.some((p) => p.type === 'root_collector');
  const hasHollow = built1.some((p) => p.type === 'moss_hollow');

  if (state.manualHarvests < 1 && currentLayer === 0) {
    return '点击左侧【林间伐木营地】手动收割木材，或点击发光空地建造【营地木屋】';
  }
  if (!hasCabin) {
    return currentLayer === 0
      ? '点击 0F 发光空地基座，建造一座温馨的【营地木屋】'
      : '可先探索洞窟，或切换回 0F 地表建造【营地木屋】';
  }
  if (!state.visitedCavern) {
    return '点击右侧深度标尺【-1F 树根洞】，乘视角垂降探索地心苔藓洞窟';
  }
  if (!hasCollector) {
    return currentLayer === -1
      ? '在 -1F 树根洞点击发光空地，建造【树根采集器】收集琥珀树汁'
      : '切换至【-1F 树根洞】建造【树根采集器】以产出琥珀树汁';
  }
  if (!hasHollow) {
    return currentLayer === -1
      ? '建造一座【苔藓树洞屋】，迎接新的菌灵小居民照亮洞窟'
      : '回到【-1F 树根洞】建造【苔藓树洞屋】，点亮地心微光';
  }
  return '自由扩建 0F 与 -1F 营地 · 升降梯每 15 秒自动将地心特产运回地表结算金币';
}
