import * as THREE from 'three';
import { DEPTH_THEMES, buildInitialCells } from './config.js';
import { createMaterialLibrary } from './materials.js';
import { createSkyDome } from './models/atmosphere.js';
import { createDiggableWorld } from './models/world_grid.js';
import { createCameraRig } from './camera.js';
import { createSimulation } from './simulation.js';
import { createUI } from './ui.js';

const canvas = document.getElementById('scene-canvas');
const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);

// ---------- RENDERER (Cozy Ghibli/Shinkai ACESFilmic + PCFSoftShadowMap + SRGB) ----------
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
sunLight.shadow.camera.left = -28;
sunLight.shadow.camera.right = 28;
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

// ---------- SKY DOME, FULL-SCREEN DIGGABLE WORLD, CAMERA & SIMULATION ----------
const skyDome = createSkyDome();
scene.add(skyDome.mesh);

const mats = createMaterialLibrary();
const world = createDiggableWorld(mats, buildInitialCells());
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
  },
  onFloatingText(worldPos, text, color) {
    if (!uiRef) return;
    const pt = projectWorldToScreen(worldPos);
    if (pt.visible) uiRef.spawnFloatingPop(pt.x, pt.y, text, color);
  },
});

uiRef = createUI({ sim, cameraRig });

// ---------- RAYCASTING (SOLID ROCK DIGGING, CAVE LAMPS, CARVED ROOMS & 0F LANDMARKS) ----------
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

function getHitInteractive(clientX, clientY) {
  pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, cameraRig.camera);
  const hits = raycaster.intersectObjects(world.interactiveObjects, true);
  for (const h of hits) {
    // Skip hidden meshes (e.g., hidden solid rock block after it has been dug!)
    let visible = true;
    let cur = h.object;
    while (cur) {
      if (!cur.visible) {
        visible = false;
        break;
      }
      cur = cur.parent;
    }
    if (!visible) continue;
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

  if (hit.kind === 'cell_solid') {
    sim.clearSelection();
    sim.digCell(hit.key, true);
  } else if (hit.kind === 'room_lamp') {
    sim.toggleRoomLight(hit.key);
  } else if (hit.kind === 'cell_dug') {
    const cell = sim.state.cells[hit.key];
    if (cell && cell.facility) sim.harvestCellFacility(hit.key);
    sim.selectTarget({ kind: 'cell_dug', key: hit.key });
  } else if (hit.kind === 'sun_tree') {
    sim.tapSunTree();
  } else if (hit.kind === 'forge') {
    sim.selectTarget({ kind: 'forge' });
  } else if (hit.kind === 'order_shop') {
    sim.selectTarget({ kind: 'order' });
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  const hit = getHitInteractive(e.clientX, e.clientY);
  canvas.style.cursor = hit ? 'pointer' : 'grab';
  sim.setHoveredKey(hit && hit.kind === 'cell_solid' ? hit.key : null);
});

window.addEventListener('resize', () => {
  cameraRig.onResize();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------- MAIN LOOP ----------
const clock = new THREE.Clock();
let elapsed = 0;

function animate() {
  requestAnimationFrame(animate);
  const rawDt = clock.getDelta();
  const dt = Math.min(rawDt, 0.05);
  const camDt = Math.min(rawDt, 0.12);
  elapsed += dt;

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
  digCell: (key) => sim.digCell(key, true),
  toggleRoomLight: (key) => sim.toggleRoomLight(key),
  buildFacilityInCell: (key, fac) => sim.buildFacilityInCell(key, fac),
  tapSunTree: () => sim.tapSunTree(),
  upgradePickaxe: () => sim.upgradePickaxe(),
  hireWorker: () => sim.hireWorker(),
  deliverOrder: () => sim.deliverOrder(),
  selectTarget: (t) => sim.selectTarget(t),
  getStats: () => ({
    depthZone: cameraRig.depthZone,
    targetX: Number(cameraRig.controls.target.x.toFixed(2)),
    targetY: Number(cameraRig.controls.target.y.toFixed(2)),
    dugCount: sim.getDugCount(),
    litCount: sim.getLitCount(),
    pickaxeLevel: sim.state.pickaxeLevel,
    workers: sim.getTotalWorkerCapacity(),
    isWaterPumping: sim.isWaterPumping(),
    ordersCompleted: sim.state.ordersCompleted,
    resources: { ...sim.state.resources },
    drawCalls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
  }),
};
