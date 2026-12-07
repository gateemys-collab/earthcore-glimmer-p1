// Core art direction palettes, multi-floor container config, shaft upgrades, buildings & economy
// Palette rule: Strictly NO purple, magenta, fluorescent pink, or cyber-neon hues.

export const LAYER_STEP = 32;

export const LAYER_Y = {
  0: 0,
  '-1': -LAYER_STEP,
  '-2': -LAYER_STEP * 2,
};

export const ELEVATOR_CYCLE_SECONDS = 15;

export const SHAFT_POS = { x: 0, z: -1.4 };

// Layered Ghibli / Shinkai lighting presets (consumed by LayerRegistry plugins)
export const LAYER_THEMES = {
  0: {
    id: 0,
    key: 'surface',
    label: '0F 地表',
    subtitle: '林间大本营',
    icon: 'surface',
    bgHex: 0xcfeaf0,
    skyTopHex: 0x6ec0df,
    skyMidHex: 0xb2e0ec,
    skyHorizonHex: 0xd6eef4,
    fogHex: 0xcfeaf0,
    fogDensity: 0.0108,
    sunColor: 0xffe6b3,
    sunIntensity: 2.25,
    sunOffset: [24, 34, 20],
    hemiSky: 0x7ec8e3,
    hemiGround: 0x5a7d52,
    hemiIntensity: 1.15,
    rimColor: 0x9cd6e8,
    rimIntensity: 0.5,
    exposure: 1.1,
  },
  '-1': {
    id: -1,
    key: 'roots',
    label: '-1F 树根洞',
    subtitle: '树根与苔藓洞窟',
    icon: 'cavern',
    bgHex: 0x132a26,
    skyTopHex: 0x0c1d1a,
    skyMidHex: 0x132a26,
    skyHorizonHex: 0x1c3a34,
    fogHex: 0x132a26,
    fogDensity: 0.0165,
    sunColor: 0x9ed8c4,
    sunIntensity: 0.85,
    sunOffset: [-12, 24, 10],
    hemiSky: 0x26564c,
    hemiGround: 0x342a21,
    hemiIntensity: 1.05,
    rimColor: 0x458072,
    rimIntensity: 0.45,
    exposure: 1.1,
  },
  '-2': {
    id: -2,
    key: 'river',
    label: '-2F 暗河洞',
    subtitle: '暗河与水晶溶洞',
    icon: 'river',
    bgHex: 0x102833,
    skyTopHex: 0x091820,
    skyMidHex: 0x112c38,
    skyHorizonHex: 0x1b4250,
    fogHex: 0x102833,
    fogDensity: 0.0155,
    sunColor: 0xb6edf7,
    sunIntensity: 0.92,
    sunOffset: [14, 26, 12],
    hemiSky: 0x347488,
    hemiGround: 0x22323a,
    hemiIntensity: 1.12,
    rimColor: 0x6ac9de,
    rimIntensity: 0.52,
    exposure: 1.12,
  },
};

// Downward exploration unlock requirements ("向下消耗 -> 向上反哺")
export const LAYER_UNLOCK_INFO = {
  '-2': {
    id: -2,
    title: '向下掘进 · -2F 暗河与水晶溶洞',
    subtitle: '消耗地表与浅层补给打通深层竖井',
    desc: '需要原木加固深层井壁、琥珀树汁作为照明燃料，以及探险金币。打通后将解锁青碧地下暗河、冰蓝水晶簇、河狸小船与水力工坊！',
    cost: { wood: 24, sap: 5, gold: 32 },
  },
};

// Central vertical shaft upgrade tiers (visual + economic boost)
export const SHAFT_UPGRADES = {
  1: {
    level: 1,
    name: '木质绞盘升降梯',
    desc: '连接地表与地心的基础原木升降井，小居民可搭乘它跨层运送特产。',
    speedMult: 1.0,
    valueMult: 1.0,
    maxPassengers: 1,
    nextCost: { gold: 32, wood: 20, mushroom: 6 },
    nextPreview: '升级为【玻璃观光升降梯】：加装清透玻璃护栏与黄铜晶灯，电梯提速 35%、结算金币 +40%。',
  },
  2: {
    level: 2,
    name: '玻璃观光升降梯',
    desc: '镶嵌清透玻璃栏板与黄铜挂灯的观光梯，可同时搭载 2 位地心小居民穿梭井道。',
    speedMult: 1.35,
    valueMult: 1.4,
    maxPassengers: 2,
    nextCost: { gold: 58, wood: 28, sap: 10, mushroom: 12 },
    nextPreview: '升级为【荧光巨藤生态观光梯】：井架缠绕发光苔藤与暖光花苞，提速 70%、结算金币翻倍！',
  },
  3: {
    level: 3,
    name: '荧光巨藤生态观光梯',
    desc: '与地心生态共生的顶阶竖井，发光苔藤攀缘井架与滑轮顶棚，全楼层物流效率翻倍。',
    speedMult: 1.7,
    valueMult: 2.0,
    maxPassengers: 2,
    nextCost: null,
    nextPreview: '已达当前阶段最高等级 · 畅享跨层高速生态运力！',
  },
};

export const RESOURCE_META = {
  gold: { id: 'gold', name: '金币', color: '#d89b32' },
  wood: { id: 'wood', name: '木材', color: '#9c6e44' },
  mushroom: { id: 'mushroom', name: '荧光菌', color: '#58b89c' },
  sap: { id: 'sap', name: '树汁', color: '#d98a36' },
  crystal: { id: 'crystal', name: '水晶', color: '#5cc4dc' },
};

// Building catalog across 0F, -1F, and -2F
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
    desc: '接待地表旅人选购奇物，并将居民乘梯运回的荧光菌与冰蓝水晶售卖换取高额金币。',
    cost: { gold: 28, wood: 18 },
    produces: 'gold',
    ratePerMin: 10,
    clickYield: 2,
    upgradeBase: { gold: 30, wood: 16 },
    tag: '旅人交易',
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
    desc: '沿古老树根导流，滴落收集温润发光的琥珀树汁（也是向下开拓的照明燃料）。',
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
    desc: '掩映在苔藓土坡中的圆窗暖屋，迎来一位会坐电梯上地表交货的菌灵小居民。',
    cost: { wood: 12, mushroom: 5, gold: 12 },
    produces: null,
    residentType: 'shroomkin',
    bonusDesc: '+1 菌灵小居民 · 洞窟暖光加成',
    upgradeBase: { gold: 28, sap: 6 },
    tag: '菌灵居所',
  },
  // ---------- -2F RIVER & CRYSTAL CAVERN BUILDINGS ----------
  crystal_mine: {
    id: 'crystal_mine',
    name: '声波水晶工棚',
    layer: -2,
    desc: '在冰蓝晶脉旁架设暖黄矿灯与采晶木架，持续开采高价值声波水晶，点击可手动采集。',
    cost: { wood: 16, sap: 3, gold: 16 },
    produces: 'crystal',
    ratePerMin: 10,
    clickYield: 1,
    upgradeBase: { gold: 28, wood: 16, crystal: 4 },
    tag: '水晶开采',
  },
  waterwheel_mill: {
    id: 'waterwheel_mill',
    name: '水力水晶工坊',
    layer: -2,
    desc: '借助青碧暗河驱动大木水车自动打磨原石，稳定产出水晶并提升 -2F 全体效率 +20%。',
    cost: { wood: 20, crystal: 4, gold: 22 },
    produces: 'crystal',
    ratePerMin: 14,
    clickYield: 2,
    bonusDesc: '水力驱动 · -2F 全体产速 +20%',
    upgradeBase: { gold: 36, crystal: 8 },
    tag: '水力自动化',
  },
  beaver_dock: {
    id: 'beaver_dock',
    name: '河狸船屋',
    layer: -2,
    desc: '架设在暗河岸边的暖灯木桩船屋，迎入一位河狸船夫乘梯将冰蓝水晶运回地表卖高价。',
    cost: { wood: 18, sap: 4, crystal: 3 },
    produces: null,
    residentType: 'beaver',
    bonusDesc: '+1 河狸船夫 · 跨层运送水晶卖高价',
    upgradeBase: { gold: 34, crystal: 6 },
    tag: '河狸居所',
  },
};

export const BUILD_OPTIONS_BY_LAYER = {
  0: ['camp_cabin', 'lumber_camp', 'curio_shop'],
  '-1': ['mushroom_bed', 'root_collector', 'moss_hollow'],
  '-2': ['crystal_mine', 'waterwheel_mill', 'beaver_dock'],
};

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
  // 0F Surface: 5 stone-ringed plots with mini wooden signposts
  { slotId: 'p0_left_back', layer: 0, x: -6.8, z: -3.2, rotY: 0.18, radius: 1.75 },
  { slotId: 'p0_left_front', layer: 0, x: -8.6, z: 4.2, rotY: 0.32, radius: 1.75 },
  { slotId: 'p0_right_back', layer: 0, x: 6.4, z: -3.2, rotY: -0.18, radius: 1.75 },
  { slotId: 'p0_right_front', layer: 0, x: 5.8, z: 3.9, rotY: -0.28, radius: 1.75 },
  { slotId: 'p0_mid_right', layer: 0, x: 1.6, z: 4.5, rotY: -0.08, radius: 1.75 },

  // -1F Cavern: 6 plots (1 pre-seeded starter mushroom_bed + 5 empty cavern plots)
  { slotId: 'p1_left_mid', layer: -1, x: -6.8, z: 1.8, rotY: 0.22, radius: 1.75, starterType: 'mushroom_bed' },
  { slotId: 'p1_left_far', layer: -1, x: -10.6, z: -1.0, rotY: 0.36, radius: 1.75 },
  { slotId: 'p1_left_back', layer: -1, x: -5.4, z: -3.4, rotY: 0.14, radius: 1.75 },
  { slotId: 'p1_right_mid', layer: -1, x: 6.6, z: 1.8, rotY: -0.22, radius: 1.75 },
  { slotId: 'p1_right_far', layer: -1, x: 10.5, z: -0.8, rotY: -0.34, radius: 1.75 },
  { slotId: 'p1_right_back', layer: -1, x: 5.5, z: -3.4, rotY: -0.16, radius: 1.75 },

  // -2F River & Crystal Cavern: 6 waterfront plots (1 starter crystal_mine + 5 empty riverside plots)
  { slotId: 'p2_left_shore', layer: -2, x: -7.2, z: 0.4, rotY: 0.24, radius: 1.75, starterType: 'crystal_mine' },
  { slotId: 'p2_left_back', layer: -2, x: -5.8, z: -4.0, rotY: 0.16, radius: 1.75 },
  { slotId: 'p2_left_far', layer: -2, x: -11.2, z: -2.2, rotY: 0.36, radius: 1.75 },
  { slotId: 'p2_right_shore', layer: -2, x: 7.2, z: 0.4, rotY: -0.24, radius: 1.75 },
  { slotId: 'p2_right_back', layer: -2, x: 5.8, z: -4.0, rotY: -0.16, radius: 1.75 },
  { slotId: 'p2_right_far', layer: -2, x: 11.0, z: -2.0, rotY: -0.34, radius: 1.75 },
];

export const CAMPFIRE_POS = { x: -4.2, z: 3.3 };

export const INITIAL_STATE = {
  resources: {
    gold: 48,
    wood: 48,
    mushroom: 12,
    sap: 6,
    crystal: 0,
  },
  shaftLevel: 1,
  unlockedLayers: [0, -1],
  elevatorPending: {
    mushroom: 3,
    sap: 1,
    crystal: 0,
  },
  manualHarvests: 0,
  visitedCavern: false,
  visitedRiver: false,
};

export const STORAGE_KEY = 'earthcore_glimmer_p1_save_v1';

// Dynamic guided single-line hint progression
export function getActiveQuestText(state, currentLayer) {
  const built0 = Object.values(state.plots).filter((p) => p && p.layer === 0);
  const built1 = Object.values(state.plots).filter((p) => p && p.layer === -1);
  const built2 = Object.values(state.plots).filter((p) => p && p.layer === -2);
  const hasCabin = built0.some((p) => p.type === 'camp_cabin');
  const hasCollector = built1.some((p) => p.type === 'root_collector');
  const unlocked2 = (state.unlockedLayers || []).includes(-2);
  const hasWheel = built2.some((p) => p.type === 'waterwheel_mill');

  if (currentLayer === -2) {
    if (!hasWheel) {
      return '在青碧暗河旁建造【水力水晶工坊】与【河狸船屋】，也可以轻点游弋的河狸小船捞取水晶！';
    }
    if ((state.shaftLevel || 1) < 2) {
      return '点击中央竖井升级【玻璃观光升降梯】，加速运回冰蓝水晶与荧光菌换取高额金币';
    }
    return '三层立体生态已贯通 · 河狸船夫与菌灵居民正乘梯将地心水晶与菌菇运回地表卖给旅人';
  }
  if (state.manualHarvests < 1 && currentLayer === 0) {
    return '点击左侧【林间伐木营地】手动收割木材，或点击带木牌的石圈空地建造【营地木屋】';
  }
  if (!hasCabin) {
    return currentLayer === 0
      ? '点击 0F 石圈空地，建造一座温馨的【营地木屋】'
      : '可先轻点荧光蜗牛或探索洞窟，也可回 0F 建造【营地木屋】';
  }
  if (!state.visitedCavern) {
    return '点击右侧深度标尺【-1F 树根洞】，沿垂直岩层井道垂降探索地下生态';
  }
  if (!hasCollector) {
    return currentLayer === -1
      ? '在 -1F 建造【树根采集器】储备琥珀树汁，为向下开拓 -2F 暗河准备照明燃料'
      : '切换至【-1F 树根洞】建造【树根采集器】收集琥珀树汁';
  }
  if (!unlocked2) {
    return '点击右侧深度标尺【掘进 -2F】，消耗木材、树汁与金币打通【暗河与水晶溶洞】！';
  }
  if (!hasWheel) {
    return currentLayer === -2
      ? '在青碧暗河旁建造【水力水晶工坊】，也可以点击游弋的河狸小船捞取水晶！'
      : '点击右侧【-2F 暗河洞】乘竖井下潜，建造【水力水晶工坊】与【河狸船屋】';
  }
  if ((state.shaftLevel || 1) < 2) {
    return '点击中央竖井升级【玻璃观光升降梯】，加速运回冰蓝水晶与荧光菌换取高额金币';
  }
  return '三层立体生态已贯通 · 河狸船夫与菌灵居民正乘梯将地心水晶与菌菇运回地表卖给旅人';
}
