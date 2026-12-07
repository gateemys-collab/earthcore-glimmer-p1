// Compact 3-story sculpted cross-section diorama coordinates (all 3 layers continuously stacked & visible!)
export const LAYER_Y = {
  0: 0,
  '-1': -13.5,
  '-2': -27.0,
};

export const SHAFT_POS = { x: 0, z: -0.6 };

// Camera framing presets for the 3-story cross-section
export const CAMERA_PRESETS = {
  // Initial view: showcases 0F sunlit camp + -1F dim root cavern + -2F crystal river simultaneously!
  start: { y: -11.4, distance: 72, phi: Math.PI / 2.36, theta: 0.14 },
  // Full 3-story cross-section panorama with full crown-to-bedrock breathing room
  overview: { y: -13.2, distance: 78, phi: Math.PI / 2.34, theta: 0.1 },
  0: { y: 1.0, distance: 35, phi: Math.PI / 2.82, theta: 0.08 },
  '-1': { y: -10.4, distance: 34, phi: Math.PI / 2.26, theta: 0.04 },
  '-2': { y: -24.0, distance: 35, phi: Math.PI / 2.24, theta: 0.04 },
};

// Strictly NO purple, magenta, fluorescent pink, or cyber-neon!
export const LAYER_THEMES = {
  0: {
    id: 0,
    label: '0F 地表',
    subtitle: '林间阳光集市',
    bgHex: 0xbde4ef,
    skyTopHex: 0x5caee0,
    skyMidHex: 0x9cd6ea,
    skyHorizonHex: 0xddf2f4,
    fogHex: 0xcbe8ee,
    fogDensity: 0.0038,
    sunColor: 0xffe6b3,
    sunIntensity: 2.15,
    hemiSky: 0x86cde6,
    hemiGround: 0x5c7d54,
    hemiIntensity: 1.08,
    rimColor: 0x8fd4e8,
    rimIntensity: 0.55,
    exposure: 1.12,
  },
  '-1': {
    id: -1,
    label: '-1F 树根洞',
    subtitle: '微光苔藓生态',
    bgHex: 0x1e3835,
    skyTopHex: 0x1a3330,
    skyMidHex: 0x22413c,
    skyHorizonHex: 0x162b28,
    fogHex: 0x1b3431,
    fogDensity: 0.0048,
    sunColor: 0xffe0aa,
    sunIntensity: 1.25,
    hemiSky: 0x356860,
    hemiGround: 0x3a2f26,
    hemiIntensity: 0.82,
    rimColor: 0x5aa696,
    rimIntensity: 0.45,
    exposure: 1.1,
  },
  '-2': {
    id: -2,
    label: '-2F 暗河洞',
    subtitle: '水晶暗河与水力',
    bgHex: 0x102834,
    skyTopHex: 0x0d222c,
    skyMidHex: 0x153644,
    skyHorizonHex: 0x0b1c26,
    fogHex: 0x102935,
    fogDensity: 0.0052,
    sunColor: 0xd8f3ff,
    sunIntensity: 0.95,
    hemiSky: 0x2c687c,
    hemiGround: 0x1e2c34,
    hemiIntensity: 0.78,
    rimColor: 0x6fd8ec,
    rimIntensity: 0.52,
    exposure: 1.1,
  },
};

export const RESOURCE_META = {
  gold: { id: 'gold', name: '金币' },
  wood: { id: 'wood', name: '木材' },
  mushroom: { id: 'mushroom', name: '荧光菌' },
  sap: { id: 'sap', name: '树汁' },
  crystal: { id: 'crystal', name: '水晶' },
};

// Interactive Cave Lighting Fixtures ("开灯点亮地心")
// First lantern in -1F is FREE so the player immediately experiences lighting up the dark cave!
export const CAVE_LIGHTS = [
  {
    id: 'l1_left',
    layer: -1,
    name: '树根琥珀挂灯',
    desc: '点亮 -1F 左侧树根区，温暖琥珀光照亮树汁导管并提升 -1F 产速 +35%（点亮后可随时开关）。',
    pos: [-6.6, LAYER_Y['-1'] + 7.2, 2.6],
    color: 0xffc066,
    intensity: 34,
    distance: 30,
    unlockCost: {},
    style: 'amber',
  },
  {
    id: 'l1_right',
    layer: -1,
    name: '菌圃暖光提灯',
    desc: '消耗 2 滴琥珀树汁点亮 -1F 右侧菌圃与生态池，让苔藓与荧光蜗牛沐浴暖光，再提升产速 +35%。',
    pos: [6.8, LAYER_Y['-1'] + 7.2, 2.6],
    color: 0xffd27c,
    intensity: 32,
    distance: 30,
    unlockCost: { sap: 2 },
    style: 'amber',
  },
  {
    id: 'l2_left',
    layer: -2,
    name: '暗河冰晶灯塔',
    desc: '消耗 3 滴树汁与 10 木材点燃 -2F 暗河冰晶灯塔！照亮青碧水道、唤醒河狸小船与漂流晶箱打捞。',
    pos: [-7.0, LAYER_Y['-2'] + 5.0, 1.8],
    color: 0x7eeeff,
    intensity: 32,
    distance: 32,
    unlockCost: { sap: 3, wood: 10 },
    style: 'cyan',
  },
  {
    id: 'l2_right',
    layer: -2,
    name: '水车暖琥珀矿灯',
    desc: '消耗 3 滴树汁与 2 水晶点亮 -2F 东岸矿灯，冷暖光影交织，大幅提升暗河水晶开采与水力效率。',
    pos: [7.0, LAYER_Y['-2'] + 5.2, 1.8],
    color: 0xffc36b,
    intensity: 32,
    distance: 32,
    unlockCost: { sap: 3, crystal: 2 },
    style: 'amber',
  },
];

// Central Shaft Upgrades (Lv.1 -> Lv.2 -> Lv.3)
export const SHAFT_UPGRADES = {
  1: {
    level: 1,
    name: '原木绞盘梯道',
    speedMult: 1.0,
    valueMult: 1.0,
    nextCost: { wood: 24, sap: 4, gold: 28 },
    nextPreview: '升级为【玻璃观光升降梯】：轿厢换装通透蓝绿玻璃壁与暖光顶灯，升降速度 ×1.45、运货结算 ×1.3！',
  },
  2: {
    level: 2,
    name: '玻璃观光升降梯',
    speedMult: 1.45,
    valueMult: 1.3,
    nextCost: { wood: 34, crystal: 5, gold: 54 },
    nextPreview: '升级为【辉光树藤生态梯】：古树发光藤蔓与冰晶灯串缠绕贯通三层，速度 ×1.9、结算收益 ×1.7！',
  },
  3: {
    level: 3,
    name: '辉光树藤生态梯',
    speedMult: 1.9,
    valueMult: 1.7,
    nextCost: null,
    nextPreview: '中央竖井已臻完美，木梯、玻璃轿厢与水力引水管将三层生态紧密相连。',
  },
};

// Differentiated Cross-Layer Facilities (NO copy-paste 6-plot clones!)
export const BUILDINGS = {
  // ---- 0F Surface (Sunlight + Orders + Cozy Camp) ----
  sun_tree: {
    id: 'sun_tree',
    name: '林间巨母树',
    layer: 0,
    desc: '扎根 0F 并把巨大树根直插进 -1F 的生命巨树！点击收获木材并触发 20 秒【阳光滋养】，让 -1F 树汁滴落 ×1.6！',
    cost: {},
    produces: 'wood',
    ratePerMin: 14,
    clickYield: 2,
    upgradeBase: { gold: 22, wood: 14 },
    tag: '跨层滋养 · 木材',
  },
  curio_shop: {
    id: 'curio_shop',
    name: '林间杂货集市',
    layer: 0,
    desc: '接待地表旅人，自动售出电梯运上来的荧光菌与声波水晶；完成旅人的跨层订单可赚取丰厚金币！',
    cost: {},
    produces: 'gold',
    ratePerMin: 12,
    clickYield: 2,
    upgradeBase: { wood: 16, gold: 24 },
    tag: '集市订单 · 金币',
  },
  camp_cabin: {
    id: 'camp_cabin',
    name: '营地木屋',
    layer: 0,
    desc: '温馨的斜顶木屋，入住一位 0F 营地居民，提升地表木材与订单金币收益 +20%。',
    cost: { wood: 14, gold: 12 },
    produces: null,
    residentType: 'surface',
    bonusDesc: '+1 营地居民 · 0F 收益 +20%',
    upgradeBase: { wood: 18, gold: 20 },
    tag: '营地居所',
  },
  sun_greenhouse: {
    id: 'sun_greenhouse',
    name: '阳光引光亭',
    layer: 0,
    desc: '采光木玻璃花亭，把地表晴日暖光折射进井道，永久提升 -1F 树汁与菌菇产速 +25%！',
    cost: { wood: 18, sap: 3, gold: 16 },
    produces: 'wood',
    ratePerMin: 10,
    clickYield: 1,
    bonusDesc: '跨层折射日光 · -1F 产速 +25%',
    upgradeBase: { wood: 22, crystal: 3, gold: 26 },
    tag: '跨层采光增益',
  },

  // ---- -1F Root & Moss Cavern (Lighting + Fuel + Bio Ecology) ----
  root_tap: {
    id: 'root_tap',
    name: '巨根树汁导管',
    layer: -1,
    desc: '连接自 0F 母树直插而下的巨型树根，持续收集温润的【琥珀树汁】（用于点亮 -1F/-2F 洞窟灯具与升级）！',
    cost: {},
    produces: 'sap',
    ratePerMin: 10,
    clickYield: 1,
    upgradeBase: { wood: 14, gold: 20 },
    tag: '点灯燃料 · 树汁',
  },
  mushroom_bed: {
    id: 'mushroom_bed',
    name: '荧光菌圃',
    layer: -1,
    desc: '湿润苔藓槽中的发光伞菌。点亮洞窟挂灯加速生长；若 -2F【水力抽水机】启动，净水灌溉让产速直接 ×2！',
    cost: { wood: 12, gold: 10 },
    produces: 'mushroom',
    ratePerMin: 14,
    clickYield: 2,
    upgradeBase: { wood: 14, gold: 20 },
    tag: '水力灌溉 ×2 · 菌菇',
  },
  moss_hollow: {
    id: 'moss_hollow',
    name: '苔藓树洞屋',
    layer: -1,
    desc: '掩映在苔藓中的圆窗暖屋，迎来一位会亲自爬木梯或乘电梯上地表交货的菌灵小居民！',
    cost: { wood: 12, mushroom: 4, gold: 12 },
    produces: null,
    residentType: 'shroomkin',
    bonusDesc: '+1 爬梯菌灵居民 · -1F 产速 +18%',
    upgradeBase: { sap: 5, gold: 24 },
    tag: '菌灵居所',
  },

  // ---- -2F River & Crystal Cavern (River Salvage + Water Pump Synergy) ----
  crystal_vein: {
    id: 'crystal_vein',
    name: '冰蓝晶脉矿棚',
    layer: -2,
    desc: '暗河北岸的声波水晶富矿，点亮 -2F 灯塔后高效产出高价值【声波水晶】，点击可手动开采。',
    cost: {},
    produces: 'crystal',
    ratePerMin: 10,
    clickYield: 1,
    upgradeBase: { wood: 16, crystal: 4, gold: 26 },
    tag: '高价水晶开采',
  },
  waterwheel_pump: {
    id: 'waterwheel_pump',
    name: '水力水车水泵',
    layer: -2,
    desc: '借助青碧暗河驱动大木水车，沿竖井铜管将净水肉眼可见地泵回 -1F！令【-1F 荧光菌产速 ×2】且【升降梯速度 ×1.5】！',
    cost: { wood: 16, sap: 3, crystal: 3, gold: 18 },
    produces: 'crystal',
    ratePerMin: 10,
    clickYield: 2,
    bonusDesc: '跨层泵水反哺：-1F 菌菇 ×2 · 电梯 ×1.5',
    upgradeBase: { crystal: 6, gold: 34 },
    tag: '核心跨层水力枢纽',
  },
  beaver_dock: {
    id: 'beaver_dock',
    name: '河狸船屋',
    layer: -2,
    desc: '暗河岸边的暖灯木桩船屋，迎来一位河狸船夫攀爬木梯/乘梯将冰蓝水晶运至地表高价售出！',
    cost: { wood: 14, sap: 2, crystal: 2 },
    produces: null,
    residentType: 'beaver',
    bonusDesc: '+1 河狸船夫 · 跨层搬运水晶卖高价',
    upgradeBase: { crystal: 5, gold: 28 },
    tag: '河狸居所',
  },
};

export const BUILD_OPTIONS_BY_LAYER = {
  0: ['camp_cabin', 'sun_greenhouse'],
  '-1': ['mushroom_bed', 'moss_hollow'],
  '-2': ['waterwheel_pump', 'beaver_dock'],
};

// Fixed landmark structures (unique per floor — NOT generic plots!)
export const INITIAL_STRUCTURES = [
  { slotId: 's0_sun_tree', layer: 0, type: 'sun_tree', x: -6.8, z: -1.6, rotY: 0.25, fixed: true, level: 1 },
  { slotId: 's0_shop', layer: 0, type: 'curio_shop', x: 7.4, z: 0.4, rotY: -0.28, fixed: true, level: 1 },
  { slotId: 's1_sap_tap', layer: -1, type: 'root_tap', x: -6.8, z: -0.8, rotY: 0.28, fixed: true, level: 1 },
  { slotId: 's2_crystal_vein', layer: -2, type: 'crystal_vein', x: -7.2, z: -2.0, rotY: 0.24, fixed: true, level: 1 },
];

// Curated, asymmetrical buildable spots (only 2 per floor — each floor has its own organic spatial layout!)
export const BUILD_PLOTS = [
  // 0F Surface: 2 cozy meadow build sites
  { slotId: 'p0_cabin', layer: 0, x: -7.0, z: 3.4, rotY: 0.32, radius: 1.75 },
  { slotId: 'p0_greenhouse', layer: 0, x: 6.4, z: -3.2, rotY: -0.2, radius: 1.75 },

  // -1F Root Cavern: 1 starter moss mushroom bed + 1 mossy hollow slot
  { slotId: 'p1_shroom', layer: -1, x: 6.4, z: -1.6, rotY: -0.2, radius: 1.75, starterType: 'mushroom_bed' },
  { slotId: 'p1_hollow', layer: -1, x: 6.8, z: 2.8, rotY: -0.32, radius: 1.75 },

  // -2F River Cavern: 1 right riverbank Waterwheel Pump site + 1 left riverbank Beaver Dock site
  { slotId: 'p2_pump', layer: -2, x: 7.2, z: -0.8, rotY: -0.22, radius: 1.85, hintType: 'waterwheel_pump' },
  { slotId: 'p2_dock', layer: -2, x: -7.0, z: -5.0, rotY: 0.22, radius: 1.75, hintType: 'beaver_dock' },
];

export const CAMPFIRE_POS = { x: -2.8, z: 3.5 };

// Rotating Multi-Layer Surface Traveler Orders (creates real pull across all 3 layers!)
export const TRAVELER_ORDERS = [
  {
    id: 'ord_1',
    guest: '林间画师',
    title: '采集微光菌菇颜料',
    req: { wood: 6, mushroom: 4 },
    rewardGold: 26,
    rewardSap: 1,
  },
  {
    id: 'ord_2',
    guest: '植物学者',
    title: '研究琥珀树汁标本',
    req: { sap: 3, mushroom: 5 },
    rewardGold: 34,
    rewardSap: 0,
  },
  {
    id: 'ord_3',
    guest: '宝石旅商',
    title: '定制地心声波水晶灯',
    req: { mushroom: 4, crystal: 2 },
    rewardGold: 46,
    rewardSap: 2,
  },
  {
    id: 'ord_4',
    guest: '飞艇技师',
    title: '采购全套三层生态补给',
    req: { wood: 10, sap: 3, crystal: 3 },
    rewardGold: 62,
    rewardSap: 0,
  },
];

export const INITIAL_STATE = {
  resources: {
    gold: 38,
    wood: 34,
    mushroom: 8,
    sap: 4,
    crystal: 2,
  },
  shaftLevel: 1,
  // Cave light status: unlocked (has been kindled) & on (currently switched ON!)
  lights: {
    l1_left: { unlocked: false, on: false },
    l1_right: { unlocked: false, on: false },
    l2_left: { unlocked: false, on: false },
    l2_right: { unlocked: false, on: false },
  },
  orderIndex: 0,
  ordersCompleted: 0,
  sunBuffTimer: 0,
  riverScoops: 0,
  elevatorPending: {
    mushroom: 2,
    sap: 1,
    crystal: 0,
  },
};

export const STORAGE_KEY = 'earthcore_glimmer_cross_v2';

export function getActiveQuestText(state, activeLayer) {
  const l1Lit = Boolean(state.lights?.l1_left?.on || state.lights?.l1_right?.on);
  const l2Lit = Boolean(state.lights?.l2_left?.on || state.lights?.l2_right?.on);
  const hasPump = Object.values(state.plots || {}).some((p) => p && p.type === 'waterwheel_pump');
  const hasHollow = Object.values(state.plots || {}).some((p) => p && p.type === 'moss_hollow');

  if (!l1Lit) {
    return '上下拖拽屏幕浏览三层剖面（左右拖拽 360° 旋转）· 点击 -1F 洞顶发光的【琥珀挂灯】免费开灯照亮树根洞！';
  }
  if (!hasPump && activeLayer === -2 && l2Lit) {
    return '点击暗河中漂流的晶木箱或河狸小船打捞水晶，并在东岸建造【水力水车水泵】向 -1F 泵水灌溉！';
  }
  if (!l2Lit) {
    return '向上拖动屏幕深入 -2F 暗河溶洞，点击【冰晶灯塔】开灯点亮暗河、唤醒河狸打捞小船！';
  }
  if (!hasPump) {
    return '在 -2F 暗河东岸建造【水力水车水泵】，沿铜管向上泵水让 -1F 荧光菌产速 ×2、电梯提速 ×1.5！';
  }
  if ((state.ordersCompleted || 0) < 1) {
    return '水力已贯通三层！拖动回 0F 或点右上【旅人订单】交付跨层特产赚取高额金币';
  }
  if (!hasHollow) {
    return '在 -1F 建造【苔藓树洞屋】或 -2F【河狸船屋】，看更多小居民亲自爬木梯与乘梯穿梭三层！';
  }
  return '三层立体地心已点亮运转 · 上下拖动浏览剖面、360° 旋转观赏，随时开关各层洞窟灯光';
}
