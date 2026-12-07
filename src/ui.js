import { BUILD_OPTIONS_BY_LAYER, BUILDINGS, getActiveQuestText, RESOURCE_META } from './config.js';

// Crisp custom linear SVG icons (explicit width/height for Safari & Chrome reliability)
export const ICONS = {
  gold: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 7.5v9"/></svg>`,
  wood: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="7" cy="12" rx="3" ry="5"/><path d="M7 7h10c1.66 0 3 2.24 3 5s-1.34 5-3 5H7"/><path d="M11 10.5h5M12 14h4"/></svg>`,
  mushroom: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 13.5C4.5 8.5 7.9 5 12 5s7.5 3.5 7.5 8.5H4.5z"/><path d="M9.5 13.5v4.5a2.5 2.5 0 0 0 5 0v-4.5"/><circle cx="9.5" cy="9.5" r="0.8" fill="currentColor"/><circle cx="14.5" cy="10" r="0.8" fill="currentColor"/></svg>`,
  sap: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.8c3.6 4.7 6 7.8 6 10.7a6 6 0 1 1-12 0c0-2.9 2.4-6 6-10.7z"/><path d="M9.5 15.2a2.8 2.8 0 0 0 2.8 2.3"/></svg>`,
  surface: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6"/></svg>`,
  cavern: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 19.5V12a8.5 8.5 0 0 1 17 0v7.5"/><path d="M7.5 19.5V14a4.5 4.5 0 0 1 9 0v5.5"/><path d="M12 3.5v4M9.5 4.5l1 3.5M14.5 4.5l-1 3.5"/></svg>`,
  shaft: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7l7-3.5L19 7"/><path d="M7 7v13M17 7v13"/><rect x="9" y="11" width="6" height="5" rx="1"/><path d="M12 4v7"/></svg>`,
  lumber_camp: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l16-3.5M6 10.6V19M18 8v11M3 19h18"/><path d="M10 19v-4.5h4V19"/></svg>`,
  curio_shop: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10l2-5h12l2 5"/><path d="M4 10a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0"/><path d="M5.5 12v7.5h13V12M9.5 19.5v-4.5h5v4.5"/></svg>`,
  camp_cabin: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 11.5L12 4.5l8.5 7"/><path d="M6 10v9.5h12V10"/><path d="M10 19.5V14h4v5.5"/><path d="M16.5 6.5V4h2v4.2"/></svg>`,
  mushroom_bed: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16h16v4H4z"/><path d="M6.5 12.5c0-3 2-5 4.5-5s4.5 2 4.5 5H6.5z"/><path d="M11 12.5V16M15.5 13c0-1.8 1.2-3 2.5-3s2.5 1.2 2.5 3h-5M18 13v3"/></svg>`,
  root_collector: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4c0 6 1.5 9.5 4.5 12M6 9.5l9 1.8"/><rect x="13" y="13.5" width="5.5" height="6.5" rx="1.5"/><path d="M15.7 11.4v1.4"/></svg>`,
  moss_hollow: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 19.5C4.2 11 7.6 6.5 12 6.5s7.8 4.5 8.5 13H3.5z"/><path d="M8.5 19.5V15a2.2 2.2 0 0 1 4.4 0v4.5"/><circle cx="15.7" cy="14.6" r="1.7"/></svg>`,
  harvest: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v3M12 17v3M4 12h3M17 12h3M6.3 6.3l2.1 2.1M15.6 15.6l2.1 2.1M17.7 6.3l-2.1 2.1M8.4 15.6l-2.1 2.1"/></svg>`,
  upgrade: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6.5 10.5L12 5l5.5 5.5"/></svg>`,
  close: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
  reset: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12a7.5 7.5 0 1 1 2.2 5.3"/><path d="M4.5 17.5v-5.5H10"/></svg>`,
};

export function createUI({ sim, cameraRig, layerRegistry }) {
  const hudRoot = document.getElementById('hud');
  const resEls = {
    gold: document.getElementById('res-gold'),
    wood: document.getElementById('res-wood'),
    mushroom: document.getElementById('res-mushroom'),
    sap: document.getElementById('res-sap'),
  };
  const prevRes = { gold: null, wood: null, mushroom: null, sap: null };

  const questBar = document.getElementById('quest-bar');
  const questText = document.getElementById('quest-text');
  const drawer = document.getElementById('action-drawer');
  const drawerTitle = document.getElementById('drawer-title');
  const drawerSub = document.getElementById('drawer-sub');
  const drawerBody = document.getElementById('drawer-body');
  const drawerClose = document.getElementById('drawer-close');
  const floatLayer = document.getElementById('float-layer');
  const liftDot = document.getElementById('lift-indicator');
  const resetBtn = document.getElementById('reset-btn');
  const depthButtonsContainer = document.querySelector('.depth-buttons');

  // Inject static linear SVG icons
  document.querySelectorAll('[data-svg]').forEach((el) => {
    const key = el.getAttribute('data-svg');
    if (ICONS[key]) el.innerHTML = ICONS[key];
  });

  // Dynamically build the vertical depth ruler buttons from LayerRegistry
  const depthBtns = new Map();
  function rebuildDepthRuler() {
    depthButtonsContainer.innerHTML = '';
    depthBtns.clear();
    const layers = layerRegistry.getUnlockedLayers();
    for (const layer of layers) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'depth-btn';
      btn.id = `depth-${Math.abs(layer.id)}`;
      btn.innerHTML = `
        <span class="depth-svg">${ICONS[layer.icon] || ICONS.cavern}</span>
        <span class="depth-meta">
          <strong>${layer.label}</strong>
          <small>${layer.subtitle}</small>
        </span>
      `;
      btn.addEventListener('click', () => {
        sim.clearSelection();
        if (layer.id < 0) sim.markVisitedCavern();
        cameraRig.switchLayer(layer.id);
        syncTheme(layer.id);
      });
      depthButtonsContainer.appendChild(btn);
      depthBtns.set(layer.id, btn);
    }
  }
  rebuildDepthRuler();

  drawerClose.addEventListener('click', () => {
    sim.clearSelection();
  });

  let resetArmed = false;
  let resetTimeout = null;
  resetBtn.addEventListener('click', () => {
    if (!resetArmed) {
      resetArmed = true;
      resetBtn.classList.add('armed');
      resetBtn.setAttribute('title', '再次点击确认重置存档');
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
    const unlocked = layerRegistry.getUnlockedLayers();
    const idx = unlocked.findIndex((l) => l.id === cameraRig.currentLayer);
    if ((e.key === 'ArrowUp' || e.key === '1') && idx > 0) {
      const target = e.key === '1' ? unlocked[0] : unlocked[idx - 1];
      sim.clearSelection();
      cameraRig.switchLayer(target.id);
      syncTheme(target.id);
    } else if ((e.key === 'ArrowDown' || e.key === '2') && idx < unlocked.length - 1) {
      const target = e.key === '2' ? unlocked[Math.min(1, unlocked.length - 1)] : unlocked[idx + 1];
      sim.clearSelection();
      if (target.id < 0) sim.markVisitedCavern();
      cameraRig.switchLayer(target.id);
      syncTheme(target.id);
    }
  });

  function syncTheme(layerId) {
    hudRoot.dataset.layer = layerId === 0 ? '0' : '-1';
    for (const [id, btn] of depthBtns.entries()) {
      btn.classList.toggle('active', id === layerId);
    }
  }

  function renderCostChips(cost) {
    return Object.entries(cost)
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

    // Central Vertical Shaft Upgrade Card!
    if (sel.kind === 'shaft') {
      const cfg = sim.getShaftConfig();
      const canUp = cfg.nextCost ? sim.canAfford(cfg.nextCost) : false;

      drawerTitle.textContent = `中央竖井 · Lv.${cfg.level} ${cfg.name}`;
      drawerSub.textContent = `电梯速度 ×${cfg.speedMult.toFixed(2)} · 结算收益 ×${cfg.valueMult.toFixed(1)} · 载客 ${cfg.maxPassengers} 名`;

      const actionHtml = cfg.nextCost
        ? `<button class="act-btn ${canUp ? 'primary' : 'disabled'}" id="act-shaft-upgrade">
            <span class="svg-sm">${ICONS.upgrade}</span>
            <span>升级至 Lv.${cfg.level + 1}</span>
            <span class="inline-costs">${renderCostChips(cfg.nextCost)}</span>
          </button>`
        : `<span class="act-btn disabled">已达当前最高阶</span>`;

      drawerBody.innerHTML = `<div class="inspect-row">
        <div class="inspect-info">
          <span class="build-icon lg">${ICONS.shaft}</span>
          <p class="build-desc">${cfg.nextPreview}</p>
        </div>
        <div class="inspect-actions">
          ${actionHtml}
        </div>
      </div>`;

      const btn = document.getElementById('act-shaft-upgrade');
      if (btn) {
        btn.addEventListener('click', () => {
          sim.upgradeShaft(cameraRig.currentLayer);
        });
      }
      return;
    }

    // Slot build / inspect card
    const slotId = sel.slotId;
    const rec = sim.plotRecords.get(slotId);
    if (!rec) {
      drawer.classList.remove('open');
      questBar.classList.remove('hidden');
      return;
    }

    const built = sim.state.plots[slotId];
    if (!built) {
      const layer = rec.def.layer;
      drawerTitle.textContent = layer === 0 ? '林间空地 · 建造设施' : '洞窟基座 · 建造设施';
      drawerSub.textContent = layer === 0 ? '选择要兴建的 0F 地表建筑' : '选择要兴建的 -1F 洞窟设施';

      const options = BUILD_OPTIONS_BY_LAYER[layer] || [];
      drawerBody.innerHTML = `<div class="build-grid">${options
        .map((typeId) => {
          const def = BUILDINGS[typeId];
          const affordable = sim.canAfford(def.cost);
          return `<button class="build-card ${affordable ? '' : 'disabled'}" data-build="${typeId}" ${
            affordable ? '' : 'aria-disabled="true"'
          }>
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
          if (sim.buildOnSlot(slotId, typeId)) {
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
      drawerSub.textContent = def.bonusDesc || `${def.tag} · 自动持续运作中`;

      const harvestBtnHtml = def.produces
        ? `<button class="act-btn primary" id="act-harvest">
            <span class="svg-sm">${ICONS.harvest}</span>
            <span>手动收割 +${(def.clickYield || 1) * level}</span>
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
      if (hBtn) hBtn.addEventListener('click', () => sim.harvestSlot(slotId));
      const uBtn = document.getElementById('act-upgrade');
      if (uBtn) uBtn.addEventListener('click', () => sim.upgradeSlot(slotId));
    }
  }

  function render() {
    for (const key of Object.keys(resEls)) {
      const val = Math.floor(sim.state.resources[key] || 0);
      const el = resEls[key];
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

    questText.textContent = getActiveQuestText(sim.state, cameraRig.currentLayer);
    syncTheme(cameraRig.currentLayer);
    renderDrawer();
  }

  function updateLiftIndicator(normDepth) {
    if (!liftDot) return;
    const pct = 16 + normDepth * 68;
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
    rebuildDepthRuler,
    syncTheme,
    updateLiftIndicator,
    spawnFloatingPop,
  };
}
