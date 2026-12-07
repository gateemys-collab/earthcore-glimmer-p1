import * as THREE from 'three';
import { LAYER_THEMES, LAYER_Y } from './config.js';
import { OrbitControls } from './vendor/OrbitControls.js';

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Anti-motion-sickness landscape diorama camera rig + silky 0.7s Cubic.Out
 * layer transition synced with sky, fog, sun, and hemisphere lighting.
 */
export function createCameraRig({
  canvas,
  scene,
  renderer,
  skyDome,
  sunLight,
  hemiLight,
  rimLight,
  onBeforeTransition,
  onAfterTransition,
}) {
  const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
  // Narrow FOV (29 deg) for miniature storybook scroll feel without wide-angle distortion
  const camera = new THREE.PerspectiveCamera(29, aspect, 0.5, 260);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.minPolarAngle = Math.PI / 4.2;
  controls.maxPolarAngle = Math.PI / 3.2;
  controls.minDistance = 26;
  controls.maxDistance = 56;
  controls.panBounds = { minX: -10, maxX: 10, minZ: -6, maxZ: 6 };

  // Framing distance adapted cleanly so 16:9 landscape sees the entire camp + flanking woods
  function getIdealDistance(asp) {
    const baseDist = 42.5;
    if (asp < 1.55) {
      return Math.min(54, baseDist * (1.6 / Math.max(asp, 0.75)));
    }
    return baseDist;
  }

  const initDist = getIdealDistance(aspect);
  const initPolar = Math.PI / 3.65;
  const targetY0 = LAYER_Y[0] + 1.1;
  controls.target.set(0, targetY0, 0.2);
  camera.position.set(
    0,
    targetY0 + Math.cos(initPolar) * initDist,
    0.2 + Math.sin(initPolar) * initDist
  );
  controls.update();

  let currentLayer = 0;
  let transition = null;

  // Scratch colors to avoid per-frame allocations
  const tmpColor = new THREE.Color();
  const cFromBg = new THREE.Color();
  const cToBg = new THREE.Color();
  const cFromSkyTop = new THREE.Color();
  const cToSkyTop = new THREE.Color();
  const cFromSkyMid = new THREE.Color();
  const cToSkyMid = new THREE.Color();
  const cFromSkyBot = new THREE.Color();
  const cToSkyBot = new THREE.Color();
  const cFromFog = new THREE.Color();
  const cToFog = new THREE.Color();
  const cFromSun = new THREE.Color();
  const cToSun = new THREE.Color();
  const cFromHemiSky = new THREE.Color();
  const cToHemiSky = new THREE.Color();
  const cFromHemiGnd = new THREE.Color();
  const cToHemiGnd = new THREE.Color();
  const cFromRim = new THREE.Color();
  const cToRim = new THREE.Color();

  function applyThemeImmediate(layer) {
    const th = LAYER_THEMES[layer];
    const baseY = LAYER_Y[layer];

    scene.background.setHex(th.bgHex);
    scene.fog.color.setHex(th.fogHex);
    scene.fog.near = th.fogNear;
    scene.fog.far = th.fogFar;

    skyDome.material.uniforms.uTopColor.value.setHex(th.skyTopHex);
    skyDome.material.uniforms.uMidColor.value.setHex(th.skyMidHex);
    skyDome.material.uniforms.uBottomColor.value.setHex(th.skyHorizonHex);
    skyDome.mesh.position.y = baseY;

    sunLight.color.setHex(th.sunColor);
    sunLight.intensity = th.sunIntensity;
    sunLight.position.set(th.sunOffset[0], baseY + th.sunOffset[1], th.sunOffset[2]);
    sunLight.target.position.set(0, baseY, 0);
    sunLight.target.updateMatrixWorld();

    hemiLight.color.setHex(th.hemiSky);
    hemiLight.groundColor.setHex(th.hemiGround);
    hemiLight.intensity = th.hemiIntensity;

    rimLight.color.setHex(th.rimColor);
    rimLight.intensity = th.rimIntensity;
    rimLight.position.set(-18, baseY + 14, -16);

    renderer.toneMappingExposure = th.exposure;
  }

  applyThemeImmediate(0);

  function switchLayer(targetLayer, instant = false) {
    if (targetLayer !== 0 && targetLayer !== -1) return;
    if (targetLayer === currentLayer && !transition) return;

    const fromLayer = currentLayer;
    const toTheme = LAYER_THEMES[targetLayer];
    const toTargetY = LAYER_Y[targetLayer] + 1.1;

    if (onBeforeTransition) onBeforeTransition(targetLayer, fromLayer);

    if (instant) {
      const dy = toTargetY - controls.target.y;
      controls.target.y = toTargetY;
      camera.position.y += dy;
      currentLayer = targetLayer;
      transition = null;
      applyThemeImmediate(targetLayer);
      controls.update();
      if (onAfterTransition) onAfterTransition(targetLayer);
      return;
    }

    const fromTargetY = controls.target.y;
    const fromCamOffsetY = camera.position.y - controls.target.y;

    cFromBg.copy(scene.background);
    cToBg.setHex(toTheme.bgHex);
    cFromSkyTop.copy(skyDome.material.uniforms.uTopColor.value);
    cToSkyTop.setHex(toTheme.skyTopHex);
    cFromSkyMid.copy(skyDome.material.uniforms.uMidColor.value);
    cToSkyMid.setHex(toTheme.skyMidHex);
    cFromSkyBot.copy(skyDome.material.uniforms.uBottomColor.value);
    cToSkyBot.setHex(toTheme.skyHorizonHex);
    cFromFog.copy(scene.fog.color);
    cToFog.setHex(toTheme.fogHex);
    cFromSun.copy(sunLight.color);
    cToSun.setHex(toTheme.sunColor);
    cFromHemiSky.copy(hemiLight.color);
    cToHemiSky.setHex(toTheme.hemiSky);
    cFromHemiGnd.copy(hemiLight.groundColor);
    cToHemiGnd.setHex(toTheme.hemiGround);
    cFromRim.copy(rimLight.color);
    cToRim.setHex(toTheme.rimColor);

    transition = {
      targetLayer,
      elapsed: 0,
      duration: 0.7,
      fromTargetY,
      toTargetY,
      fromCamOffsetY,
      fromFogNear: scene.fog.near,
      toFogNear: toTheme.fogNear,
      fromFogFar: scene.fog.far,
      toFogFar: toTheme.fogFar,
      fromSunInt: sunLight.intensity,
      toSunInt: toTheme.sunIntensity,
      fromSunPos: sunLight.position.clone(),
      toSunPos: new THREE.Vector3(
        toTheme.sunOffset[0],
        LAYER_Y[targetLayer] + toTheme.sunOffset[1],
        toTheme.sunOffset[2]
      ),
      fromHemiInt: hemiLight.intensity,
      toHemiInt: toTheme.hemiIntensity,
      fromRimInt: rimLight.intensity,
      toRimInt: toTheme.rimIntensity,
      fromExp: renderer.toneMappingExposure,
      toExp: toTheme.exposure,
    };

    currentLayer = targetLayer;
  }

  function update(dt) {
    if (transition) {
      transition.elapsed += dt;
      const rawT = Math.min(1, transition.elapsed / transition.duration);
      const k = easeOutCubic(rawT);

      const newTargetY = THREE.MathUtils.lerp(transition.fromTargetY, transition.toTargetY, k);
      const dy = newTargetY - controls.target.y;
      controls.target.y = newTargetY;
      camera.position.y += dy;

      scene.background.copy(cFromBg).lerp(cToBg, k);
      scene.fog.color.copy(cFromFog).lerp(cToFog, k);
      scene.fog.near = THREE.MathUtils.lerp(transition.fromFogNear, transition.toFogNear, k);
      scene.fog.far = THREE.MathUtils.lerp(transition.fromFogFar, transition.toFogFar, k);

      skyDome.material.uniforms.uTopColor.value.copy(cFromSkyTop).lerp(cToSkyTop, k);
      skyDome.material.uniforms.uMidColor.value.copy(cFromSkyMid).lerp(cToSkyMid, k);
      skyDome.material.uniforms.uBottomColor.value.copy(cFromSkyBot).lerp(cToSkyBot, k);
      skyDome.mesh.position.y = newTargetY - 1.1;

      sunLight.color.copy(cFromSun).lerp(cToSun, k);
      sunLight.intensity = THREE.MathUtils.lerp(transition.fromSunInt, transition.toSunInt, k);
      sunLight.position.lerpVectors(transition.fromSunPos, transition.toSunPos, k);
      sunLight.target.position.set(0, newTargetY - 1.1, 0);
      sunLight.target.updateMatrixWorld();

      hemiLight.color.copy(cFromHemiSky).lerp(cToHemiSky, k);
      hemiLight.groundColor.copy(cFromHemiGnd).lerp(cToHemiGnd, k);
      hemiLight.intensity = THREE.MathUtils.lerp(transition.fromHemiInt, transition.toHemiInt, k);

      rimLight.color.copy(cFromRim).lerp(cToRim, k);
      rimLight.intensity = THREE.MathUtils.lerp(transition.fromRimInt, transition.toRimInt, k);
      rimLight.position.set(-18, newTargetY + 13, -16);

      renderer.toneMappingExposure = THREE.MathUtils.lerp(transition.fromExp, transition.toExp, k);

      if (rawT >= 1) {
        const finishedLayer = transition.targetLayer;
        transition = null;
        if (onAfterTransition) onAfterTransition(finishedLayer);
      }
    }

    controls.update();
    // Keep tmpColor referenced silently to keep lint clean
    void tmpColor;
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
    get currentLayer() {
      return currentLayer;
    },
    get isTransitioning() {
      return Boolean(transition);
    },
    switchLayer,
    update,
    onResize,
  };
}
