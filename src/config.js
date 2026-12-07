// =========================================================================
// 《地心微光》全屏梦幻治愈 · 自由有机洞穴雕刻与建造沙盒配置
// 严格视觉规范：吉卜力/新海诚暖冷光影 + 丁达尔光束，严禁紫色/品红/霓虹
// =========================================================================

// Sculptable Organic Underground Field Bounds (60 units wide × 28 units deep!)
export const FIELD_NX = 92;
export const FIELD_NY = 52;
export const FIELD_MIN_X = -28;
export const FIELD_MAX_X = 28;
export const FIELD_MAX_Y = 0.0;
export const FIELD_MIN_Y = -26.0;
export const CAVE_DEPTH = 5.4;

export const CAMERA_PRESETS = {
  // Dreamy opening view: sunlit 0F meadow + Tyndall rays across top, painterly earth + cozy starter hollow below!
  start: { x: 0, y: -4.4, distance: 32, phi: Math.PI / 2.24, theta: 0.0 },
  surface: { x: 0, y: -0.8, distance: 30, phi: Math.PI / 2.32, theta: 0.0 },
  shallow: { x: 0, y: -8.0, distance: 32, phi: Math.PI / 2.18, theta: 0.0 },
  deep: { x: 0, y: -18.5, distance: 33, phi: Math.PI / 2.14, theta: 0.0 },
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
export const LAYER_Y = { 0: 0, '-1': -6.0, '-2': -19.0 };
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

// 7 Buried Dreamy Subterranean Wonders gleaming gently beneath the earth (carve toward them to discover!)
export const BURIED_WONDERS = [
  {
    id: 'w_roots',
    kind: 'root_spring',
    name: '巨母树琥珀古根',
    x: -8.6,
    y: -5.4,
    radius: 2.6,
    clueColor: 0xffc86b,
    reward: { sap: 5, wood: 6 },
    desc: '挖通了母树穿透地下的发光古根！涌出温润的琥珀树汁，可点亮更多梦幻洞灯。',
  },
  {
    id: 'w_pond',
    kind: 'moss_pond',
    name: '苔藓荧光蜗牛秘池',
    x: 8.8,
    y: -6.0,
    radius: 2.6,
    clueColor: 0x8ef0cf,
    reward: { mushroom: 6, gold: 14 },
    desc: '发现了幽静的苔藓小水潭与两只温顺的荧光蜗牛！',
  },
  {
    id: 'w_chest_l',
    kind: 'chest',
    name: '林间古旅行木箱',
    x: -16.2,
    y: -11.4,
    radius: 2.2,
    clueColor: 0xffe280,
    reward: { gold: 32, sap: 3 },
    desc: '挖出尘封的古旅人木箱，收获满满金币与树汁！',
  },
  {
    id: 'w_grove_r',
    kind: 'spore_grove',
    name: '幽光伞菌秘谷',
    x: 15.8,
    y: -12.0,
    radius: 2.4,
    clueColor: 0x92f0d4,
    reward: { mushroom: 8, gold: 22 },
    desc: '一簇梦幻的发光伞菌林在你的洞穴中苏醒！',
  },
  {
    id: 'w_river',
    kind: 'river_spring',
    name: '青碧地下暗河泉眼',
    x: 0.2,
    y: -19.6,
    radius: 3.0,
    clueColor: 0x72e6f7,
    reward: { crystal: 5, gold: 26 },
    desc: '挖穿青碧地下暗河！清透的蓝绿河水涌入深层洞窟，现在可以建造【水力水车】反哺全地心！',
  },
  {
    id: 'w_crystal_l',
    kind: 'crystal_geode',
    name: '冰蓝声波水晶洞',
    x: -11.4,
    y: -21.2,
    radius: 2.6,
    clueColor: 0x92f0ff,
    reward: { crystal: 6, gold: 20 },
    desc: '发现璀璨的冰蓝声波晶洞，晶簇折射出清透微光！',
  },
  {
    id: 'w_crystal_r',
    kind: 'crystal_geode',
    name: '霜白共鸣水晶簇',
    x: 12.0,
    y: -20.8,
    radius: 2.6,
    clueColor: 0xc2f6ff,
    reward: { crystal: 6, gold: 20 },
    desc: '发现深层霜白晶簇，为你的地下奇观添上梦幻蓝光！',
  },
];

// Carve Brush / Light-Pickaxe Upgrades (bigger, smoother freeform carving radius + bonus drops!)
export const CARVE_TOOLS = {
  1: {
    level: 1,
    name: '柔光小铲',
    brushRadius: 2.15,
    desc: '自由雕凿柔和圆润的树洞与通道（半径 2.15），轻松开拓浅层与中层地穴。',
    nextCost: { wood: 14, gold: 18 },
  },
  2: {
    level: 2,
    name: '琥珀微光镐',
    brushRadius: 2.75,
    desc: '扩大自由雕刻半径至 2.75，快速雕出宽敞的拱形地下大厅与深层暗河通道！',
    nextCost: { wood: 22, sap: 5, crystal: 3, gold: 38 },
  },
  3: {
    level: 3,
    name: '星辉水晶凿',
    brushRadius: 3.35,
    desc: '大师级地心雕刻工具（半径 3.35），一笔勾勒出壮丽的吉卜力地下穹顶奇观！',
    nextCost: null,
  },
};

// Freeform Cave Facilities (place ANYWHERE on the curved floors YOU carved!)
export const FREEFORM_FACILITIES = {
  sap_tap: {
    id: 'sap_tap',
    name: '树汁导管',
    cost: { wood: 8, gold: 6 },
    produces: 'sap',
    ratePerMin: 12,
    clickYield: 2,
    tag: '点灯燃料 · 树汁',
    desc: '放在你挖出的洞穴中收集琥珀树汁（自由挂灯的燃料），受 0F 阳光滋养加速。',
  },
  mushroom_bed: {
    id: 'mushroom_bed',
    name: '荧光菌圃',
    cost: { wood: 10, gold: 8 },
    produces: 'mushroom',
    ratePerMin: 15,
    clickYield: 2,
    tag: '水力 ×2 · 菌菇',
    desc: '柔和发光的伞菌小苗圃，摆放在任意洞底皆可生长；建成水力水车后产速 ×2！',
  },
  moss_hollow: {
    id: 'moss_hollow',
    name: '苔藓树洞屋',
    cost: { wood: 12, mushroom: 4, gold: 12 },
    produces: null,
    addsResident: true,
    tag: '+1 漫游小居民',
    desc: '圆窗暖光童话小屋，迎来一位可爱的菌灵小居民在你雕出的地下通道里自由漫步！',
  },
  crystal_rig: {
    id: 'crystal_rig',
    name: '声波晶矿棚',
    cost: { wood: 14, sap: 3, gold: 14 },
    produces: 'crystal',
    ratePerMin: 12,
    clickYield: 2,
    tag: '高价水晶开采',
    desc: '开采闪耀的冰蓝声波水晶，在任意深浅洞穴均可放置，放在深层产速更高！',
  },
  waterwheel_pump: {
    id: 'waterwheel_pump',
    name: '水力水车工坊',
    cost: { wood: 16, sap: 3, crystal: 3, gold: 20 },
    produces: 'crystal',
    ratePerMin: 10,
    clickYield: 2,
    tag: '全地心产速 ×2',
    desc: '持续旋转的大木水车，将清澈水流循环输送至整座地下世界，令全体产速 ×2！',
  },
};

export const TRAVELER_ORDERS = [
  { id: 'o1', guest: '林间画师', title: '采集琥珀树汁与荧光菌', req: { sap: 2, mushroom: 3 }, rewardGold: 28 },
  { id: 'o2', guest: '植物学者', title: '收集树林木材与菌菇', req: { wood: 8, mushroom: 5 }, rewardGold: 36 },
  { id: 'o3', guest: '宝石旅商', title: '定制声波水晶微光灯', req: { crystal: 2, sap: 3 }, rewardGold: 48 },
  { id: 'o4', guest: '飞艇技师', title: '采购全套地心奇观特产', req: { wood: 10, mushroom: 5, crystal: 3 }, rewardGold: 72 },
];

export const INITIAL_STATE = {
  resources: {
    gold: 28,
    wood: 20,
    mushroom: 4,
    sap: 3,
    crystal: 0,
  },
  toolLevel: 1,
  sunBuffTimer: 0,
  orderIndex: 0,
  ordersCompleted: 0,
  carvedAreaPct: 3,
  discoveredWonders: [],
  // Freeform player-placed lanterns: [{ id, x, y, style: 'amber'|'cyan', on: true }]
  lanterns: [
    { id: 'lan_starter', x: 1.5, y: -1.45, style: 'amber', on: false }, // 1 starter unlit lantern to click & illuminate FREE!
  ],
  // Freeform player-placed facilities: [{ id, type, x, y, level: 1 }]
  facilities: [],
};

export const STORAGE_KEY = 'earthcore_glimmer_organic_v4';

export function getActiveQuestText(state, activeTool) {
  const litCount = (state.lanterns || []).filter((l) => l.on).length;
  const discCount = (state.discoveredWonders || []).length;
  const facCount = (state.facilities || []).length;

  if (litCount === 0) {
    return '先点击树洞里带光圈的【琥珀挂灯】免费点亮微光，再在泥土上按住自由涂抹，亲手雕出你喜欢的地洞形状！';
  }
  if (activeTool === 'carve' && discCount === 0) {
    return '在土层上按住拖动自由挖洞（零方盒限制！）——朝左右或下方透出微光的方向挖，去发现埋藏的地下奇观！';
  }
  if (activeTool === 'lamp') {
    return '点击你挖出的洞窟内任意位置挂上新提灯（消耗 1 树汁），或点击已有挂灯随时开关灯欣赏光影！';
  }
  if (activeTool === 'build') {
    return '选中下方建筑后，直接点击你亲手雕出的任意洞穴地面即可自由摆放！';
  }
  if (facCount === 0) {
    return `已发现 ${discCount}/7 处地下奇观！切换下方【自由建造】把荧光菌圃、树洞屋或水车摆进你亲手挖出的梦幻洞窟`;
  }
  return `已自由雕凿 ${state.carvedAreaPct || 3}% 地心 · 点亮 ${litCount} 盏微光灯 · 发现 ${discCount}/7 处奇观（右键或切【浏览视野】可自由拖拽全屏）`;
}
