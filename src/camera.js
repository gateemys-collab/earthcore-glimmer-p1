import * as THREE from 'three';
import { CAMERA_PRESETS, LAYER_THEMES, LAYER_Y } from './config.js';
import { OrbitControls } from './vendor/OrbitControls.js';

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Continuous 360° Cross-Section Camera Rig.
 * - All 3 floors (0F, -1F, -2F) stay visible simultaneously.
 * - Users drag vertically to glide across caves, drag horizontally for 360° orbit,
 *   and pinch/scroll to zoom between close-up cave views and full 3-floor overview.
 * - Atmosphere (sky dome, fog, directional & hemisphere lights) continuously blends with target.y!
 */
export function createCameraRig({
  canvas,
  scene,
  renderer,
  skyDome,
  sunLight,
  hemiLight,
  rimLight,
  onActiveLayerChange,
}) {
  const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
  const camera = new THREE.PerspectiveCamera(32, aspect, 0.5, 360);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.085;
  controls.minPolarAngle = Math.PI / 4.2;
  controls.maxPolarAngle = Math.PI / 2.02;
  controls.minDistance = 20;
  controls.maxDistance = 94;
  controls.panBounds = {
    minX: -9,
    maxX: 9,
    minY: -26.8,
    maxY: 2.2,
    minZ: -8,
    maxZ: 8,
  };

  function adjustDistForAspect(baseDist, asp) {
    if (asp < 1.55) {
      return Math.min(92, baseDist * (1.58 / Math.max(asp, 0.8)));
    }
    return baseDist;
  }

  let glide = null;
  let activeLayer = 0;
  let activePreset = 'overview';

  controls.onUserInteract = () => {
    glide = null;
  };

  // Scratch colors for zero-GC continuous atmospheric blending
  const cA = new THREE.Color();
  const cB = new THREE.Color();
  const tmpOffset = new THREE.Vector3();
  const tmpSpherical = new THREE.Spherical();

  function setCameraImmediate(preset) {
    const dist = adjustDistForAspect(preset.distance, window.innerWidth / Math.max(window.innerHeight, 1));
    controls.target.set(0, preset.y, 0);
    tmpSpherical.set(dist, preset.phi, preset.theta ?? 0.12);
    tmpOffset.setFromSpherical(tmpSpherical);
    camera.position.copy(controls.target).add(tmpOffset);
    controls.resetDeltas();
    controls.update();
  }

  setCameraImmediate(CAMERA_PRESETS.start);

  function blendColor(target, hexA, hexB, t) {
    cA.setHex(hexA);
    cB.setHex(hexB);
    target.copy(cA).lerp(cB, t);
  }

  function applyContinuousAtmosphere(y) {
    const t0 = LAYER_THEMES[0];
    const t1 = LAYER_THEMES['-1'];
    const t2 = LAYER_THEMES['-2'];

    // Normalize y across [0, -13.5, -27.0]
    let from = t0;
    let to = t1;
    let k = 0;
    if (y >= LAYER_Y['-1']) {
      from = t0;
      to = t1;
      k = THREE.MathUtils.clamp((LAYER_Y[0] - y) / Math.abs(LAYER_Y['-1']), 0, 1);
    } else {
      from = t1;
      to = t2;
      k = THREE.MathUtils.clamp((LAYER_Y['-1'] - y) / Math.abs(LAYER_Y['-2'] - LAYER_Y['-1']), 0, 1);
    }

    // Keep overview zoomed-out atmosphere pleasantly balanced (soft morning-to-dusk sky glow)
    const dist = camera.position.distanceTo(controls.target);
    const overviewMix = THREE.MathUtils.clamp((dist - 50) / 18, 0, 0.55);

    blendColor(scene.background, from.bgHex, to.bgHex, k);
    if (overviewMix > 0) {
      cA.setHex(0x8bc2d6);
      scene.background.lerp(cA, overviewMix * 0.55);
    }

    blendColor(scene.fog.color, from.fogHex, to.fogHex, k);
    if (overviewMix > 0) {
      cA.setHex(0x9acbd8);
      scene.fog.color.lerp(cA, overviewMix * 0.5);
    }
    scene.fog.density = THREE.MathUtils.lerp(from.fogDensity, to.fogDensity, k) * (1 - overviewMix * 0.45);

    blendColor(skyDome.material.uniforms.uTopColor.value, from.skyTopHex, to.skyTopHex, k);
    blendColor(skyDome.material.uniforms.uMidColor.value, from.skyMidHex, to.skyMidHex, k);
    blendColor(skyDome.material.uniforms.uBottomColor.value, from.skyHorizonHex, to.skyHorizonHex, k);
    if (overviewMix > 0) {
      cA.setHex(0x5da9d4);
      skyDome.material.uniforms.uTopColor.value.lerp(cA, overviewMix * 0.6);
      cB.setHex(0x285663);
      skyDome.material.uniforms.uBottomColor.value.lerp(cB, overviewMix * 0.35);
    }
    skyDome.mesh.position.y = y;

    blendColor(sunLight.color, from.sunColor, to.sunColor, k);
    sunLight.intensity = THREE.MathUtils.lerp(from.sunIntensity, to.sunIntensity, k);
    sunLight.position.set(18, y + 26, 15);
    sunLight.target.position.set(0, y, 0);
    sunLight.target.updateMatrixWorld();

    blendColor(hemiLight.color, from.hemiSky, to.hemiSky, k);
    blendColor(hemiLight.groundColor, from.hemiGround, to.hemiGround, k);
    hemiLight.intensity = THREE.MathUtils.lerp(from.hemiIntensity, to.hemiIntensity, k);

    blendColor(rimLight.color, from.rimColor, to.rimColor, k);
    rimLight.intensity = THREE.MathUtils.lerp(from.rimIntensity, to.rimIntensity, k);
    rimLight.position.set(-18, y + 12, -16);

    renderer.toneMappingExposure = THREE.MathUtils.lerp(from.exposure, to.exposure, k);

    // Derive nearest layer for HUD theming & contextual hints
    const nextLayer = y > -6.6 ? 0 : y > -20.2 ? -1 : -2;
    const nextPreset = dist > 56 ? 'overview' : String(nextLayer);
    if (nextLayer !== activeLayer || nextPreset !== activePreset) {
      activeLayer = nextLayer;
      activePreset = nextPreset;
      if (onActiveLayerChange) onActiveLayerChange(activeLayer, activePreset);
    }
  }

  applyContinuousAtmosphere(controls.target.y);

  function focusPreset(key, instant = false) {
    const preset = CAMERA_PRESETS[key];
    if (!preset) return;

    const asp = window.innerWidth / Math.max(window.innerHeight, 1);
    const toRadius = adjustDistForAspect(preset.distance, asp);

    if (instant) {
      setCameraImmediate(preset);
      glide = null;
      applyContinuousAtmosphere(controls.target.y);
      return;
    }

    tmpOffset.copy(camera.position).sub(controls.target);
    tmpSpherical.setFromVector3(tmpOffset);
    controls.resetDeltas();

    glide = {
      elapsed: 0,
      duration: 0.85,
      fromTarget: controls.target.clone(),
      toTarget: new THREE.Vector3(0, preset.y, 0),
      fromRadius: tmpSpherical.radius,
      toRadius,
      fromPhi: tmpSpherical.phi,
      toPhi: preset.phi,
      fromTheta: tmpSpherical.theta,
      toTheta: Math.abs(tmpSpherical.theta) > Math.PI * 0.7 ? tmpSpherical.theta : preset.theta ?? tmpSpherical.theta,
    };
  }

  function update(dt) {
    if (glide) {
      glide.elapsed += dt;
      const rawT = Math.min(1, glide.elapsed / glide.duration);
      const k = easeInOutCubic(rawT);

      controls.target.lerpVectors(glide.fromTarget, glide.toTarget, k);
      const r = THREE.MathUtils.lerp(glide.fromRadius, glide.toRadius, k);
      const phi = THREE.MathUtils.lerp(glide.fromPhi, glide.toPhi, k);
      const theta = THREE.MathUtils.lerp(glide.fromTheta, glide.toTheta, k);

      tmpSpherical.set(r, phi, theta);
      tmpOffset.setFromSpherical(tmpSpherical);
      camera.position.copy(controls.target).add(tmpOffset);
      camera.lookAt(controls.target);

      if (rawT >= 1) {
        glide = null;
      }
    } else {
      controls.update();
    }

    applyContinuousAtmosphere(controls.target.y);
  }

  function onResize() {
    const w = window.innerWidth;
    const h = Math.max(window.innerHeight, 1);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  return {
    camera,
    controls,
    focusPreset,
    switchLayer: focusPreset,
    update,
    onResize,
    get currentLayer() {
      return activeLayer;
    },
    get activePreset() {
      return activePreset;
    },
    get isTransitioning() {
      return Boolean(glide);
    },
    get cameraNormDepth() {
      return THREE.MathUtils.clamp((LAYER_Y[0] - controls.target.y) / Math.abs(LAYER_Y['-2']), 0, 1);
    },
  };
}
