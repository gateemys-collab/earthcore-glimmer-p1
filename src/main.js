import * as THREE from 'three';
import { LAYER_THEMES } from './config.js';
import { createMaterialLibrary } from './materials.js';
import { createLayerRegistry } from './layers/registry.js';
import { layer0SurfacePlugin } from './layers/layer0_surface.js';
import { layer1RootsPlugin } from './layers/layer1_roots.js';
import { layer2RiverPlugin } from './layers/layer2_river.js';
import { createCentralShaft } from './models/shaft.js';
import { createSkyDome } from './models/atmosphere.js';
import { createCameraRig } from './camera.js';
import { createSimulation } from './simulation.js';
import { createUI } from './ui.js';

const canvas = document.getElementById('scene-canvas');
const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);

// ---------- RENDERER (ACESFilmic 1.1 + PCFSoftShadowMap + SRGB) ----------
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = LAYER_THEMES[0].exposure;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// ---------- SCENE & SOFT PROCEDURAL PMREM ENVIRONMENT ----------
const scene = new THREE.Scene();
scene.background = new THREE.Color(LAYER_THEMES[0].bgHex);
scene.fog = new THREE.FogExp2(LAYER_THEMES[0].fogHex, LAYER_THEMES[0].fogDensity);

function buildSoftEnvMap() {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0xbce3ec);

  const warmPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshBasicMaterial({ color: 0xffe8b8, side: THREE.DoubleSide })
  );
  warmPanel.position.set(14, 16, 10);
  warmPanel.lookAt(0, 0, 0);
  envScene.add(warmPanel);

  const skyPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 30),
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
const sunLight = new THREE.DirectionalLight(LAYER_THEMES[0].sunColor, LAYER_THEMES[0].sunIntensity);
sunLight.castShadow = true;
const shadowRes = isMobile ? 1024 : 2048;
sunLight.shadow.mapSize.set(shadowRes, shadowRes);
sunLight.shadow.camera.left = -26;
sunLight.shadow.camera.right = 26;
sunLight.shadow.camera.top = 18;
sunLight.shadow.camera.bottom = -18;
sunLight.shadow.camera.near = 6;
sunLight.shadow.camera.far = 88;
sunLight.shadow.normalBias = 0.032;
sunLight.shadow.bias = -0.00035;
scene.add(sunLight);
scene.add(sunLight.target);

const hemiLight = new THREE.HemisphereLight(
  LAYER_THEMES[0].hemiSky,
  LAYER_THEMES[0].hemiGround,
  LAYER_THEMES[0].hemiIntensity
);
scene.add(hemiLight);

const rimLight = new THREE.DirectionalLight(LAYER_THEMES[0].rimColor, LAYER_THEMES[0].rimIntensity);
rimLight.position.set(-18, 14, -16);
scene.add(rimLight);

// ---------- SKY DOME, MATERIALS, LAYER PLUGIN REGISTRY & CENTRAL SHAFT ----------
const skyDome = createSkyDome();
scene.add(skyDome.mesh);

const mats = createMaterialLibrary();

const layerRegistry = createLayerRegistry({ scene, mats });
layerRegistry.register(layer0SurfacePlugin);
layerRegistry.register(layer1RootsPlugin);
layerRegistry.register(layer2RiverPlugin);
layerRegistry.setOnlyVisible(0);

const shaft = createCentralShaft(mats, layerRegistry);
shaft.setVisibleLandings((id) => id === 0);
shaft.setTunnelLightsEnabled(false);
scene.add(shaft.root);

// ---------- CAMERA RIG & LAYER VISIBILITY CULLING ----------
let uiRef = null;
let simRef = null;
const cameraRig = createCameraRig({
  canvas,
  scene,
  renderer,
  skyDome,
  sunLight,
  hemiLight,
  rimLight,
  layerRegistry,
  onBeforeTransition(targetLayerId, fromLayerId) {
    if (simRef) simRef.clearSelection();
    layerRegistry.setVisibleBetween(fromLayerId, targetLayerId);
    shaft.setVisibleLandings((id) => id <= Math.max(fromLayerId, targetLayerId) && id >= Math.min(fromLayerId, targetLayerId));
    shaft.tunnelGroup.visible = true;
    shaft.setTunnelLightsEnabled(true);
    renderer.shadowMap.autoUpdate = false;
  },
  onAfterTransition(activeLayerId) {
    layerRegistry.setOnlyVisible(activeLayerId);
    shaft.setVisibleLandings((id) => id === activeLayerId);
    shaft.setTunnelLightsEnabled(activeLayerId < 0);
    renderer.shadowMap.autoUpdate = true;
    renderer.shadowMap.needsUpdate = true;
    if (uiRef) uiRef.render();
  },
});

// ---------- SIMULATION & UI ----------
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
  layerRegistry,
  shaft,
  onStateChange() {
    if (uiRef) uiRef.render();
  },
  onFloatingText(worldPos, text, color, layerId) {
    if (!uiRef || cameraRig.currentLayer !== layerId) return;
    const pt = projectWorldToScreen(worldPos);
    if (pt.visible) {
      uiRef.spawnFloatingPop(pt.x, pt.y, text, color);
    }
  },
});
simRef = sim;

uiRef = createUI({ sim, cameraRig, layerRegistry });

// ---------- RAYCASTING (PLOTS, BUILDINGS, CENTRAL SHAFT, CRITTERS & RIVERBOAT) ----------
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

function getHitInteractive(clientX, clientY) {
  pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, cameraRig.camera);
  const targets = sim.getInteractiveObjects(cameraRig.currentLayer);
  const hits = raycaster.intersectObjects(targets, true);
  for (const h of hits) {
    if (h.object.userData && h.object.userData.interactive) {
      return h.object.userData.interactive;
    }
  }
  return null;
}

canvas.addEventListener('pointerup', (e) => {
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  if (cameraRig.controls.lastDragDistance > 8 || cameraRig.isTransitioning) return;

  const hit = getHitInteractive(e.clientX, e.clientY);
  if (!hit) {
    sim.clearSelection();
    return;
  }

  if (hit.kind === 'slot') {
    const existing = sim.state.plots[hit.slotId];
    if (existing) {
      sim.harvestSlot(hit.slotId);
      sim.selectSlot(hit.slotId);
    } else {
      sim.selectSlot(hit.slotId);
    }
  } else if (hit.kind === 'shaft') {
    sim.selectShaft();
  } else if (hit.kind === 'critter') {
    sim.boopCritter(hit.critterId);
  } else if (hit.kind === 'riverboat') {
    sim.scoopRiverBoat();
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || cameraRig.isTransitioning) return;
  const hit = getHitInteractive(e.clientX, e.clientY);
  canvas.style.cursor = hit ? 'pointer' : 'grab';
  sim.setHoveredSlot(hit && hit.kind === 'slot' ? hit.slotId : null);
});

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
  const camDt = Math.min(rawDt, 0.14);
  elapsed += dt;

  cameraRig.update(camDt);
  sim.update(elapsed, dt);
  layerRegistry.updateVisible(elapsed, dt);

  uiRef.updateLiftIndicator(sim.elevatorNormDepth);
  renderer.render(scene, cameraRig.camera);
}
animate();

// Diagnostic & QA hook
window.__EARTHCORE__ = {
  switchLayer: (layerId, instant = false) => {
    if (layerId === -1) sim.markVisitedCavern();
    if (layerId === -2) sim.markVisitedRiver();
    cameraRig.switchLayer(layerId, instant);
    uiRef.syncTheme(layerId);
    uiRef.render();
  },
  selectSlot: (slotId) => sim.selectSlot(slotId),
  selectShaft: () => sim.selectShaft(),
  selectUnlockLayer: (layerId) => sim.selectUnlockLayer(layerId),
  unlockLayer: (layerId) => {
    const ok = sim.unlockLayer(layerId);
    if (ok) {
      uiRef.rebuildDepthRuler();
      uiRef.render();
    }
    return ok;
  },
  upgradeShaft: () => sim.upgradeShaft(cameraRig.currentLayer),
  buildOnSlot: (slotId, type) => sim.buildOnSlot(slotId, type),
  harvestSlot: (slotId) => sim.harvestSlot(slotId),
  boopCritter: (critterId) => sim.boopCritter(critterId),
  scoopRiverBoat: () => sim.scoopRiverBoat(),
  getStats: () => ({
    layer: cameraRig.currentLayer,
    isTransitioning: cameraRig.isTransitioning,
    cameraY: Number(cameraRig.camera.position.y.toFixed(2)),
    targetY: Number(cameraRig.controls.target.y.toFixed(2)),
    shaftLevel: sim.state.shaftLevel,
    riderCount: sim.riderCount,
    surfaceVisible: layerRegistry.getLayer(0).rootGroup.visible,
    cavernVisible: layerRegistry.getLayer(-1).rootGroup.visible,
    riverVisible: layerRegistry.getLayer(-2).rootGroup.visible,
    unlockedLayers: layerRegistry.getUnlockedLayers().map((l) => l.id),
    resources: { ...sim.state.resources },
    builtCount: Object.keys(sim.state.plots).length,
    drawCalls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
  }),
};
