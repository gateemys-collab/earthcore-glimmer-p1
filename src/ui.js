import {
  CARVE_TOOLS,
  FREEFORM_FACILITIES,
  RESOURCE_META,
  getActiveQuestText,
} from './config.js';

// Strictly minimalist linear SVGs (explicit width/height for Safari stability, zero Emoji!)
const ICONS = {
  gold: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 8v8"/></svg>`,
  wood: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="10" rx="4"/><ellipse cx="17" cy="12" rx="2.5" ry="5"/><path d="M7 10h6M6 14h5"/></svg>`,
  mushroom: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13a8 8 0 0 1 16 0Z"/><path d="M10 13v5a2 2 0 0 0 4 0v-5"/><circle cx="9.5" cy="9.5" r="0.8" fill="currentColor"/><circle cx="14.5" cy="8.5" r="0.8" fill="currentColor"/></svg>`,
  sap: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5C8.5 8.5 6.5 11.8 6.5 14.8a5.5 5.5 0 0 0 11 0c0-3-2-6.3-5.5-11.3Z"/><path d="M10 15.5a2 2 0 0 0 2 2"/></svg>`,
  crystal: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2.5 18.5 9.5 12 21.5 5.5 9.5"/><path d="M5.5 9.5h13M12 2.5v19"/></svg>`,
  carve: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 5c3 1 5 3 6 6"/><path d="M17 7L5 19"/><path d="M10 4l4 1-2 4"/></svg>`,
  lamp: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.7.6 1 1.4 1 2.5h6c0-1.1.3-1.9 1-2.5A6 6 0 0 0 12 3Z"/></svg>`,
  build: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/></svg>`,
  pan: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M3 12h18"/><path d="M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/></svg>`,
  order: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/></svg>`,
  surface: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2"/></svg>`,
  shallow: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V11a8 8 0 0 1 16 0v9"/><path d="M8 20v-7a4 4 0 0 1 8 0v7"/></svg>`,
  deep: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 16c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/><polygon points="12 3 15.5 8 12 12.5 8.5 8"/></svg>`,
  sap_tap: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v7c0 3 4 4 4 7a4 4 0 0 1-8 0c0-3 4-4 4-7"/></svg>`,
  mushroom_bed: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13a7 7 0 0 1 14 0Z"/><path d="M10 13v6h4v-6"/></svg>`,
  moss_hollow: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19c1-8 5-13 9-13s8 5 9 13Z"/><circle cx="12" cy="14" r="3"/></svg>`,
  crystal_rig: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 18 10 12 21 6 10"/><path d="M6 10h12"/></svg>`,
  waterwheel_pump: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.2"/><path d="M12 5v14M5 12h14"/></svg>`,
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

  const toolUpBtn = document.getElementById('btn-tool-up');
  const toolUpText = document.getElementById('chip-tool-text');
  const orderBtn = document.getElementById('btn-order');
  const orderText = document.getElementById('chip-order-text');
  const wonderChip = document.getElementById('chip-wonder');
  const wonderText = document.getElementById('chip-wonder-text');
  const progressBadge = document.getElementById('progress-badge');

  const depthButtonsContainer = document.getElementById('depth-buttons');
  const rulerTrack = document.querySelector('.ruler-track');
  const liftDot = document.getElementById('lift-dot');
  const questBar = document.getElementById('quest-bar');
  const questText = document.getElementById('quest-text');
  const buildPalette = document.getElementById('build-palette');
  const dockWrap = document.getElementById('bottom-dock-wrap');
  const dockBtns = Array.from(document.querySelectorAll('.dock-btn'));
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

  // Right-edge depth bookmarks
  const navItems = [
    { key: 'surface', icon: 'surface', label: '0F 地表', sub: '晴日林间' },
    { key: 'shallow', icon: 'shallow', label: '浅层地穴', sub: '树根与苔藓' },
    { key: 'deep', icon: 'deep', label: '深层秘境', sub: '暗河与晶洞' },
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
      sim.closeModal();
      cameraRig.focusPreset(item.key);
      render();
    });
    depthButtonsContainer.appendChild(btn);
    depthBtns.set(item.key, btn);
  }
  if (rulerTrack) rulerTrack.style.height = '136px';

  // Creative Tool Dock handlers
  dockBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const t = btn.getAttribute('data-tool');
      sim.setActiveTool(t);
    });
  });

  toolUpBtn.addEventListener('click', () => sim.openModal({ kind: 'tool' }));
  orderBtn.addEventListener('click', () => {
    const ord = sim.getActiveOrder();
    if (ord && sim.canAfford(ord.req)) {
      sim.deliverOrder();
    } else {
      sim.openModal({ kind: 'order' });
    }
  });
  drawerClose.addEventListener('click', () => sim.closeModal());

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
    if (e.key === 'Escape') sim.closeModal();
    if (e.key === '1') sim.setActiveTool('carve');
    if (e.key === '2') sim.setActiveTool('lamp');
    if (e.key === '3') sim.setActiveTool('build');
    if (e.key === '4') sim.setActiveTool('pan');
  });

  function syncDepthTheme(zone) {
    hudRoot.dataset.layer = zone === 'surface' ? '0' : zone === 'shallow' ? '-1' : '-2';
    for (const [key, btn] of depthBtns.entries()) {
      btn.classList.toggle('active', key === zone);
    }
  }

  function renderCostChips(cost) {
    return Object.entries(cost || {})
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

  function renderBuildPalette() {
    const show = sim.activeTool === 'build' && !sim.selectedModal;
    buildPalette.hidden = !show;
    if (!show) return;

    buildPalette.innerHTML = Object.values(FREEFORM_FACILITIES)
      .map((def) => {
        const active = sim.buildSelection === def.id;
        const affordable = sim.canAfford(def.cost);
        return `<button class="pal-item ${active ? 'active' : ''} ${affordable ? '' : 'lack'}" data-fac="${def.id}" title="${def.desc}">
          <span class="pal-svg">${ICONS[def.id] || ''}</span>
          <span class="pal-meta">
            <strong>${def.name}</strong>
            <span class="pal-costs">${renderCostChips(def.cost)}</span>
          </span>
        </button>`;
      })
      .join('');

    buildPalette.querySelectorAll('[data-fac]').forEach((b) => {
      b.addEventListener('click', () => {
        sim.setBuildSelection(b.getAttribute('data-fac'));
      });
    });
  }

  function renderModal() {
    const m = sim.selectedModal;
    if (!m) {
      drawer.classList.remove('open');
      dockWrap.classList.remove('hidden');
      return;
    }

    dockWrap.classList.add('hidden');
    drawer.classList.add('open');

    if (m.kind === 'tool') {
      const tool = sim.getToolConfig();
      const canUp = tool.nextCost ? sim.canAfford(tool.nextCost) : false;
      const next = CARVE_TOOLS[tool.level + 1];

      drawerTitle.textContent = `雕刻工具升级 · ${tool.name} (Lv.${tool.level})`;
      drawerSub.textContent = `当前自由雕凿半径 ${tool.brushRadius.toFixed(2)} · 升级后雕洞更宽敞圆润`;

      const actHtml = tool.nextCost
        ? `<button class="act-btn ${canUp ? 'primary' : 'disabled'}" id="act-up-tool">
            <span class="svg-sm">${ICONS.carve}</span>
            <span>升级 ${next.name}</span>
            <span class="inline-costs">${renderCostChips(tool.nextCost)}</span>
          </button>`
        : `<span class="act-btn disabled">已升至最高阶星辉水晶凿</span>`;

      drawerBody.innerHTML = `<div class="inspect-row">
        <div class="inspect-info">
          <span class="build-icon lg">${ICONS.carve}</span>
          <p class="build-desc">${next ? next.desc : tool.desc}</p>
        </div>
        <div class="inspect-actions">${actHtml}</div>
      </div>`;

      const b = document.getElementById('act-up-tool');
      if (b) b.addEventListener('click', () => sim.upgradeCarveTool());
    } else if (m.kind === 'order') {
      const ord = sim.getActiveOrder();
      const canDel = sim.canAfford(ord.req);
      drawerTitle.textContent = `地表旅人订单 · ${ord.guest}`;
      drawerSub.textContent = `已完成 ${sim.state.ordersCompleted || 0} 单 · 卖出你亲手开拓的地心特产`;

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
          if (sim.deliverOrder()) sim.closeModal();
        });
      }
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

    const tool = sim.getToolConfig();
    const toolReady = Boolean(tool.nextCost && sim.canAfford(tool.nextCost));
    toolUpText.textContent = toolReady ? `升级 ${CARVE_TOOLS[tool.level + 1].name}` : `${tool.name} Lv.${tool.level}`;
    toolUpBtn.classList.toggle('ready', toolReady);

    const ord = sim.getActiveOrder();
    const ordReady = Boolean(ord && sim.canAfford(ord.req));
    orderText.textContent = ordReady ? `交付订单 +${ord.rewardGold}金` : `旅人订单 · ${ord.guest}`;
    orderBtn.classList.toggle('ready', ordReady);

    const disc = (sim.state.discoveredWonders || []).length;
    wonderText.textContent = sim.isWaterPumping() ? `奇观 ${disc}/7 · 水力 ×2` : `奇观 ${disc}/7`;
    wonderChip.classList.toggle('active-water', sim.isWaterPumping() || disc > 0);

    progressBadge.textContent = `已雕 ${sim.state.carvedAreaPct || 3}% · 亮灯 ${sim.getLitCount()}`;
    questText.textContent = getActiveQuestText(sim.state, sim.activeTool);

    dockBtns.forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-tool') === sim.activeTool);
    });

    syncDepthTheme(cameraRig.depthZone);
    renderBuildPalette();
    renderModal();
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
