import * as THREE from 'three';
import { LAYER_THEMES } from './config.js';
import { createMaterialLibrary } from './materials.js';
import { createSkyDome } from './models/atmosphere.js';
import { createCrossSectionDiorama } from './models/diorama.js';
import { createCentralShaft } from './models/shaft.js';
import { createCameraRig } from './camera.js';
import { createSimulation } from './simulation.js';
import { createUI } from './ui.js';

const canvas = document.getElementById('scene-canvas');
const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);

// ---------- RENDERER (ACESFilmic + PCFSoftShadowMap + SRGB) ----------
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
  envScene.background = new THREE.Color(0x9bd2e0);

  const warmPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshBasicMaterial({ color: 0xffe8b8, side: THREE.DoubleSide })
  );
  warmPanel.position.set(14, 16, 10);
  warmPanel.lookAt(0, 0, 0);
  envScene.add(warmPanel);

  const skyPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 30),
    new THREE.MeshBasicMaterial({ color: 0x7bc7e0, side: THREE.DoubleSide })
  );
  skyPanel.position.set(-14, 18, -10);
  skyPanel.lookAt(0, 0, 0);
  envScene.add(skyPanel);

  const groundPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 36),
    new THREE.MeshBasicMaterial({ color: 0x3b605c, side: THREE.DoubleSide })
  );
  groundPanel.position.set(0, -14, 0);
  groundPanel.rotation.x = -Math.PI / 2;
  envScene.add(groundPanel);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
}

scene.environment = buildSoftEnvMap();
scene.environmentIntensity = 0.22;

// ---------- COLORED SHADOW LIGHTING PIPELINE ----------
const sunLight = new THREE.DirectionalLight(LAYER_THEMES[0].sunColor, LAYER_THEMES[0].sunIntensity);
sunLight.castShadow = true;
const shadowRes = isMobile ? 1024 : 1536;
sunLight.shadow.mapSize.set(shadowRes, shadowRes);
sunLight.shadow.camera.left = -22;
sunLight.shadow.camera.right = 22;
sunLight.shadow.camera.top = 24;
sunLight.shadow.camera.bottom = -28;
sunLight.shadow.camera.near = 6;
sunLight.shadow.camera.far = 96;
sunLight.shadow.normalBias = 0.035;
sunLight.shadow.bias = -0.0004;
scene.add(sunLight);
scene.add(sunLight.target);

const hemiLight = new THREE.HemisphereLight(
  LAYER_THEMES[0].hemiSky,
  LAYER_THEMES[0].hemiGround,
  LAYER_THEMES[0].hemiIntensity
);
scene.add(hemiLight);

const rimLight = new THREE.DirectionalLight(LAYER_THEMES[0].rimColor, LAYER_THEMES[0].rimIntensity);
rimLight.position.set(-18, 12, -16);
scene.add(rimLight);

// ---------- SKY DOME, MATERIALS, 3-STORY DIORAMA & CONTINUOUS SHAFT ----------
const skyDome = createSkyDome();
scene.add(skyDome.mesh);

const mats = createMaterialLibrary();
const diorama = createCrossSectionDiorama(mats);
scene.add(diorama.root);

const shaft = createCentralShaft(mats);
scene.add(shaft.root);

// ---------- CAMERA RIG ----------
let uiRef = null;
const cameraRig = createCameraRig({
  canvas,
  scene,
  renderer,
  skyDome,
  sunLight,
  hemiLight,
  rimLight,
  onActiveLayerChange(layerId, presetKey) {
    if (uiRef) {
      uiRef.syncTheme(layerId, presetKey);
      uiRef.render();
    }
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
  diorama,
  shaft,
  onStateChange() {
    if (uiRef) uiRef.render();
  },
  onFloatingText(worldPos, text, color) {
    if (!uiRef) return;
    const pt = projectWorldToScreen(worldPos);
    if (pt.visible) {
      uiRef.spawnFloatingPop(pt.x, pt.y, text, color);
    }
  },
});

uiRef = createUI({ sim, cameraRig });

// ---------- 3D RAYCASTING ACROSS ALL 3 ALWAYS-VISIBLE FLOORS ----------
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

function getHitInteractive(clientX, clientY) {
  pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, cameraRig.camera);
  const hits = raycaster.intersectObjects(sim.getInteractiveObjects(), true);
  for (const h of hits) {
    if (h.object.userData && h.object.userData.interactive) {
      return h.object.userData.interactive;
    }
  }
  return null;
}

canvas.addEventListener('pointerup', (e) => {
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  if (cameraRig.controls.lastDragDistance > 8) return;

  const hit = getHitInteractive(e.clientX, e.clientY);
  if (!hit) {
    sim.clearSelection();
    return;
  }

  if (hit.kind === 'cave_light') {
    sim.interactCaveLight(hit.lightId, true);
  } else if (hit.kind === 'drift_crate') {
    sim.salvageDriftCrate(hit.crateId);
  } else if (hit.kind === 'riverboat') {
    sim.scoopRiverBoat();
  } else if (hit.kind === 'critter') {
    sim.boopCritter(hit.critterId);
  } else if (hit.kind === 'order_guest') {
    sim.selectOrder();
  } else if (hit.kind === 'shaft') {
    sim.selectShaft();
  } else if (hit.kind === 'slot') {
    const existing = sim.state.plots[hit.slotId];
    if (existing) {
      sim.harvestSlot(hit.slotId);
      sim.selectSlot(hit.slotId);
    } else {
      sim.selectSlot(hit.slotId);
    }
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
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
  const camDt = Math.min(rawDt, 0.12);
  elapsed += dt;

  cameraRig.update(camDt);
  sim.update(elapsed, dt, cameraRig.camera);

  uiRef.updateLiftIndicator(sim.elevatorNormDepth);
  renderer.render(scene, cameraRig.camera);
}
animate();

// Diagnostic & QA hook
window.__EARTHCORE__ = {
  focusPreset: (key, instant = false) => {
    cameraRig.focusPreset(key, instant);
    uiRef.render();
  },
  orbitBy: (dTheta, dY = 0) => {
    const off = cameraRig.camera.position.clone().sub(cameraRig.controls.target);
    const sph = new THREE.Spherical().setFromVector3(off);
    sph.theta += dTheta;
    cameraRig.controls.target.y = THREE.MathUtils.clamp(cameraRig.controls.target.y + dY, -26.8, 2.2);
    off.setFromSpherical(sph);
    cameraRig.camera.position.copy(cameraRig.controls.target).add(off);
    cameraRig.controls.update();
  },
  toggleLight: (id) => sim.interactCaveLight(id, false),
  quickToggleLights: (layerId) => sim.quickToggleLights(layerId),
  deliverOrder: () => sim.deliverOrder(),
  harvestSlot: (slotId) => sim.harvestSlot(slotId),
  buildOnSlot: (slotId, type) => sim.buildOnSlot(slotId, type),
  scoopRiverBoat: () => sim.scoopRiverBoat(),
  salvageDriftCrate: (id) => sim.salvageDriftCrate(id),
  selectOrder: () => sim.selectOrder(),
  selectShaft: () => sim.selectShaft(),
  getStats: () => ({
    activeLayer: cameraRig.currentLayer,
    activePreset: cameraRig.activePreset,
    cameraY: Number(cameraRig.camera.position.y.toFixed(2)),
    targetY: Number(cameraRig.controls.target.y.toFixed(2)),
    litCount: sim.getTotalLitCount(),
    lights: sim.state.lights,
    isWaterPumping: sim.isWaterPumping(),
    sunBuffActive: sim.sunBuffActive,
    ordersCompleted: sim.state.ordersCompleted,
    shaftLevel: sim.state.shaftLevel,
    resources: { ...sim.state.resources },
    builtCount: Object.keys(sim.state.plots).length,
    drawCalls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
  }),
};
