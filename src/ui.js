import {
  BUILDINGS,
  BUILD_OPTIONS_BY_LAYER,
  CAVE_LIGHTS,
  RESOURCE_META,
  getActiveQuestText,
} from './config.js';

// Strictly minimalist linear vector SVGs (explicit width/height for Safari WebKit stability, zero Emoji!)
const ICONS = {
  gold: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 8v8"/></svg>`,
  wood: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="10" rx="4"/><ellipse cx="17" cy="12" rx="2.5" ry="5"/><path d="M7 10h6M6 14h5"/></svg>`,
  mushroom: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13a8 8 0 0 1 16 0Z"/><path d="M10 13v5a2 2 0 0 0 4 0v-5"/><circle cx="9.5" cy="9.5" r="0.8" fill="currentColor"/><circle cx="14.5" cy="8.5" r="0.8" fill="currentColor"/></svg>`,
  sap: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5C8.5 8.5 6.5 11.8 6.5 14.8a5.5 5.5 0 0 0 11 0c0-3-2-6.3-5.5-11.3Z"/><path d="M10 15.5a2 2 0 0 0 2 2"/></svg>`,
  crystal: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2.5 18.5 9.5 12 21.5 5.5 9.5"/><path d="M5.5 9.5h13M12 2.5v19"/></svg>`,
  lamp: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.7.6 1 1.4 1 2.5h6c0-1.1.3-1.9 1-2.5A6 6 0 0 0 12 3Z"/></svg>`,
  order: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/></svg>`,
  water: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 15c2-1.4 4-1.4 6 0s4 1.4 6 0 4-1.4 6 0"/><path d="M2 19c2-1.4 4-1.4 6 0s4 1.4 6 0 4-1.4 6 0"/><path d="M12 4v7m0-7l-3 3m3-3l3 3"/></svg>`,
  overview: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="5" rx="1.2"/><rect x="4" y="10" width="16" height="4" rx="1.2"/><rect x="4" y="16" width="16" height="5" rx="1.2"/></svg>`,
  surface: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2"/></svg>`,
  cavern: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V11a8 8 0 0 1 16 0v9"/><path d="M8 20v-7a4 4 0 0 1 8 0v7"/></svg>`,
  river: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 16c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/><path d="M2 20c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/><polygon points="12 3 15.5 8 12 12.5 8.5 8"/></svg>`,
  shaft: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3v18M18 3v18M6 7h12M6 12h12M6 17h12"/></svg>`,
  sun_tree: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="5"/><path d="M12 14v7M9 21h6"/></svg>`,
  curio_shop: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h16l-1.5-5h-13Z"/><path d="M5 10v9h14v-9"/><path d="M9 19v-5h6v5"/></svg>`,
  camp_cabin: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/></svg>`,
  sun_greenhouse: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V11l8-7 8 7v9Z"/><path d="M12 4v16M4 13h16"/></svg>`,
  root_tap: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v7c0 3 4 4 4 7a4 4 0 0 1-8 0c0-3 4-4 4-7"/></svg>`,
  mushroom_bed: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13a7 7 0 0 1 14 0Z"/><path d="M10 13v6h4v-6"/></svg>`,
  moss_hollow: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19c1-8 5-13 9-13s8 5 9 13Z"/><circle cx="12" cy="14" r="3"/></svg>`,
  crystal_vein: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 18 10 12 21 6 10"/><path d="M6 10h12"/></svg>`,
  waterwheel_pump: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.2"/><path d="M12 5v14M5 12h14"/></svg>`,
  beaver_dock: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17h18M5 17V9l7-4 7 4v8"/><circle cx="12" cy="12" r="2"/></svg>`,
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

  const quickLightBtn = document.getElementById('btn-quick-light');
  const synLightText = document.getElementById('syn-light-text');
  const orderChipBtn = document.getElementById('btn-order-chip');
  const synOrderText = document.getElementById('syn-order-text');
  const synPumpChip = document.getElementById('syn-pump-chip');
  const synPumpText = document.getElementById('syn-pump-text');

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

  // Inject custom linear SVG icons cleanly
  document.querySelectorAll('[data-svg]').forEach((el) => {
    const key = el.getAttribute('data-svg');
    if (ICONS[key]) el.innerHTML = ICONS[key];
  });

  const prevRes = { gold: null, wood: null, mushroom: null, sap: null, crystal: null };
  const depthBtns = new Map();

  // Build 4-button vertical cross-section depth ruler (全览 + 0F + -1F + -2F)
  const navItems = [
    { key: 'overview', icon: 'overview', label: '三层全览', sub: '剖面总览' },
    { key: '0', icon: 'surface', label: '0F 地表', sub: '阳光集市' },
    { key: '-1', icon: 'cavern', label: '-1F 树根洞', sub: '微光生态' },
    { key: '-2', icon: 'river', label: '-2F 暗河洞', sub: '水晶水力' },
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
      const targetKey = item.key === 'overview' ? 'overview' : Number(item.key);
      cameraRig.focusPreset(targetKey);
      render();
    });
    depthButtonsContainer.appendChild(btn);
    depthBtns.set(item.key, btn);
  }
  if (rulerTrack) {
    rulerTrack.style.height = '186px';
  }

  quickLightBtn.addEventListener('click', () => {
    sim.quickToggleLights(cameraRig.currentLayer);
  });

  orderChipBtn.addEventListener('click', () => {
    const ord = sim.getActiveOrder();
    if (ord && sim.canAfford(ord.req)) {
      sim.deliverOrder();
    } else {
      sim.selectOrder();
    }
  });

  drawerClose.addEventListener('click', () => sim.clearSelection());

  let resetArmed = false;
  let resetTimeout = null;
  resetBtn.addEventListener('click', () => {
    if (!resetArmed) {
      resetArmed = true;
      resetBtn.classList.add('armed');
      resetBtn.setAttribute('title', '再次点击确认重置');
      clearTimeout(resetTimeout);
      resetTimeout = setTimeout(() => {
        resetArmed = false;
        resetBtn.classList.remove('armed');
        resetBtn.setAttribute('title', '重置进度');
      }, 2800);
    } else {
      sim.resetProgress();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') sim.clearSelection();
    if (e.key === '0') cameraRig.focusPreset('overview');
    if (e.key === '1') cameraRig.focusPreset(0);
    if (e.key === '2') cameraRig.focusPreset(-1);
    if (e.key === '3') cameraRig.focusPreset(-2);
    if (e.key === 'l' || e.key === 'L') sim.quickToggleLights(cameraRig.currentLayer);
  });

  function syncTheme(layerId, presetKey) {
    hudRoot.dataset.layer = String(layerId);
    const activeKey = presetKey || String(layerId);
    for (const [key, btn] of depthBtns.entries()) {
      btn.classList.toggle('active', key === activeKey);
    }
  }

  function renderCostChips(cost) {
    const entries = Object.entries(cost || {});
    if (entries.length === 0) {
      return `<span class="cost-chip ok"><span>免费</span></span>`;
    }
    return entries
      .map(([k, amt]) => {
        const have = sim.state.resources[k] || 0;
        const ok = have >= amt;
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

    // 1. Cave Light Switch / Kindle Card
    if (sel.kind === 'cave_light') {
      const cfg = CAVE_LIGHTS.find((c) => c.id === sel.lightId);
      if (!cfg) return;
      const st = sim.state.lights[cfg.id] || { unlocked: false, on: false };
      const affordable = st.unlocked || sim.canAfford(cfg.unlockCost);

      drawerTitle.textContent = `${cfg.name} · ${st.on ? '已点亮' : st.unlocked ? '已关闭' : '未点亮'}`;
      drawerSub.textContent = `${cfg.layer}F 洞窟微光照明 · 点亮后可随时自由开关`;

      const btnLabel = st.unlocked ? (st.on ? '关闭此灯' : '重新开灯') : '点亮洞窟';
      const costHtml = st.unlocked ? '' : `<span class="inline-costs">${renderCostChips(cfg.unlockCost)}</span>`;

      drawerBody.innerHTML = `<div class="inspect-row">
        <div class="inspect-info">
          <span class="build-icon lg">${ICONS.lamp}</span>
          <p class="build-desc">${cfg.desc}</p>
        </div>
        <div class="inspect-actions">
          <button class="act-btn ${affordable ? 'primary' : 'disabled'}" id="act-toggle-light">
            <span class="svg-sm">${ICONS.lamp}</span>
            <span>${btnLabel}</span>
            ${costHtml}
          </button>
        </div>
      </div>`;

      const lBtn = document.getElementById('act-toggle-light');
      if (lBtn) lBtn.addEventListener('click', () => sim.interactCaveLight(cfg.id, false));
      return;
    }

    // 2. Surface Traveler Cross-Layer Order Card
    if (sel.kind === 'order') {
      const ord = sim.getActiveOrder();
      const canDeliver = sim.canAfford(ord.req);
      drawerTitle.textContent = `地表旅人订单 · ${ord.guest}`;
      drawerSub.textContent = `已完成 ${sim.state.ordersCompleted || 0} 单 · 整合三层特产换取高额金币`;

      drawerBody.innerHTML = `<div class="inspect-row">
        <div class="inspect-info">
          <span class="build-icon lg">${ICONS.order}</span>
          <p class="build-desc"><strong>${ord.title}</strong>：需要 ${Object.entries(ord.req)
            .map(([k, v]) => `${v} ${RESOURCE_META[k]?.name || k}`)
            .join(' + ')}，交付立得 <strong>+${ord.rewardGold} 金币</strong>${
            ord.rewardSap ? ` 与 <strong>+${ord.rewardSap} 树汁</strong>` : ''
          }！</p>
        </div>
        <div class="inspect-actions">
          <button class="act-btn ${canDeliver ? 'primary' : 'disabled'}" id="act-deliver-order">
            <span class="svg-sm">${ICONS.gold}</span>
            <span>${canDeliver ? '立即交付' : '物资不足'}</span>
            <span class="inline-costs">${renderCostChips(ord.req)}</span>
          </button>
        </div>
      </div>`;

      const dBtn = document.getElementById('act-deliver-order');
      if (dBtn) {
        dBtn.addEventListener('click', () => {
          if (sim.deliverOrder()) sim.clearSelection();
        });
      }
      return;
    }

    // 3. Central Shaft Upgrade Card
    if (sel.kind === 'shaft') {
      const cfg = sim.getShaftConfig();
      const canUp = cfg.nextCost ? sim.canAfford(cfg.nextCost) : false;
      const pumpNote = sim.isWaterPumping() ? ' · 水力提速 ×1.5 生效中' : '';
      drawerTitle.textContent = `中央竖井 · Lv.${cfg.level} ${cfg.name}`;
      drawerSub.textContent = `升降梯速度 ×${cfg.speedMult.toFixed(2)} · 运货结算 ×${cfg.valueMult.toFixed(1)}${pumpNote}`;

      const actionHtml = cfg.nextCost
        ? `<button class="act-btn ${canUp ? 'primary' : 'disabled'}" id="act-shaft-upgrade">
            <span class="svg-sm">${ICONS.upgrade}</span>
            <span>升级至 Lv.${cfg.level + 1}</span>
            <span class="inline-costs">${renderCostChips(cfg.nextCost)}</span>
          </button>`
        : `<span class="act-btn disabled">已达最高阶</span>`;

      drawerBody.innerHTML = `<div class="inspect-row">
        <div class="inspect-info">
          <span class="build-icon lg">${ICONS.shaft}</span>
          <p class="build-desc">${cfg.nextPreview}</p>
        </div>
        <div class="inspect-actions">${actionHtml}</div>
      </div>`;

      const sBtn = document.getElementById('act-shaft-upgrade');
      if (sBtn) sBtn.addEventListener('click', () => sim.upgradeShaft());
      return;
    }

    // 4. Plot Build / Inspect Card
    const rec = sim.plotRecords.get(sel.slotId);
    if (!rec) {
      drawer.classList.remove('open');
      questBar.classList.remove('hidden');
      return;
    }

    const built = sim.state.plots[sel.slotId];
    if (!built) {
      const layer = rec.def.layer;
      const titles = {
        0: ['0F 林间空地 · 兴建设施', '打造地表阳光与旅人营地'],
        '-1': ['-1F 苔藓生态位 · 培育建设', '可受 -2F 水力灌溉与洞窟暖灯加成'],
        '-2': ['-2F 暗河水岸 · 水力与船屋', '建设跨层水力枢纽或河狸船屋'],
      };
      const [t, s] = titles[layer] || ['空地建设', '选择设施'];
      drawerTitle.textContent = t;
      drawerSub.textContent = s;

      const options = BUILD_OPTIONS_BY_LAYER[layer] || [];
      drawerBody.innerHTML = `<div class="build-grid">${options
        .map((typeId) => {
          const def = BUILDINGS[typeId];
          const affordable = sim.canAfford(def.cost);
          return `<button class="build-card ${affordable ? '' : 'disabled'}" data-build="${typeId}">
            <div class="build-head">
              <span class="build-icon">${ICONS[typeId] || ''}</span>
              <div class="build-titles">
                <strong>${def.name}</strong>
                <span class="build-tag">${def.tag}</span>
              </div>
            </div>
            <p class="build-desc">${def.desc}</p>
            <div class="build-foot">
              <div class="cost-row">${renderCostChips(def.cost)}</div>
              <span class="build-cta">${affordable ? '建造' : '不足'}</span>
            </div>
          </button>`;
        })
        .join('')}</div>`;

      drawerBody.querySelectorAll('[data-build]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const typeId = btn.getAttribute('data-build');
          if (sim.buildOnSlot(sel.slotId, typeId)) {
            sim.clearSelection();
          }
        });
      });
    } else {
      const def = BUILDINGS[built.type];
      const level = built.level || 1;
      const upgradeCost = sim.getUpgradeCost(built.type, level);
      const canUp = sim.canAfford(upgradeCost);

      drawerTitle.textContent = `${def.name} · Lv.${level}`;
      drawerSub.textContent = def.bonusDesc || `${def.tag} · 持续运作中`;

      const harvestBtnHtml = def.produces
        ? `<button class="act-btn primary" id="act-harvest">
            <span class="svg-sm">${ICONS.harvest}</span>
            <span>${built.type === 'sun_tree' ? '采木并滋养 -1F' : `手动采集 +${(def.clickYield || 1) * level}`}</span>
          </button>`
        : '';

      const upgradeBtnHtml = upgradeCost
        ? `<button class="act-btn ${canUp ? 'secondary' : 'disabled'}" id="act-upgrade">
            <span class="svg-sm">${ICONS.upgrade}</span>
            <span>升级至 Lv.${level + 1}</span>
            <span class="inline-costs">${renderCostChips(upgradeCost)}</span>
          </button>`
        : '';

      drawerBody.innerHTML = `<div class="inspect-row">
        <div class="inspect-info">
          <span class="build-icon lg">${ICONS[built.type] || ''}</span>
          <p class="build-desc">${def.desc}</p>
        </div>
        <div class="inspect-actions">
          ${harvestBtnHtml}
          ${upgradeBtnHtml}
        </div>
      </div>`;

      const hBtn = document.getElementById('act-harvest');
      if (hBtn) hBtn.addEventListener('click', () => sim.harvestSlot(sel.slotId));
      const uBtn = document.getElementById('act-upgrade');
      if (uBtn) uBtn.addEventListener('click', () => sim.upgradeSlot(sel.slotId));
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

    // Update live Cross-Layer Synergy & Light Toggle Pills
    const litTotal = sim.getTotalLitCount();
    synLightText.textContent = litTotal === 0 ? '点亮洞窟 0/4' : `洞窟灯光 ${litTotal}/4`;
    quickLightBtn.classList.toggle('lit', litTotal > 0);

    const ord = sim.getActiveOrder();
    const orderReady = ord && sim.canAfford(ord.req);
    synOrderText.textContent = orderReady ? `交付订单 +${ord.rewardGold}金` : `旅人订单 · ${ord.guest}`;
    orderChipBtn.classList.toggle('ready', Boolean(orderReady));

    const pumping = sim.isWaterPumping();
    synPumpText.textContent = pumping ? '水力灌溉 ×2' : '水力待建';
    synPumpChip.classList.toggle('active-water', pumping);

    questText.textContent = getActiveQuestText(sim.state, cameraRig.currentLayer);
    syncTheme(cameraRig.currentLayer, cameraRig.activePreset);
    renderDrawer();
  }

  function updateLiftIndicator(normDepth) {
    if (!liftDot) return;
    // Map elevator depth [0..1] along the 0F -> -1F -> -2F portion of the 4-button depth track (32% to 88%)
    const pct = 34 + normDepth * 54;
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
    setTimeout(() => el.remove(), 1250);
  }

  render();

  return {
    render,
    syncTheme,
    updateLiftIndicator,
    spawnFloatingPop,
  };
}
