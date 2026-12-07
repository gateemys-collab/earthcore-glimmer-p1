// =========================================================================
// 《地心微光》唯美治愈 · 多分层自由雕凿 + 生态魔法棒 + 精灵奇观沙盒配置
// 严格视觉规范：吉卜力/新海诚暖冷光影 + 丁达尔光束，严禁紫色/品红/霓虹
// =========================================================================

export const FIELD_NX = 104;
export const FIELD_NY = 62;
export const FIELD_MIN_X = -28;
export const FIELD_MAX_X = 28;
export const FIELD_MAX_Y = 0.0;
export const FIELD_MIN_Y = -26.5;
export const CAVE_DEPTH = 5.4;

// 3 Distinct Subterranean Strata Bands separated by natural undulating Bedrock Dividers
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
    role: '产琥珀树汁 · 树根暖屋与森林茶歇',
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
    role: '产荧光菌 · 螺旋蜗牛园与萤火观测塔',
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
    role: '产声波水晶 · 水力水车泵水与晶泉浴亭',
  },
};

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
  if (y > -9.8) return -12;
  if (y >= -16.0) return 2;
  if (y > -18.2) return -23;
  if (y >= -24.8) return 3;
  return -99;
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
    fogDensity: 0.0022,
    sunColor: 0xffe6b3,
    sunIntensity: 2.25,
    hemiSky: 0x86cde6,
    hemiGround: 0x5d7e54,
    hemiIntensity: 1.12,
  },
  shallow: {
    bgHex: 0x1e3834,
    skyTopHex: 0x1a312e,
    skyMidHex: 0x23423c,
    skyHorizonHex: 0x172b28,
    fogHex: 0x1c3430,
    fogDensity: 0.003,
    sunColor: 0xffe2ad,
    sunIntensity: 1.24,
    hemiSky: 0x457b70,
    hemiGround: 0x3f3327,
    hemiIntensity: 0.88,
  },
  deep: {
    bgHex: 0x102733,
    skyTopHex: 0x0d212b,
    skyMidHex: 0x153543,
    skyHorizonHex: 0x0b1c25,
    fogHex: 0x102733,
    fogDensity: 0.0034,
    sunColor: 0xd8f4ff,
    sunIntensity: 0.96,
    hemiSky: 0x397b8e,
    hemiGround: 0x1f3038,
    hemiIntensity: 0.82,
  },
};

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

// Ecological Magic Wand Spells — swipe inside ANY carved cave to bloom lush fairy groves & awaken spirits!
export const MAGIC_SPELLS = {
  forest: {
    id: 'forest',
    name: '森灵萤火咒',
    short: '森林+萤火虫',
    cost: { sap: 1 },
    glowHex: 0xffe48a,
    lightHex: 0xdcf492,
    vitality: 12,
    desc: '在挖开的洞窟轻轻一划，瞬间绽放绒苔草毯、野花、垂挂萤火藤帘，并唤醒【森灵小精灵】与【苔藓小甲虫】！周边设施产速 +25%。',
  },
  mushroom: {
    id: 'mushroom',
    name: '幽光菌海咒',
    short: '荧光菌+蜗牛',
    cost: { mushroom: 2 },
    glowHex: 0x8ef4d4,
    lightHex: 0x86f0cc,
    vitality: 14,
    desc: '唤醒层叠发光伞菌、露珠睡莲小池与漂浮孢子光点，吸引【荧光蜗牛】与【伞菌小精灵】栖息并持续产出荧光菌！',
  },
  crystal: {
    id: 'crystal',
    name: '星晶泉流咒',
    short: '晶泉+彩蝶',
    cost: { sap: 1, gold: 8 },
    glowHex: 0x8ef2ff,
    lightHex: 0x7beeff,
    vitality: 16,
    desc: '唤出冰蓝水晶簇、垂悬晶凌与青碧流泉水帘，引来翩翩起舞的【水晶彩蝶】，照亮深洞并令附近产速 +30%！',
  },
};

export const ECO_MILESTONES = [
  { id: 'eco_30', target: 30, title: '初绽森灵祝福', reward: { gold: 24, wood: 10, sap: 4 } },
  { id: 'eco_75', target: 75, title: '萤火奇境共鸣', reward: { gold: 45, mushroom: 8, sap: 5 } },
  { id: 'eco_130', target: 130, title: '地心桃源盛典', reward: { gold: 80, crystal: 8, wood: 14 } },
];

export const BURIED_WONDERS = [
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
    brushRadius: 2.08,
    desc: '自由雕凿柔和圆润的树洞与拱形通道（半径 2.08）。',
    nextCost: { wood: 14, gold: 18 },
  },
  2: {
    level: 2,
    name: '琥珀微光镐',
    brushRadius: 2.58,
    desc: '扩大层内自由雕刻半径至 2.58，快速雕出宽敞的地下拱厅！',
    nextCost: { wood: 22, sap: 5, crystal: 3, gold: 38 },
  },
  3: {
    level: 3,
    name: '星辉水晶凿',
    brushRadius: 3.08,
    desc: '大师级地心雕刻工具（半径 3.08），一笔勾勒出壮丽的吉卜力地下奇观！',
    nextCost: null,
  },
};

// 9 COMPLETELY DISTINCT Storybook Architectural Buildings (3 unique landmarks per layer + automatic variant props!)
export const FREEFORM_FACILITIES = {
  // -1F Root & Amber Stratum
  sap_tap: {
    id: 'sap_tap',
    name: '琥珀树汁亭',
    layer: 1,
    layerLabel: '-1F',
    cost: { wood: 8, gold: 6 },
    produces: 'sap',
    ratePerMin: 15,
    clickYield: 2,
    vitality: 8,
    tag: '-1F 产树汁燃料',
    desc: '建在 -1F 收集【琥珀树汁】（魔杖、挂灯与打通隔层的核心燃料），受 0F 阳光滋养 ×1.6！',
  },
  moss_hollow: {
    id: 'moss_hollow',
    name: '树洞暖屋',
    layer: 1,
    layerLabel: '-1F',
    cost: { wood: 10, sap: 2, gold: 10 },
    produces: null,
    addsResident: true,
    vitality: 10,
    tag: '+1 居民 · 变体外观',
    desc: '圆窗绒苔小屋（每次建造自动变换门廊、花箱与灯柱细节），迎来一位爬梯小居民！',
  },
  tea_nook: {
    id: 'tea_nook',
    name: '树根茶歇小栈',
    layer: 1,
    layerLabel: '-1F',
    cost: { wood: 8, sap: 1, gold: 12 },
    produces: 'gold',
    ratePerMin: 22,
    clickYield: 4,
    vitality: 12,
    tag: '-1F 治愈茶摊 +金币',
    desc: '冒着热气的林间茶铺与原木凳，让地心小精灵与居民歇脚品茶，持续收获暖心小费与高生机值！',
  },

  // -2F Moss & Mushroom Stratum
  mushroom_bed: {
    id: 'mushroom_bed',
    name: '伞菌温室花圃',
    layer: 2,
    layerLabel: '-2F',
    cost: { wood: 10, sap: 2, gold: 10 },
    produces: 'mushroom',
    ratePerMin: 17,
    clickYield: 2,
    vitality: 10,
    tag: '-2F 灌溉 ×2',
    desc: '建在 -2F 培育发光伞菌，由升降梯运往地表结算金币；获 -3F 水力泵水灌溉后产速 ×2！',
  },
  snail_sanctuary: {
    id: 'snail_sanctuary',
    name: '螺旋蜗牛生态园',
    layer: 2,
    layerLabel: '-2F',
    cost: { wood: 10, mushroom: 4, gold: 14 },
    produces: 'mushroom',
    ratePerMin: 12,
    clickYield: 2,
    addsResident: true,
    vitality: 14,
    tag: '-2F 蜗牛庭院 +30%',
    desc: '独特螺旋蜗牛壳造型庭院与露珠石灯，孵化荧光蜗牛并提升 -2F 全层菌菇产速 +30%！',
  },
  firefly_observatory: {
    id: 'firefly_observatory',
    name: '萤火观测树塔',
    layer: 2,
    layerLabel: '-2F',
    cost: { wood: 10, sap: 2, mushroom: 3, gold: 16 },
    produces: 'gold',
    ratePerMin: 26,
    clickYield: 4,
    vitality: 16,
    tag: '放大生态魔杖 ×1.5',
    desc: '配着旋转黄铜望远镜的木质灯塔，放大全地心所有魔杖森灵奇境的生态产出（×1.5）！',
  },

  // -3F Subterranean River & Crystal Stratum
  crystal_rig: {
    id: 'crystal_rig',
    name: '声波晶矿工坊',
    layer: 3,
    layerLabel: '-3F',
    cost: { wood: 6, sap: 2, gold: 16 },
    produces: 'crystal',
    ratePerMin: 15,
    clickYield: 2,
    vitality: 12,
    tag: '-3F 高价水晶',
    desc: '建在 -3F 水晶暗河层开采高价值【声波水晶】，经升降梯直达 0F 换取丰厚金币！',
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
    vitality: 16,
    tag: '铜管泵水 ×2',
    desc: '驱动大木水车，沿【透明水力铜管】把青碧净水肉眼可见地抽回 -2F 与 -1F，令全上层产速 ×2！',
  },
  hotspring_pavilion: {
    id: 'hotspring_pavilion',
    name: '秘境晶泉浴亭',
    layer: 3,
    layerLabel: '-3F',
    cost: { wood: 8, sap: 2, crystal: 4, gold: 24 },
    produces: 'gold',
    ratePerMin: 36,
    clickYield: 6,
    vitality: 20,
    tag: '旅人订单金 ×1.5',
    desc: '袅袅雾气与竹筒清泉的地心秘汤木亭，吸引 VIP 旅人光顾，令地表旅人订单赏金提升 ×1.5！',
  },
};

export const TRAVELER_ORDERS = [
  { id: 'o1', guest: '林间画师', title: '采集 -1F 琥珀树汁与林间木材', req: { wood: 6, sap: 3 }, rewardGold: 28 },
  { id: 'o2', guest: '植物学者', title: '收购 -2F 荧光菌与树汁标本', req: { mushroom: 5, sap: 3 }, rewardGold: 42 },
  { id: 'o3', guest: '宝石旅商', title: '定制 -3F 声波水晶微光灯', req: { crystal: 3, mushroom: 4 }, rewardGold: 62 },
  { id: 'o4', guest: '飞艇技师', title: '采购全套三层地心特产', req: { wood: 8, mushroom: 5, crystal: 4 }, rewardGold: 90 },
];

export const INITIAL_STATE = {
  resources: {
    gold: 30,
    wood: 24,
    mushroom: 4,
    sap: 4,
    crystal: 0,
  },
  toolLevel: 1,
  sunBuffTimer: 0,
  orderIndex: 0,
  ordersCompleted: 0,
  carvedAreaPct: 3,
  ecoVitality: 6,
  claimedMilestones: [],
  unlockedLayers: [1],
  connectors: [
    { id: 'conn_0_1', dividerId: 'div_0_1', fromLayer: 0, toLayer: 1, x: 0.0, hasWaterPipe: false },
  ],
  discoveredWonders: [],
  enchantments: [], // [{ id, spellId, x, y, layer, floorY, ceilY, seed }]
  lanterns: [
    { id: 'lan_starter', x: 1.4, y: -3.2, layer: 1, style: 'amber', on: false },
  ],
  facilities: [], // [{ id, type, layer, x, y, level, variant }]
};

export const STORAGE_KEY = 'earthcore_glimmer_magic_v6';

export function getActiveQuestText(state, activeTool) {
  const enchCount = (state.enchantments || []).length;
  const litCount = (state.lanterns || []).filter((l) => l.on).length;
  const unlocked = state.unlockedLayers || [1];
  const hasPump = (state.facilities || []).some((f) => f.type === 'waterwheel_pump');

  if (litCount === 0 && enchCount === 0) {
    return '先按住 -1F 泥土横向自由雕出洞窟，再切换【生态魔杖】在洞内轻轻一划，瞬间唤醒萤火森林与小精灵！';
  }
  if (enchCount === 0) {
    return '切到下方【生态魔杖】在挖开的洞窟里轻轻一划（首次免费！），立刻变出萤火虫森林并唤醒小精灵！';
  }
  if ((state.facilities || []).length === 0) {
    return '太美了！点【自由建造】在 -1F 放一座树根茶歇小栈或树汁亭，轻点小精灵/蜗牛还能收获星尘馈赠！';
  }
  if (!unlocked.includes(2)) {
    return '点击 -1F 下方硬岩上的发光圆环（或用【连接通道】），架设木梯与绞盘竖井打通 -2F 苔藓菌谷！';
  }
  if (!unlocked.includes(3)) {
    return '在 -2F 自由雕洞，用【生态魔杖·幽光菌海咒】种满荧光蜗牛菌林，再架设【水力铜管升降梯】打通 -3F 暗河！';
  }
  if (!hasPump) {
    return '在 -3F 雕开青碧暗河，施放【星晶泉流咒】引来水晶彩蝶，并建造【水力水车水泵】与【秘境晶泉浴亭】！';
  }
  if (activeTool === 'magic') {
    return '在任意已挖开的洞窟滑动施法：森灵萤火 / 幽光菌海 / 星晶泉流，点触召唤出的小精灵可获资源馈赠！';
  }
  return `生态生机 ${state.ecoVitality || 0} · 三层精灵奇境运转中 · 随时用生态魔杖装点洞窟或点击小精灵互动！`;
}
