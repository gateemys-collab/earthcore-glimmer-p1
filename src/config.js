// =========================================================================
// 《地心微光》唯美治愈 · 多分层有机洞穴雕刻 + 跨层连接工具与生态循环配置
// 严格视觉规范：吉卜力/新海诚暖冷光影 + 丁达尔光束，严禁紫色/品红/霓虹
// =========================================================================

export const FIELD_NX = 92;
export const FIELD_NY = 56;
export const FIELD_MIN_X = -28;
export const FIELD_MAX_X = 28;
export const FIELD_MAX_Y = 0.0;
export const FIELD_MIN_Y = -26.5;
export const CAVE_DEPTH = 5.4;

// 3 Distinct Subterranean Strata Bands separated by natural undulating Bedrock Dividers!
// Players carve organic shapes freely WITHIN each layer, and install Connecting Shafts/Pipes to link layers!
export const STRATA_LAYERS = {
  1: {
    id: 1,
    label: '-1F 树根层',
    title: '树根与琥珀洞窟',
    yTop: -1.4,
    yBot: -7.6,
    midY: -4.5,
    unlockedByDefault: true,
    lampStyle: 'amber',
    role: '产琥珀树汁（照明与打通燃料）',
  },
  2: {
    id: 2,
    label: '-2F 菌谷层',
    title: '苔藓与荧光菌谷',
    yTop: -9.8,
    yBot: -16.0,
    midY: -12.9,
    unlockedByDefault: false,
    lampStyle: 'amber',
    role: '产荧光菌与蜗牛生态（乘梯运往地表）',
  },
  3: {
    id: 3,
    label: '-3F 暗河层',
    title: '青碧暗河与水晶溶洞',
    yTop: -18.2,
    yBot: -24.8,
    midY: -21.5,
    unlockedByDefault: false,
    lampStyle: 'cyan',
    role: '产高价水晶与暗河水力（泵水反哺上两层 ×2）',
  },
};

// Natural Bedrock Dividers separating the 3 subterranean layers (pierced ONLY by installing Connecting Tools!)
export const BEDROCK_DIVIDERS = [
  {
    id: 'div_1_2',
    fromLayer: 1,
    toLayer: 2,
    yTop: -7.6,
    yBot: -9.8,
    defaultX: 0.0,
    name: '木梯与绞盘竖井',
    desc: '打通 -1F 与 -2F 之间的青苔硬岩隔层，架设可攀爬木梯与货运绞盘，解锁【-2F 苔藓与荧光菌谷】并自动把菌菇运往地表！',
    cost: { wood: 12, sap: 2, gold: 14 },
    hasWaterPipe: false,
  },
  {
    id: 'div_2_3',
    fromLayer: 2,
    toLayer: 3,
    yTop: -16.0,
    yBot: -18.2,
    defaultX: 0.0,
    name: '深层升降梯与水力铜管',
    desc: '打通 -2F 与 -3F 之间的蓝晶硬岩隔层，架设深层升降梯与透明水力铜管，解锁【-3F 青碧暗河与水晶溶洞】并把净水抽回上层！',
    cost: { wood: 12, sap: 3, mushroom: 4, gold: 20 },
    hasWaterPipe: true,
  },
];

export function getLayerIdAtY(y) {
  if (y > -1.4) return 0;
  if (y >= -7.6) return 1;
  if (y > -9.8) return -12; // Bedrock Divider 1-2
  if (y >= -16.0) return 2;
  if (y > -18.2) return -23; // Bedrock Divider 2-3
  if (y >= -24.8) return 3;
  return -99; // Deepest bedrock
}

export const CAMERA_PRESETS = {
  start: { x: 0, y: -4.2, distance: 32, phi: Math.PI / 2.24, theta: 0.0 },
  surface: { x: 0, y: -0.8, distance: 30, phi: Math.PI / 2.32, theta: 0.0 },
  layer1: { x: 0, y: -4.6, distance: 31, phi: Math.PI / 2.22, theta: 0.0 },
  layer2: { x: 0, y: -12.6, distance: 31, phi: Math.PI / 2.16, theta: 0.0 },
  layer3: { x: 0, y: -20.6, distance: 32, phi: Math.PI / 2.14, theta: 0.0 },
};

export const DEPTH_THEMES = {
  surface: {
    bgHex: 0xbfe6f0,
    skyTopHex: 0x5caee0,
    skyMidHex: 0x9cd8ec,
    skyHorizonHex: 0xe2f4f5,
    fogHex: 0xcdeaf0,
    fogDensity: 0.0024,
    sunColor: 0xffe6b3,
    sunIntensity: 2.2,
    hemiSky: 0x86cde6,
    hemiGround: 0x5d7e54,
    hemiIntensity: 1.08,
  },
  shallow: {
    bgHex: 0x1e3834,
    skyTopHex: 0x1a312e,
    skyMidHex: 0x23423c,
    skyHorizonHex: 0x172b28,
    fogHex: 0x1c3430,
    fogDensity: 0.0032,
    sunColor: 0xffe2ad,
    sunIntensity: 1.18,
    hemiSky: 0x42756a,
    hemiGround: 0x3b2f24,
    hemiIntensity: 0.82,
  },
  deep: {
    bgHex: 0x102733,
    skyTopHex: 0x0d212b,
    skyMidHex: 0x153543,
    skyHorizonHex: 0x0b1c25,
    fogHex: 0x102733,
    fogDensity: 0.0036,
    sunColor: 0xd8f4ff,
    sunIntensity: 0.92,
    hemiSky: 0x367588,
    hemiGround: 0x1c2b33,
    hemiIntensity: 0.78,
  },
};

// Shared model compatibility aliases
export const LAYER_Y = { 0: 0, '-1': -4.5, '-2': -21.5 };
export const LAYER_THEMES = { 0: DEPTH_THEMES.surface, '-1': DEPTH_THEMES.shallow, '-2': DEPTH_THEMES.deep };
export const SHAFT_POS = { x: 0, z: -1.6 };
export const CAMPFIRE_POS = { x: 4.2, z: -1.8 };
export const CAVE_LIGHTS = [];

export const RESOURCE_META = {
  gold: { id: 'gold', name: '金币' },
  wood: { id: 'wood', name: '木材' },
  mushroom: { id: 'mushroom', name: '荧光菌' },
  sap: { id: 'sap', name: '树汁' },
  crystal: { id: 'crystal', name: '水晶' },
};

// Layer-specific Buried Dreamy Subterranean Wonders (centered neatly inside each horizontal stratum!)
export const BURIED_WONDERS = [
  // -1F Root & Amber Stratum
  {
    id: 'w1_roots',
    layer: 1,
    kind: 'root_spring',
    name: '巨母树琥珀古根',
    x: -9.0,
    y: -4.8,
    radius: 2.3,
    clueColor: 0xffc86b,
    reward: { sap: 5, wood: 8 },
  },
  {
    id: 'w1_chest',
    layer: 1,
    kind: 'chest',
    name: '林间古旅人木箱',
    x: 9.4,
    y: -5.0,
    radius: 2.2,
    clueColor: 0xffe280,
    reward: { gold: 24, wood: 8, sap: 2 },
  },
  // -2F Moss & Mushroom Stratum
  {
    id: 'w2_pond',
    layer: 2,
    kind: 'moss_pond',
    name: '苔藓荧光蜗牛秘池',
    x: 8.8,
    y: -13.2,
    radius: 2.4,
    clueColor: 0x8ef0cf,
    reward: { mushroom: 7, wood: 8, gold: 18 },
  },
  {
    id: 'w2_grove',
    layer: 2,
    kind: 'spore_grove',
    name: '幽光伞菌秘谷',
    x: -9.6,
    y: -13.0,
    radius: 2.4,
    clueColor: 0x92f0d4,
    reward: { mushroom: 8, wood: 8, sap: 3 },
  },
  // -3F Subterranean River & Crystal Stratum
  {
    id: 'w3_river',
    layer: 3,
    kind: 'river_spring',
    name: '青碧地下暗河泉眼',
    x: 0.4,
    y: -21.8,
    radius: 2.8,
    clueColor: 0x72e6f7,
    reward: { crystal: 5, wood: 8, gold: 26 },
  },
  {
    id: 'w3_crystal_l',
    layer: 3,
    kind: 'crystal_geode',
    name: '冰蓝声波水晶洞',
    x: -10.8,
    y: -21.6,
    radius: 2.5,
    clueColor: 0x92f0ff,
    reward: { crystal: 6, gold: 20 },
  },
  {
    id: 'w3_crystal_r',
    layer: 3,
    kind: 'crystal_geode',
    name: '霜白共鸣水晶簇',
    x: 11.2,
    y: -21.6,
    radius: 2.5,
    clueColor: 0xc2f6ff,
    reward: { crystal: 6, gold: 20 },
  },
];

export const CARVE_TOOLS = {
  1: {
    level: 1,
    name: '柔光小铲',
    brushRadius: 2.05,
    desc: '自由雕凿柔和圆润的树洞与拱形通道（半径 2.05）。',
    nextCost: { wood: 14, gold: 18 },
  },
  2: {
    level: 2,
    name: '琥珀微光镐',
    brushRadius: 2.55,
    desc: '扩大层内自由雕刻半径至 2.55，快速雕出宽敞的地下拱厅！',
    nextCost: { wood: 22, sap: 5, crystal: 3, gold: 38 },
  },
  3: {
    level: 3,
    name: '星辉水晶凿',
    brushRadius: 3.05,
    desc: '大师级地心雕刻工具（半径 3.05），一笔勾勒出壮丽的吉卜力地下奇观！',
    nextCost: null,
  },
};

// Layer-Specialized Freeform Facilities (distinct ecological role per layer + strong cross-layer loop!)
export const FREEFORM_FACILITIES = {
  sap_tap: {
    id: 'sap_tap',
    name: '树汁导管',
    layer: 1,
    layerLabel: '-1F',
    cost: { wood: 8, gold: 6 },
    produces: 'sap',
    ratePerMin: 14,
    clickYield: 2,
    tag: '-1F 照明燃料',
    desc: '放在 -1F 树根层收集【琥珀树汁】（全地心挂灯与打通隔层的核心燃料），受 0F 阳光滋养 ×1.6！',
  },
  moss_hollow: {
    id: 'moss_hollow',
    name: '树洞小屋',
    layer: 1,
    layerLabel: '-1F',
    cost: { wood: 12, sap: 2, gold: 10 },
    produces: null,
    addsResident: true,
    tag: '+1 爬梯小居民',
    desc: '建在 -1F 树根层的圆窗暖屋，迎来一位小居民顺着你架设的木梯与升降梯穿梭各层！',
  },
  mushroom_bed: {
    id: 'mushroom_bed',
    name: '荧光菌圃',
    layer: 2,
    layerLabel: '-2F',
    cost: { wood: 10, sap: 2, gold: 10 },
    produces: 'mushroom',
    ratePerMin: 16,
    clickYield: 2,
    tag: '-2F 灌溉 ×2',
    desc: '建在 -2F 苔藓菌谷培育高产荧光菌，由升降梯运回地表售卖；获 -3F 水力泵水灌溉后产速 ×2！',
  },
  snail_sanctuary: {
    id: 'snail_sanctuary',
    name: '蜗牛苔藓屋',
    layer: 2,
    layerLabel: '-2F',
    cost: { wood: 12, mushroom: 4, gold: 14 },
    produces: 'mushroom',
    ratePerMin: 10,
    clickYield: 2,
    addsResident: true,
    tag: '-2F 生态加成',
    desc: '建在 -2F 的温暖苔藓生态窝，孵化荧光蜗牛并提升 -2F 全体菌菇产速 +30%！',
  },
  crystal_rig: {
    id: 'crystal_rig',
    name: '声波晶矿棚',
    layer: 3,
    layerLabel: '-3F',
    cost: { wood: 6, sap: 2, gold: 16 },
    produces: 'crystal',
    ratePerMin: 14,
    clickYield: 2,
    tag: '-3F 高价水晶',
    desc: '建在 -3F 水晶暗河层开采高价值【声波水晶】，经升降梯直达 0F 卖出高额金币！',
  },
  waterwheel_pump: {
    id: 'waterwheel_pump',
    name: '水力水车水泵',
    layer: 3,
    layerLabel: '-3F',
    cost: { wood: 6, sap: 2, crystal: 3, gold: 20 },
    produces: 'crystal',
    ratePerMin: 10,
    clickYield: 2,
    tag: '泵水反哺上两层 ×2',
    desc: '建在 -3F 暗河层驱动大木水车，沿【水力铜管】把净水肉眼可见地抽回 -2F 与 -1F，令全上层产速 ×2！',
  },
};

export const TRAVELER_ORDERS = [
  { id: 'o1', guest: '林间画师', title: '采集 -1F 琥珀树汁与林间木材', req: { wood: 6, sap: 3 }, rewardGold: 26 },
  { id: 'o2', guest: '植物学者', title: '收购 -2F 荧光菌与树汁标本', req: { mushroom: 5, sap: 3 }, rewardGold: 38 },
  { id: 'o3', guest: '宝石旅商', title: '定制 -3F 声波水晶微光灯', req: { crystal: 3, mushroom: 4 }, rewardGold: 56 },
  { id: 'o4', guest: '飞艇技师', title: '采购全套三层地心特产', req: { wood: 8, mushroom: 5, crystal: 4 }, rewardGold: 82 },
];

export const INITIAL_STATE = {
  resources: {
    gold: 28,
    wood: 22,
    mushroom: 3,
    sap: 3,
    crystal: 0,
  },
  toolLevel: 1,
  sunBuffTimer: 0,
  orderIndex: 0,
  ordersCompleted: 0,
  carvedAreaPct: 3,
  unlockedLayers: [1],
  // Installed vertical connectors piercing bedrock dividers:
  // [{ id, dividerId, fromLayer, toLayer, x, hasWaterPipe }]
  connectors: [
    { id: 'conn_0_1', dividerId: 'div_0_1', fromLayer: 0, toLayer: 1, x: 0.0, hasWaterPipe: false },
  ],
  discoveredWonders: [],
  lanterns: [
    { id: 'lan_starter', x: 1.4, y: -3.2, layer: 1, style: 'amber', on: false },
  ],
  facilities: [],
};

export const STORAGE_KEY = 'earthcore_glimmer_layered_v5';

export function getActiveQuestText(state, activeTool) {
  const litCount = (state.lanterns || []).filter((l) => l.on).length;
  const unlocked = state.unlockedLayers || [1];
  const hasFac1 = (state.facilities || []).some((f) => f.layer === 1);
  const hasPump = (state.facilities || []).some((f) => f.type === 'waterwheel_pump');

  if (litCount === 0) {
    return '先点 -1F 树洞里带光圈的【琥珀挂灯】免费开灯，再按住泥土在 -1F 横向自由雕出你的第一个洞窟！';
  }
  if (!hasFac1) {
    return '在 -1F 自由雕出空间后，点下方【自由建造】放一座【树汁导管】收集树汁燃料，或朝左右微光挖奇观！';
  }
  if (!unlocked.includes(2)) {
    return '点下方【连接通道】（或直接点击 -1F 下方青苔硬岩上的发光竖井圈），架设【木梯与绞盘竖井】打通 -2F 苔藓菌谷！';
  }
  if (!unlocked.includes(3)) {
    return '已打通 -2F 菌谷层！在 -2F 自由雕洞建【荧光菌圃】，攒足物资后再用【连接通道】架设【水力铜管升降梯】打通 -3F 暗河！';
  }
  if (!hasPump) {
    return '已贯通 -3F 青碧暗河！在 -3F 雕洞建【水力水车水泵】，看青碧水珠沿铜管冲回 -2F/-1F 令全上层产速 ×2！';
  }
  if (activeTool === 'connect') {
    return '点击任意已解锁隔层上的横向位置，即可再架设一条新的垂直梯道/竖井连接上下两层！';
  }
  return `三层分层地心已贯通运转 · 水力泵水 ×2 生效中 · 可继续在各层自由雕洞、挂灯与布置设施！`;
}
