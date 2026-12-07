// =========================================================================
// 《地心微光》全屏立体挖掘与扩张地洞沙盒 · 核心数值与地质网格配置
// 严格视觉规范：吉卜力/新海诚暖冷光影，严禁紫色/品红/荧光粉/赛博霓虹
// =========================================================================

// Playable underground 3D grid: 9 columns (-4..+4) × 5 strata rows (1..5) = 45 carvable 3D cave chambers!
export const GRID_MIN_COL = -4;
export const GRID_MAX_COL = 4;
export const GRID_ROWS = 5;

export const CELL_W = 5.4;
export const CELL_H = 4.6;
export const CAVE_DEPTH = 5.0;
export const SURFACE_THICKNESS = 0.5;

export function cellToWorldCenter(row, col) {
  return {
    x: col * CELL_W,
    y: -(SURFACE_THICKNESS + (row - 0.5) * CELL_H),
    floorY: -(SURFACE_THICKNESS + row * CELL_H),
    ceilY: -(SURFACE_THICKNESS + (row - 1) * CELL_H),
  };
}

export function cellKey(row, col) {
  return `${row},${col}`;
}

// Geological strata metadata by depth row (1..5)
export const STRATA_BY_ROW = {
  1: {
    row: 1,
    biome: 'root_soil',
    name: '浅层树根土',
    maxHp: 2,
    recPickaxe: 1,
    rockColor: 0x7b5a42,
    wallColor: 0x4b3c31,
    floorColor: 0x4f7b58,
    baseDrop: { wood: 2, sap: 1 },
  },
  2: {
    row: 2,
    biome: 'moss_loam',
    name: '苔藓腐殖层',
    maxHp: 3,
    recPickaxe: 1,
    rockColor: 0x5c4b3b,
    wallColor: 0x384a40,
    floorColor: 0x457458,
    baseDrop: { mushroom: 2, sap: 1 },
  },
  3: {
    row: 3,
    biome: 'ancient_slate',
    name: '青灰古岩层',
    maxHp: 5,
    recPickaxe: 2,
    rockColor: 0x3b4d52,
    wallColor: 0x2a3d42,
    floorColor: 0x344c52,
    baseDrop: { gold: 6, crystal: 1 },
  },
  4: {
    row: 4,
    biome: 'crystal_river',
    name: '青碧暗河层',
    maxHp: 7,
    recPickaxe: 2,
    rockColor: 0x29444f,
    wallColor: 0x1d3742,
    floorColor: 0x1f7e8a,
    isRiverRow: true,
    baseDrop: { crystal: 2, gold: 6 },
  },
  5: {
    row: 5,
    biome: 'deep_crystal',
    name: '深层水晶秘脉',
    maxHp: 10,
    recPickaxe: 3,
    rockColor: 0x203542,
    wallColor: 0x182b36,
    floorColor: 0x25404d,
    baseDrop: { crystal: 3, gold: 12 },
  },
};

// Buried 3D treasures / veins peeking out of the front rock face before digging!
// Format: key "row,col" -> vein type
export const CELL_VEINS = {
  // Row 1: Mother Tree roots & sap pockets right beneath 0F
  '1,-2': 'root_sap',
  '1,-1': 'root_sap',
  '1,1': 'spore',
  '1,2': 'root_sap',
  '1,-3': 'chest',
  '1,3': 'spore',
  // Row 2: Rich moss spores, sap & buried chests
  '2,-2': 'spore',
  '2,0': 'root_sap',
  '2,2': 'spore',
  '2,-4': 'chest',
  '2,4': 'chest',
  '2,-1': 'spore',
  // Row 3: Transition slate with buried gold & early crystals
  '3,-3': 'crystal',
  '3,-1': 'chest',
  '3,1': 'crystal',
  '3,3': 'chest',
  '3,0': 'crystal',
  // Row 4: Subterranean Cerulean River running across the deep earth!
  '4,-4': 'river',
  '4,-3': 'river',
  '4,-2': 'crystal',
  '4,-1': 'river',
  '4,0': 'river',
  '4,1': 'river',
  '4,2': 'crystal',
  '4,3': 'river',
  '4,4': 'chest',
  // Row 5: Deep high-value Sonic Crystal Sanctuary
  '5,-3': 'crystal',
  '5,-1': 'crystal',
  '5,0': 'chest',
  '5,1': 'crystal',
  '5,3': 'crystal',
  '5,-4': 'chest',
  '5,4': 'crystal',
};

export const VEIN_META = {
  root_sap: { name: '琥珀树根脉', drop: { sap: 3, wood: 2 }, color: '#ffcb72' },
  spore: { name: '荧光菌孢子簇', drop: { mushroom: 4 }, color: '#8ef0d0' },
  crystal: { name: '冰蓝声波晶脉', drop: { crystal: 3 }, color: '#8eeeff' },
  river: { name: '青碧暗河水脉', drop: { crystal: 2, gold: 5 }, color: '#78e6f5' },
  chest: { name: '地心古宝箱', drop: { gold: 24, sap: 2 }, color: '#ffe078' },
};

// Camera framing presets (ALWAYS 100% full-screen!)
export const CAMERA_PRESETS = {
  // Opening view: sunlit green 0F camp across the top third + rich solid diggable earth filling the bottom two-thirds!
  start: { x: 0, y: -4.2, distance: 31, phi: Math.PI / 2.22, theta: 0.0 },
  surface: { x: 0, y: -1.2, distance: 30, phi: Math.PI / 2.28, theta: 0.0 },
  shallow: { x: 0, y: -7.5, distance: 32, phi: Math.PI / 2.16, theta: 0.0 },
  deep: { x: 0, y: -17.5, distance: 33, phi: Math.PI / 2.12, theta: 0.0 },
};

export const DEPTH_THEMES = {
  surface: {
    bgHex: 0xbde4ef,
    skyTopHex: 0x5caee0,
    skyMidHex: 0x9cd6ea,
    skyHorizonHex: 0xddf2f4,
    fogHex: 0xcbe8ee,
    fogDensity: 0.0026,
    sunColor: 0xffe6b3,
    sunIntensity: 2.15,
    hemiSky: 0x86cde6,
    hemiGround: 0x5c7d54,
    hemiIntensity: 1.05,
  },
  shallow: {
    bgHex: 0x233834,
    skyTopHex: 0x203531,
    skyMidHex: 0x263f39,
    skyHorizonHex: 0x1a2d29,
    fogHex: 0x203531,
    fogDensity: 0.0034,
    sunColor: 0xffe0aa,
    sunIntensity: 1.2,
    hemiSky: 0x457368,
    hemiGround: 0x3b2f24,
    hemiIntensity: 0.78,
  },
  deep: {
    bgHex: 0x112732,
    skyTopHex: 0x0e222b,
    skyMidHex: 0x153340,
    skyHorizonHex: 0x0c1d26,
    fogHex: 0x112732,
    fogDensity: 0.0038,
    sunColor: 0xd6f3ff,
    sunIntensity: 0.92,
    hemiSky: 0x367285,
    hemiGround: 0x1e2b33,
    hemiIntensity: 0.72,
  },
};

// Shared model compatibility aliases for atmosphere.js & reusable building factories
export const LAYER_Y = { 0: 0, '-1': -5.1, '-2': -18.9 };
export const LAYER_THEMES = { 0: DEPTH_THEMES.surface, '-1': DEPTH_THEMES.shallow, '-2': DEPTH_THEMES.deep };
export const SHAFT_POS = { x: 0, z: -1.6 };
export const CAMPFIRE_POS = { x: 3.6, z: -1.6 };
export const CAVE_LIGHTS = [];

export const RESOURCE_META = {
  gold: { id: 'gold', name: '金币' },
  wood: { id: 'wood', name: '木材' },
  mushroom: { id: 'mushroom', name: '荧光菌' },
  sap: { id: 'sap', name: '树汁' },
  crystal: { id: 'crystal', name: '水晶' },
};

// Pickaxe Tool Upgrades (built at 0F Camp Forge — lets you dig deeper & faster!)
export const PICKAXE_LEVELS = {
  1: {
    level: 1,
    name: '原木小镐',
    power: 1,
    desc: '每次敲击造成 1 点挖掘力，可顺畅开拓 1~2 层树根与苔藓土层。',
    nextCost: { wood: 14, gold: 18 },
  },
  2: {
    level: 2,
    name: '青铜掘进镐',
    power: 2,
    desc: '挖掘力翻倍（2 点/击），轻松劈开 3~4 层青灰古岩与青碧暗河层！',
    nextCost: { wood: 20, sap: 5, crystal: 3, gold: 38 },
  },
  3: {
    level: 3,
    name: '声波水晶镐',
    power: 4,
    desc: '极速开山（4 点/击），一镐震碎深层晶脉岩壁，快速扩张地下王国！',
    nextCost: null,
  },
};

// Worker Recruitment cost progression (hires extra autonomous Chibi diggers & haulers!)
export const WORKER_COSTS = [
  null, // 1 starter worker
  { gold: 22, wood: 10 },
  { gold: 38, mushroom: 6 },
  { gold: 56, crystal: 3 },
  { gold: 80, crystal: 5, sap: 5 },
];

// Cave Facilities the player can build inside ANY carved room they dug!
export const ROOM_FACILITIES = {
  sap_tap: {
    id: 'sap_tap',
    name: '树汁导管',
    allowedRows: [1, 2],
    cost: { wood: 8, gold: 6 },
    produces: 'sap',
    ratePerMin: 12,
    clickYield: 2,
    tag: '点灯燃料 · 树汁',
    desc: '收集树根渗出的琥珀树汁（用于点亮新挖出的洞窟挂灯）。在亮灯或 0F 阳光滋养下产速大增！',
  },
  mushroom_bed: {
    id: 'mushroom_bed',
    name: '荧光菌圃',
    allowedRows: [1, 2, 3],
    cost: { wood: 10, gold: 8 },
    produces: 'mushroom',
    ratePerMin: 15,
    clickYield: 2,
    tag: '灌溉 ×2 · 菌菇',
    desc: '在湿润洞窟里培育发光荧光菌。若深层建成【水力水车水泵】，净水灌溉直接令产速 ×2！',
  },
  miner_hollow: {
    id: 'miner_hollow',
    name: '矿工树洞屋',
    allowedRows: [1, 2, 3],
    cost: { wood: 12, mushroom: 4, gold: 14 },
    produces: null,
    addsWorker: true,
    tag: '+1 掘进小居民',
    desc: '温馨圆窗地下小屋，入住一位新的小居民，自动攀爬你挖出的木梯帮手采矿与运货！',
  },
  crystal_rig: {
    id: 'crystal_rig',
    name: '声波晶矿架',
    allowedRows: [3, 4, 5],
    cost: { wood: 14, sap: 3, gold: 16 },
    produces: 'crystal',
    ratePerMin: 12,
    clickYield: 2,
    tag: '高价水晶开采',
    desc: '在深层晶岩或暗河旁架设采晶木架，持续开采高价值声波水晶。',
  },
  waterwheel_pump: {
    id: 'waterwheel_pump',
    name: '水力水车水泵',
    allowedRows: [4, 5],
    cost: { wood: 18, sap: 3, crystal: 3, gold: 22 },
    produces: 'crystal',
    ratePerMin: 10,
    clickYield: 2,
    tag: '跨层水力枢纽 ×2',
    desc: '借深层暗河驱动大木水车，向上层所有洞窟泵送净水，令【全浅层树汁与菌菇产速 ×2】且【小居民爬梯提速 ×1.4】！',
  },
};

export const TRAVELER_ORDERS = [
  { id: 'o1', guest: '林间画师', title: '收集树根琥珀与荧光菌', req: { sap: 2, mushroom: 3 }, rewardGold: 28 },
  { id: 'o2', guest: '地质学者', title: '研究浅层木材与菌菇标本', req: { wood: 8, mushroom: 5 }, rewardGold: 36 },
  { id: 'o3', guest: '宝石旅商', title: '收购地心声波水晶', req: { crystal: 2, sap: 3 }, rewardGold: 48 },
  { id: 'o4', guest: '飞艇技师', title: '整套三层地心补给', req: { wood: 10, mushroom: 5, crystal: 3 }, rewardGold: 72 },
];

export const INITIAL_STATE = {
  resources: {
    gold: 26,
    wood: 18,
    mushroom: 3,
    sap: 2,
    crystal: 0,
  },
  pickaxeLevel: 1,
  hiredWorkers: 1,
  sunBuffTimer: 0,
  orderIndex: 0,
  ordersCompleted: 0,
  totalDug: 1,
  // Cells map: key "row,col" -> { state: 'solid'|'dug', hp, maxHp, lit: boolean, facility: string|null, level: number }
  // Initial world starts with ONLY (1,0) entry cavern dug right under the 0F wellhead!
  cells: {},
};

export const STORAGE_KEY = 'earthcore_glimmer_dig_v3';

export function buildInitialCells() {
  const cells = {};
  for (let r = 1; r <= GRID_ROWS; r++) {
    const strata = STRATA_BY_ROW[r];
    for (let c = GRID_MIN_COL; c <= GRID_MAX_COL; c++) {
      const k = cellKey(r, c);
      const isStarter = r === 1 && c === 0;
      cells[k] = {
        row: r,
        col: c,
        state: isStarter ? 'dug' : 'solid',
        hp: isStarter ? 0 : strata.maxHp,
        maxHp: strata.maxHp,
        vein: isStarter ? null : CELL_VEINS[k] || null,
        lit: false, // Even the starter entry cavern starts dim so the player gets to switch ON the first lamp FREE!
        facility: null,
        level: 1,
      };
    }
  }
  return cells;
}

export function getActiveQuestText(state) {
  const dugCells = Object.values(state.cells || {}).filter((c) => c.state === 'dug');
  const litCells = dugCells.filter((c) => c.lit);
  const hasFacility = dugCells.some((c) => Boolean(c.facility));
  const hasDeep = dugCells.some((c) => c.row >= 3);
  const hasRiver = dugCells.some((c) => c.row >= 4);
  const hasPump = dugCells.some((c) => c.facility === 'waterwheel_pump');

  if (litCells.length === 0) {
    return '点击井口下方洞里的【琥珀挂灯】免费开灯照亮地洞，再点击两侧带虚框的土块亲手向右/左/下挖洞扩张！';
  }
  if (dugCells.length < 4) {
    return `继续点击相邻的 3D 土块亲手挖洞扩张（已开拓 ${dugCells.length} 格）！横向挖开会自动打通隔墙，向下挖会自动架木梯`;
  }
  if (!hasFacility) {
    return '点击你亲手挖出的空洞窟，在里面建造【树汁导管】或【荧光菌圃】，也可以点上方地表升级矿镐！';
  }
  if ((state.pickaxeLevel || 1) < 2 && !hasDeep) {
    return '点击左上角【矿镐 Lv.1】升级青铜掘进镐（双倍挖掘力），一路向下挖穿青灰古岩层寻找暗河与晶脉！';
  }
  if (!hasRiver) {
    return '继续向下挖掘至第 4 层【青碧暗河层】，挖穿地下暗河与冰蓝声波晶脉！';
  }
  if (!hasPump) {
    return '已挖通地下暗河！在暗河洞窟中建造【水力水车水泵】，泵水反哺全上层令产速 ×2！';
  }
  return `已亲手开拓 ${dugCells.length}/45 格地心洞窟（点亮 ${litCells.length} 盏灯）· 自由拖拽全屏继续向四周与深处扩张！`;
}
