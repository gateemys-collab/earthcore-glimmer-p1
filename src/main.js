import * as THREE from 'three';
import { BEDROCK_DIVIDERS, DEPTH_THEMES, MAGIC_SPELLS, getLayerIdAtY } from './config.js';
import { createMaterialLibrary } from './materials.js';
import { createSkyDome } from './models/atmosphere.js';
import { createOrganicEarthWorld } from './models/organic_earth.js';
import { createCameraRig } from './camera.js';
import { createSimulation } from './simulation.js';
import { createUI } from './ui.js';

const canvas = document.getElementById('scene-canvas');
const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);

// ---------- RENDERER (Dreamy Ghibli/Shinkai ACESFilmic + PCFSoftShadowMap) ----------
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// ---------- SCENE & SOFT PMREM ENVIRONMENT ----------
const scene = new THREE.Scene();
scene.background = new THREE.Color(DEPTH_THEMES.surface.bgHex);
scene.fog = new THREE.FogExp2(DEPTH_THEMES.surface.fogHex, DEPTH_THEMES.surface.fogDensity);

function buildSoftEnvMap() {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0xbce3ec);

  const warmPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 26),
    new THREE.MeshBasicMaterial({ color: 0xffe8b8, side: THREE.DoubleSide })
  );
  warmPanel.position.set(14, 16, 10);
  warmPanel.lookAt(0, 0, 0);
  envScene.add(warmPanel);

  const skyPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(32, 32),
    new THREE.MeshBasicMaterial({ color: 0x89cde3, side: THREE.DoubleSide })
  );
  skyPanel.position.set(-14, 18, -10);
  skyPanel.lookAt(0, 0, 0);
  envScene.add(skyPanel);

  const groundPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 36),
    new THREE.MeshBasicMaterial({ color: 0x5c8057, side: THREE.DoubleSide })
  );
  groundPanel.position.set(0, -14, 0);
  groundPanel.rotation.x = -Math.PI / 2;
  envScene.add(groundPanel);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
}

scene.environment = buildSoftEnvMap();
scene.environmentIntensity = 0.24;

// ---------- COLORED SHADOW LIGHTING PIPELINE ----------
const sunLight = new THREE.DirectionalLight(DEPTH_THEMES.surface.sunColor, DEPTH_THEMES.surface.sunIntensity);
sunLight.castShadow = true;
const shadowRes = isMobile ? 1024 : 1536;
sunLight.shadow.mapSize.set(shadowRes, shadowRes);
sunLight.shadow.camera.left = -30;
sunLight.shadow.camera.right = 30;
sunLight.shadow.camera.top = 18;
sunLight.shadow.camera.bottom = -28;
sunLight.shadow.camera.near = 4;
sunLight.shadow.camera.far = 96;
sunLight.shadow.normalBias = 0.035;
sunLight.shadow.bias = -0.0004;
scene.add(sunLight);
scene.add(sunLight.target);

const hemiLight = new THREE.HemisphereLight(
  DEPTH_THEMES.surface.hemiSky,
  DEPTH_THEMES.surface.hemiGround,
  DEPTH_THEMES.surface.hemiIntensity
);
scene.add(hemiLight);

const rimLight = new THREE.DirectionalLight(0x8fd4e8, 0.48);
rimLight.position.set(-16, 12, -16);
scene.add(rimLight);

// ---------- SKY DOME, ORGANIC SCULPTABLE EARTH, CAMERA & SIMULATION ----------
const skyDome = createSkyDome();
scene.add(skyDome.mesh);

const mats = createMaterialLibrary();
const world = createOrganicEarthWorld(mats);
scene.add(world.root);

let uiRef = null;
const cameraRig = createCameraRig({
  canvas,
  scene,
  renderer,
  skyDome,
  sunLight,
  hemiLight,
  rimLight,
  onDepthZoneChange(zone) {
    if (uiRef) {
      uiRef.syncDepthTheme(zone);
      uiRef.render();
    }
  },
});

const projVec = new THREE.Vector3();
function projectWorldToScreen(worldPos) {
  projVec.copy(worldPos).project(cameraRig.camera);
  return {
    x: (projVec.x * 0.5 + 0.5) * window.innerWidth,
    y: (-projVec.y * 0.5 + 0.5) * window.innerHeight,
    visible: projVec.z < 1,
  };
}

const sim = createSimulation({
  mats,
  world,
  onStateChange() {
    if (uiRef) uiRef.render();
    // Left-drag pans freely when in 'pan' mode; otherwise left-drag sculpts/places on underground!
    cameraRig.controls.allowLeftPan = sim.activeTool === 'pan';
  },
  onFloatingText(worldPos, text, color) {
    if (!uiRef) return;
    const pt = projectWorldToScreen(worldPos);
    if (pt.visible) uiRef.spawnFloatingPop(pt.x, pt.y, text, color);
  },
});

cameraRig.controls.allowLeftPan = sim.activeTool === 'pan';
uiRef = createUI({ sim, cameraRig });

// ---------- FREEFORM SCULPTING, LANTERN & BUILDING POINTER INTERACTION ----------
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
const earthPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.25);
const planeHitPt = new THREE.Vector3();

function getEarthPoint(clientX, clientY) {
  pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, cameraRig.camera);
  return raycaster.ray.intersectPlane(earthPlane, planeHitPt) ? planeHitPt.clone() : null;
}

function getHitInteractive(clientX, clientY) {
  pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, cameraRig.camera);
  const hits = raycaster.intersectObjects(world.interactiveObjects, true);
  for (const h of hits) {
    if (h.object.userData && h.object.userData.interactive && h.object.userData.interactive.kind !== 'earth_canvas') {
      return h.object.userData.interactive;
    }
  }
  return null;
}

let isCarvingStroke = false;
let isMagicStroke = false;
let lastStrokePt = null;

function pickClosestDivider(y) {
  return y > -13.0 ? BEDROCK_DIVIDERS[0] : BEDROCK_DIVIDERS[1];
}

canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  if (sim.activeTool !== 'carve' && sim.activeTool !== 'magic') return;

  // Don't start a carve/wand stroke if user directly tapped a lantern, spirit, divider blueprint, or 0F landmark!
  const hit = getHitInteractive(e.clientX, e.clientY);
  if (
    hit &&
    (hit.kind === 'lantern' ||
      hit.kind === 'spirit_critter' ||
      hit.kind === 'divider_blueprint' ||
      hit.kind === 'sun_tree' ||
      hit.kind === 'order_shop')
  ) {
    return;
  }

  const pt = getEarthPoint(e.clientX, e.clientY);
  if (pt && pt.y < -0.5) {
    if (sim.activeTool === 'carve') {
      isCarvingStroke = true;
      lastStrokePt = pt.clone();
      sim.carveAt(pt.x, pt.y, false);
    } else if (sim.activeTool === 'magic') {
      isMagicStroke = true;
      lastStrokePt = pt.clone();
      sim.castMagicAt(pt.x, pt.y, sim.activeSpell, false);
    }
  }
});

canvas.addEventListener('pointermove', (e) => {
  const pt = getEarthPoint(e.clientX, e.clientY);

  if (isCarvingStroke && pt && pt.y < -0.5) {
    if (!lastStrokePt || lastStrokePt.distanceTo(pt) >= 0.72) {
      sim.carveAt(pt.x, pt.y, true);
      lastStrokePt = pt.clone();
    }
  } else if (isMagicStroke && pt && pt.y < -0.5) {
    if (!lastStrokePt || lastStrokePt.distanceTo(pt) >= 1.1) {
      world.spawnWandSparkles(pt.x, pt.y, sim.activeSpell, 5);
      sim.castMagicAt(pt.x, pt.y, sim.activeSpell, true);
      lastStrokePt = pt.clone();
    }
  }

  // Show soft glowing cursor brush ring when hovering underground in carve/magic/connect/lamp/build modes
  if (pt && pt.y < -0.5 && sim.activeTool !== 'pan') {
    if (sim.activeTool === 'connect') {
      const div = pickClosestDivider(pt.y);
      const cx = THREE.MathUtils.clamp(pt.x, -18, 18);
      const cy = (div.yTop + div.yBot) * 0.5;
      const fromUnlocked = sim.state.unlockedLayers.includes(div.fromLayer);
      const col = !fromUnlocked ? 0x8ca6a8 : div.hasWaterPipe ? 0x8ef2ff : 0xffe08a;
      world.setBrushPreview(true, cx, cy, 1.35, col);
      canvas.style.cursor = 'crosshair';
      return;
    }

    if (sim.activeTool === 'magic') {
      const spell = MAGIC_SPELLS[sim.activeSpell] || MAGIC_SPELLS.forest;
      const open = world.isPointOpen(pt.x, pt.y);
      world.setBrushPreview(true, pt.x, pt.y, 1.85, open ? spell.glowHex : 0x8ca6a8);
      canvas.style.cursor = 'crosshair';
      return;
    }

    const lid = getLayerIdAtY(pt.y);
    const r =
      sim.activeTool === 'carve'
        ? sim.getToolConfig().brushRadius * 0.92
        : sim.activeTool === 'lamp'
        ? 0.85
        : 1.45;
    const col =
      sim.activeTool === 'carve'
        ? lid < 0
          ? 0xe0aa64
          : sim.state.unlockedLayers.includes(lid) && world.isNearCarvedSpace(pt.x, pt.y, 3.3)
          ? 0xffe49c
          : 0x8ca6a8
        : sim.activeTool === 'lamp'
        ? pt.y < -17.0
          ? 0x8ef2ff
          : 0xffd27a
        : 0x9cf0cc;
    world.setBrushPreview(true, pt.x, pt.y, r, col);
    canvas.style.cursor = 'crosshair';
  } else {
    world.setBrushPreview(false);
    canvas.style.cursor = sim.activeTool === 'pan' ? 'grab' : 'pointer';
  }
});

window.addEventListener('pointerup', (e) => {
  if (isCarvingStroke || isMagicStroke) {
    isCarvingStroke = false;
    isMagicStroke = false;
    lastStrokePt = null;
    return;
  }
  if (e.target !== canvas) return;
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  if (cameraRig.controls.lastDragDistance > 8) return;

  const hit = getHitInteractive(e.clientX, e.clientY);
  if (hit) {
    if (hit.kind === 'spirit_critter') {
      sim.boopSpiritById(hit.agentId);
      return;
    }
    if (hit.kind === 'divider_blueprint') {
      if (sim.activeTool === 'connect') {
        if (!sim.installConnector(hit.dividerId, 0)) {
          sim.openModal({ kind: 'connect_divider', dividerId: hit.dividerId, x: 0 });
        }
      } else {
        sim.openModal({ kind: 'connect_divider', dividerId: hit.dividerId, x: 0 });
      }
      return;
    }
    if (hit.kind === 'lantern') {
      sim.toggleLanternById(hit.lanternId);
      return;
    }
    if (hit.kind === 'facility' && sim.activeTool !== 'build' && sim.activeTool !== 'connect') {
      sim.harvestFacilityById(hit.facId);
      return;
    }
    if (hit.kind === 'sun_tree') {
      sim.tapSunTree();
      return;
    }
    if (hit.kind === 'order_shop') {
      sim.openModal({ kind: 'order' });
      return;
    }
  }

  const pt = getEarthPoint(e.clientX, e.clientY);
  if (pt && pt.y < -0.5) {
    if (sim.activeTool === 'connect') {
      const div = pickClosestDivider(pt.y);
      const cx = THREE.MathUtils.clamp(pt.x, -18, 18);
      if (!sim.installConnector(div.id, cx)) {
        sim.openModal({ kind: 'connect_divider', dividerId: div.id, x: cx });
      }
    } else if (sim.activeTool === 'lamp') {
      sim.placeLanternAt(pt.x, pt.y);
    } else if (sim.activeTool === 'build') {
      sim.placeFacilityAt(pt.x, pt.y);
    }
  }
});

// Keyboard WASD / Arrow smooth camera glide so desktop players can carve + scroll simultaneously!
const keysDown = new Set();
window.addEventListener('keydown', (e) => keysDown.add(e.key.toLowerCase()));
window.addEventListener('keyup', (e) => keysDown.delete(e.key.toLowerCase()));

window.addEventListener('resize', () => {
  cameraRig.onResize();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------- MAIN ANIMATION LOOP ----------
const clock = new THREE.Clock();
let elapsed = 0;

function animate() {
  requestAnimationFrame(animate);
  const rawDt = clock.getDelta();
  const dt = Math.min(rawDt, 0.05);
  const camDt = Math.min(rawDt, 0.12);
  elapsed += dt;

  const panSpd = 12 * dt;
  if (keysDown.has('a') || keysDown.has('arrowleft')) cameraRig.controls.target.x -= panSpd;
  if (keysDown.has('d') || keysDown.has('arrowright')) cameraRig.controls.target.x += panSpd;
  if (keysDown.has('w') || keysDown.has('arrowup')) cameraRig.controls.target.y += panSpd;
  if (keysDown.has('s') || keysDown.has('arrowdown')) cameraRig.controls.target.y -= panSpd;

  cameraRig.update(camDt);
  sim.update(elapsed, dt, cameraRig.controls.target);
  uiRef.updateDepthDot(cameraRig.normDepth);

  renderer.render(scene, cameraRig.camera);
}
animate();

// Diagnostic & QA hook
window.__EARTHCORE__ = {
  focusPreset: (key, instant = false) => {
    cameraRig.focusPreset(key, instant);
    uiRef.render();
  },
  setActiveTool: (t) => sim.setActiveTool(t),
  setActiveSpell: (s) => sim.setActiveSpell(s),
  carvePath: (pts) => {
    let carved = 0;
    for (const [x, y] of pts) {
      if (sim.carveAt(x, y, true)) carved += 1;
    }
    return carved;
  },
  castMagicAt: (x, y, spellId) => sim.castMagicAt(x, y, spellId, false),
  installConnector: (dividerId, x = null) => sim.installConnector(dividerId, x),
  openModal: (m) => sim.openModal(m),
  closeModal: () => sim.closeModal(),
  toggleLanternById: (id) => sim.toggleLanternById(id),
  placeLanternAt: (x, y) => sim.placeLanternAt(x, y),
  placeFacilityAt: (x, y, type) => sim.placeFacilityAt(x, y, type),
  upgradeCarveTool: () => sim.upgradeCarveTool(),
  deliverOrder: () => sim.deliverOrder(),
  tapSunTree: () => sim.tapSunTree(),
  getStats: () => ({
    depthZone: cameraRig.depthZone,
    activeTool: sim.activeTool,
    activeSpell: sim.activeSpell,
    carvedPct: sim.state.carvedAreaPct,
    ecoVitality: sim.state.ecoVitality,
    enchantmentCount: sim.state.enchantments.length,
    spiritCount: sim.getSpiritCount(),
    unlockedLayers: [...sim.state.unlockedLayers],
    connectorCount: sim.state.connectors.length,
    waterPumping: sim.isWaterPumping(),
    litCount: sim.getLitCount(),
    discoveredWonders: [...sim.state.discoveredWonders],
    facilityCount: sim.state.facilities.length,
    toolLevel: sim.state.toolLevel,
    resources: { ...sim.state.resources },
    drawCalls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
  }),
};
