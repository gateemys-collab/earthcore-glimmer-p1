import {
  PICKAXE_LEVELS,
  RESOURCE_META,
  ROOM_FACILITIES,
  STRATA_BY_ROW,
  getActiveQuestText,
} from './config.js';

// Strictly minimalist linear vector SVGs (explicit width/height for Safari WebKit stability, zero Emoji!)
const ICONS = {
  gold: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 8v8"/></svg>`,
  wood: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="10" rx="4"/><ellipse cx="17" cy="12" rx="2.5" ry="5"/><path d="M7 10h6M6 14h5"/></svg>`,
  mushroom: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13a8 8 0 0 1 16 0Z"/><path d="M10 13v5a2 2 0 0 0 4 0v-5"/><circle cx="9.5" cy="9.5" r="0.8" fill="currentColor"/><circle cx="14.5" cy="8.5" r="0.8" fill="currentColor"/></svg>`,
  sap: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5C8.5 8.5 6.5 11.8 6.5 14.8a5.5 5.5 0 0 0 11 0c0-3-2-6.3-5.5-11.3Z"/><path d="M10 15.5a2 2 0 0 0 2 2"/></svg>`,
  crystal: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2.5 18.5 9.5 12 21.5 5.5 9.5"/><path d="M5.5 9.5h13M12 2.5v19"/></svg>`,
  pickaxe: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 5c3 1 5 3 6 6"/><path d="M17 7L5 19"/><path d="M10 4l4 1-2 4"/></svg>`,
  worker: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>`,
  lamp: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.7.6 1 1.4 1 2.5h6c0-1.1.3-1.9 1-2.5A6 6 0 0 0 12 3Z"/></svg>`,
  order: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/></svg>`,
  water: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 15c2-1.4 4-1.4 6 0s4 1.4 6 0 4-1.4 6 0"/><path d="M12 4v7m0-7l-3 3m3-3l3 3"/></svg>`,
  surface: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2"/></svg>`,
  shallow: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V11a8 8 0 0 1 16 0v9"/><path d="M8 20v-7a4 4 0 0 1 8 0v7"/></svg>`,
  deep: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 16c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/><polygon points="12 3 15.5 8 12 12.5 8.5 8"/></svg>`,
  sap_tap: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v7c0 3 4 4 4 7a4 4 0 0 1-8 0c0-3 4-4 4-7"/></svg>`,
  mushroom_bed: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13a7 7 0 0 1 14 0Z"/><path d="M10 13v6h4v-6"/></svg>`,
  miner_hollow: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19c1-8 5-13 9-13s8 5 9 13Z"/><circle cx="12" cy="14" r="3"/></svg>`,
  crystal_rig: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 18 10 12 21 6 10"/><path d="M6 10h12"/></svg>`,
  waterwheel_pump: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.2"/><path d="M12 5v14M5 12h14"/></svg>`,
  harvest: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0l-4-4m4 4l4-4"/><path d="M5 19h14"/></svg>`,
  upgrade: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5m0 0l-5 5m5-5l5 5"/></svg>`,
};

export function createUI({ sim, cameraRig }) {
  const hudRoot = document.getElementById('hud');
  const resEls = {
    gold: document.getElementById('res-gold'),
    wood: document.getElementById('res-wood'),
    mushroom: document.getElementById('res-mushroom'),
    sap: document.getElementById('res-sap'),
    crystal: document.getElementById('res-crystal'),
  };

  const pickBtn = document.getElementById('btn-pickaxe');
  const pickText = document.getElementById('chip-pickaxe-text');
  const workerBtn = document.getElementById('btn-workers');
  const workerText = document.getElementById('chip-worker-text');
  const orderBtn = document.getElementById('btn-order');
  const orderText = document.getElementById('chip-order-text');
  const pumpChip = document.getElementById('chip-pump');
  const pumpText = document.getElementById('chip-pump-text');
  const progressBadge = document.getElementById('progress-badge');

  const depthButtonsContainer = document.getElementById('depth-buttons');
  const rulerTrack = document.querySelector('.ruler-track');
  const liftDot = document.getElementById('lift-dot');
  const questBar = document.getElementById('quest-bar');
  const questText = document.getElementById('quest-text');
  const drawer = document.getElementById('action-drawer');
  const drawerTitle = document.getElementById('drawer-title');
  const drawerSub = document.getElementById('drawer-sub');
  const drawerBody = document.getElementById('drawer-body');
  const drawerClose = document.getElementById('drawer-close');
  const resetBtn = document.getElementById('btn-reset');
  const floatLayer = document.getElementById('float-layer');

  document.querySelectorAll('[data-svg]').forEach((el) => {
    const k = el.getAttribute('data-svg');
    if (ICONS[k]) el.innerHTML = ICONS[k];
  });

  const prevRes = { gold: null, wood: null, mushroom: null, sap: null, crystal: null };
  const depthBtns = new Map();

  const navItems = [
    { key: 'surface', icon: 'surface', label: '0F 地表', sub: '营地工坊' },
    { key: 'shallow', icon: 'shallow', label: '浅层地洞', sub: '-1F ~ -2F' },
    { key: 'deep', icon: 'deep', label: '深层暗河', sub: '-3F ~ -5F' },
  ];
  depthButtonsContainer.innerHTML = '';
  for (const item of navItems) {
    const btn = document.createElement('button');
    btn.className = 'depth-btn';
    btn.id = `depth-${item.key}`;
    btn.innerHTML = `
      <span class="depth-svg">${ICONS[item.icon]}</span>
      <span class="depth-meta">
        <strong>${item.label}</strong>
        <small>${item.sub}</small>
      </span>
    `;
    btn.addEventListener('click', () => {
      sim.clearSelection();
      cameraRig.focusPreset(item.key);
      render();
    });
    depthButtonsContainer.appendChild(btn);
    depthBtns.set(item.key, btn);
  }
  if (rulerTrack) rulerTrack.style.height = '136px';

  pickBtn.addEventListener('click', () => sim.selectTarget({ kind: 'forge' }));
  workerBtn.addEventListener('click', () => sim.selectTarget({ kind: 'workers' }));
  orderBtn.addEventListener('click', () => {
    const ord = sim.getActiveOrder();
    if (ord && sim.canAfford(ord.req)) {
      sim.deliverOrder();
    } else {
      sim.selectTarget({ kind: 'order' });
    }
  });
  drawerClose.addEventListener('click', () => sim.clearSelection());

  let resetArmed = false;
  let resetTimeout = null;
  resetBtn.addEventListener('click', () => {
    if (!resetArmed) {
      resetArmed = true;
      resetBtn.classList.add('armed');
      clearTimeout(resetTimeout);
      resetTimeout = setTimeout(() => {
        resetArmed = false;
        resetBtn.classList.remove('armed');
      }, 2800);
    } else {
      sim.resetProgress();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') sim.clearSelection();
    if (e.key === '1') cameraRig.focusPreset('surface');
    if (e.key === '2') cameraRig.focusPreset('shallow');
    if (e.key === '3') cameraRig.focusPreset('deep');
  });

  function syncDepthTheme(zone) {
    hudRoot.dataset.layer = zone === 'surface' ? '0' : zone === 'shallow' ? '-1' : '-2';
    for (const [key, btn] of depthBtns.entries()) {
      btn.classList.toggle('active', key === zone);
    }
  }

  function renderCostChips(cost) {
    const entries = Object.entries(cost || {});
    if (entries.length === 0) return `<span class="cost-chip ok"><span>免费</span></span>`;
    return entries
      .map(([k, amt]) => {
        const ok = (sim.state.resources[k] || 0) >= amt;
        const meta = RESOURCE_META[k];
        return `<span class="cost-chip ${ok ? 'ok' : 'lack'}" data-res="${k}">
          <span class="svg-xs">${ICONS[k] || ''}</span>
          <span>${amt}</span>
          <span class="sr-only">${meta ? meta.name : k}</span>
        </span>`;
      })
      .join('');
  }

  function renderDrawer() {
    const sel = sim.selectedTarget;
    if (!sel) {
      drawer.classList.remove('open');
      questBar.classList.remove('hidden');
      return;
    }

    questBar.classList.add('hidden');
    drawer.classList.add('open');

    // 1. Pickaxe Forge Upgrade Card
    if (sel.kind === 'forge') {
      const pick = sim.getPickaxeConfig();
      const canUp = pick.nextCost ? sim.canAfford(pick.nextCost) : false;
      const next = PICKAXE_LEVELS[pick.level + 1];

      drawerTitle.textContent = `营地矿镐工坊 · ${pick.name} (Lv.${pick.level})`;
      drawerSub.textContent = `当前每次点击挖掘力：${pick.power} · 升级可快速劈开深层古岩与暗河晶脉`;

      const actHtml = pick.nextCost
        ? `<button class="act-btn ${canUp ? 'primary' : 'disabled'}" id="act-upgrade-pick">
            <span class="svg-sm">${ICONS.pickaxe}</span>
            <span>锻造 ${next.name}</span>
            <span class="inline-costs">${renderCostChips(pick.nextCost)}</span>
          </button>`
        : `<span class="act-btn disabled">已锻造最高阶水晶镐</span>`;

      drawerBody.innerHTML = `<div class="inspect-row">
        <div class="inspect-info">
          <span class="build-icon lg">${ICONS.pickaxe}</span>
          <p class="build-desc">${next ? next.desc : pick.desc}</p>
        </div>
        <div class="inspect-actions">${actHtml}</div>
      </div>`;

      const b = document.getElementById('act-upgrade-pick');
      if (b) b.addEventListener('click', () => sim.upgradePickaxe());
      return;
    }

    // 2. Worker Recruitment Card
    if (sel.kind === 'workers') {
      const cost = sim.getNextWorkerCost();
      const canHire = cost ? sim.canAfford(cost) : false;
      const curCount = sim.getTotalWorkerCapacity();

      drawerTitle.textContent = `地心掘进小队 · 当前 ${curCount} 名小居民`;
      drawerSub.textContent = '小居民会自动顺着你亲手挖出的木梯上下巡逻，并协助挥镐挖洞！';

      const actHtml = cost
        ? `<button class="act-btn ${canHire ? 'primary' : 'disabled'}" id="act-hire-worker">
            <span class="svg-sm">${ICONS.worker}</span>
            <span>招募 1 名小居民</span>
            <span class="inline-costs">${renderCostChips(cost)}</span>
          </button>`
        : `<span class="act-btn disabled">营地直招已满（可在地下建矿工树洞屋继续扩编）</span>`;

      drawerBody.innerHTML = `<div class="inspect-row">
        <div class="inspect-info">
          <span class="build-icon lg">${ICONS.worker}</span>
          <p class="build-desc">点击你想挖的 3D 土块时，最近的小居民也会立刻爬梯子跑过来挥镐帮手！</p>
        </div>
        <div class="inspect-actions">${actHtml}</div>
      </div>`;

      const b = document.getElementById('act-hire-worker');
      if (b) b.addEventListener('click', () => sim.hireWorker());
      return;
    }

    // 3. Surface Traveler Order Card
    if (sel.kind === 'order') {
      const ord = sim.getActiveOrder();
      const canDel = sim.canAfford(ord.req);
      drawerTitle.textContent = `地表旅人订单 · ${ord.guest}`;
      drawerSub.textContent = `已完成 ${sim.state.ordersCompleted || 0} 单 · 卖出地心特产赚金币升级矿镐与扩建洞窟`;

      drawerBody.innerHTML = `<div class="inspect-row">
        <div class="inspect-info">
          <span class="build-icon lg">${ICONS.order}</span>
          <p class="build-desc"><strong>${ord.title}</strong>：交付所需物资，立刻获得 <strong>+${ord.rewardGold} 金币</strong>！</p>
        </div>
        <div class="inspect-actions">
          <button class="act-btn ${canDel ? 'primary' : 'disabled'}" id="act-deliver-order">
            <span class="svg-sm">${ICONS.gold}</span>
            <span>${canDel ? '立即交付' : '物资不足'}</span>
            <span class="inline-costs">${renderCostChips(ord.req)}</span>
          </button>
        </div>
      </div>`;

      const b = document.getElementById('act-deliver-order');
      if (b) {
        b.addEventListener('click', () => {
          if (sim.deliverOrder()) sim.clearSelection();
        });
      }
      return;
    }

    // 4. Dug Cave Chamber Card (Light Switch + Biome-Specific Facilities!)
    if (sel.kind === 'cell_dug') {
      const cell = sim.state.cells[sel.key];
      if (!cell || cell.state !== 'dug') {
        sim.clearSelection();
        return;
      }
      const strata = STRATA_BY_ROW[cell.row];
      const isFreeLamp = !cell.lit && sim.getLitCount() === 0;
      const lampCost = cell.lit ? null : isFreeLamp ? {} : { sap: 1 };
      const canLight = cell.lit || sim.canAfford(lampCost);

      drawerTitle.textContent = `-${cell.row}F ${strata.name} · ${cell.lit ? '已开灯' : '幽暗未点灯'}`;
      drawerSub.textContent = cell.lit
        ? '暖光照明中（室内设施产速 ×1.45）· 可随时开关此洞挂灯'
        : '点亮洞窟挂灯驱散黑暗并提升产速 +45%，首盏完全免费！';

      const lampBtnHtml = `<button class="act-btn ${canLight ? 'secondary' : 'disabled'}" id="act-room-lamp">
        <span class="svg-sm">${ICONS.lamp}</span>
        <span>${cell.lit ? '关灯' : '开灯照亮'}</span>
        ${lampCost ? `<span class="inline-costs">${renderCostChips(lampCost)}</span>` : ''}
      </button>`;

      if (!cell.facility) {
        const options = Object.values(ROOM_FACILITIES).filter((f) => f.allowedRows.includes(cell.row));
        drawerBody.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:10px;">
            <span style="font-size:12px;opacity:0.85;">在这间你亲手挖出的洞窟中布置设施：</span>
            ${lampBtnHtml}
          </div>
          <div class="build-grid">${options
            .map((def) => {
              const ok = sim.canAfford(def.cost);
              return `<button class="build-card ${ok ? '' : 'disabled'}" data-fac="${def.id}">
                <div class="build-head">
                  <span class="build-icon">${ICONS[def.id] || ''}</span>
                  <div class="build-titles">
                    <strong>${def.name}</strong>
                    <span class="build-tag">${def.tag}</span>
                  </div>
                </div>
                <p class="build-desc">${def.desc}</p>
                <div class="build-foot">
                  <div class="cost-row">${renderCostChips(def.cost)}</div>
                  <span class="build-cta">${ok ? '建造' : '不足'}</span>
                </div>
              </button>`;
            })
            .join('')}</div>`;

        drawerBody.querySelectorAll('[data-fac]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const facId = btn.getAttribute('data-fac');
            if (sim.buildFacilityInCell(sel.key, facId)) {
              sim.clearSelection();
            }
          });
        });
      } else {
        const def = ROOM_FACILITIES[cell.facility];
        const harvestHtml = def.produces
          ? `<button class="act-btn primary" id="act-room-harvest">
              <span class="svg-sm">${ICONS.harvest}</span>
              <span>手动采集 +${(def.clickYield || 1) * (cell.level || 1)}</span>
            </button>`
          : '';

        drawerBody.innerHTML = `<div class="inspect-row">
          <div class="inspect-info">
            <span class="build-icon lg">${ICONS[def.id] || ''}</span>
            <p class="build-desc"><strong>${def.name}</strong>：${def.desc}</p>
          </div>
          <div class="inspect-actions">
            ${harvestHtml}
            ${lampBtnHtml}
          </div>
        </div>`;

        const hBtn = document.getElementById('act-room-harvest');
        if (hBtn) hBtn.addEventListener('click', () => sim.harvestCellFacility(sel.key));
      }

      const lBtn = document.getElementById('act-room-lamp');
      if (lBtn) lBtn.addEventListener('click', () => sim.toggleRoomLight(sel.key));
    }
  }

  function render() {
    for (const key of Object.keys(resEls)) {
      const val = Math.floor(sim.state.resources[key] || 0);
      const el = resEls[key];
      if (!el) continue;
      if (prevRes[key] !== val) {
        el.textContent = String(val);
        if (prevRes[key] !== null && val > prevRes[key]) {
          el.classList.remove('bump');
          void el.offsetWidth;
          el.classList.add('bump');
        }
        prevRes[key] = val;
      }
    }

    const pick = sim.getPickaxeConfig();
    const pickReady = Boolean(pick.nextCost && sim.canAfford(pick.nextCost));
    pickText.textContent = pickReady ? `升级矿镐 Lv.${pick.level + 1}` : `${pick.name} Lv.${pick.level}`;
    pickBtn.classList.toggle('ready', pickReady);

    const wCost = sim.getNextWorkerCost();
    const wReady = Boolean(wCost && sim.canAfford(wCost));
    workerText.textContent = `小居民 ${sim.getTotalWorkerCapacity()}人${wReady ? ' +可招' : ''}`;
    workerBtn.classList.toggle('lit', wReady);

    const ord = sim.getActiveOrder();
    const ordReady = Boolean(ord && sim.canAfford(ord.req));
    orderText.textContent = ordReady ? `交付订单 +${ord.rewardGold}金` : `旅人订单 · ${ord.guest}`;
    orderBtn.classList.toggle('ready', ordReady);

    const pumping = sim.isWaterPumping();
    pumpText.textContent = pumping ? '水力灌溉 ×2' : '水力待建';
    pumpChip.classList.toggle('active-water', pumping);

    progressBadge.textContent = `已掘 ${sim.getDugCount()}/45 · 亮灯 ${sim.getLitCount()}`;
    questText.textContent = getActiveQuestText(sim.state);
    syncDepthTheme(cameraRig.depthZone);
    renderDrawer();
  }

  function updateDepthDot(normDepth) {
    if (!liftDot) return;
    const pct = 14 + normDepth * 72;
    liftDot.style.top = `${pct.toFixed(1)}%`;
  }

  function spawnFloatingPop(screenX, screenY, text, color = '#fff2c8') {
    const el = document.createElement('div');
    el.className = 'float-pop';
    el.textContent = text;
    el.style.left = `${screenX}px`;
    el.style.top = `${screenY}px`;
    el.style.color = color;
    floatLayer.appendChild(el);
    setTimeout(() => el.remove(), 1300);
  }

  render();

  return {
    render,
    syncDepthTheme,
    updateDepthDot,
    spawnFloatingPop,
  };
}
