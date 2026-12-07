import * as THREE from 'three';
import { SHAFT_POS } from './config.js';
import { OrbitControls } from './vendor/OrbitControls.js';

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Multi-floor anti-motion-sickness camera rig driven by LayerRegistry.
 * Supports smooth 1.3s EaseInOutCubic vertical shaft traversal across any registered floors.
 */
export function createCameraRig({
  canvas,
  scene,
  renderer,
  skyDome,
  sunLight,
  hemiLight,
  rimLight,
  layerRegistry,
  onBeforeTransition,
  onAfterTransition,
}) {
  const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
  const camera = new THREE.PerspectiveCamera(29, aspect, 0.5, 320);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.minPolarAngle = Math.PI / 4.2;
  controls.maxPolarAngle = Math.PI / 3.2;
  controls.minDistance = 24;
  controls.maxDistance = 56;
  controls.panBounds = { minX: -10, maxX: 10, minZ: -6, maxZ: 6 };

  function getIdealDistance(asp) {
    const baseDist = 42.5;
    if (asp < 1.55) {
      return Math.min(54, baseDist * (1.6 / Math.max(asp, 0.75)));
    }
    return baseDist;
  }

  const initDist = getIdealDistance(aspect);
  const initPolar = Math.PI / 3.65;
  const startLayer = layerRegistry.getLayer(0);
  const targetY0 = startLayer.y + 1.1;
  controls.target.set(0, targetY0, 0.2);
  camera.position.set(
    0,
    targetY0 + Math.cos(initPolar) * initDist,
    0.2 + Math.sin(initPolar) * initDist
  );
  controls.update();

  let currentLayer = 0;
  let transition = null;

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

  const tmpOffset = new THREE.Vector3();
  const tmpSpherical = new THREE.Spherical();

  function applyThemeImmediate(layerId) {
    const layer = layerRegistry.getLayer(layerId);
    if (!layer) return;
    const th = layer.theme;
    const baseY = layer.y;

    scene.background.setHex(th.bgHex);
    scene.fog.color.setHex(th.fogHex);
    scene.fog.density = th.fogDensity;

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

  function switchLayer(targetLayerId, instant = false) {
    const targetRec = layerRegistry.getLayer(targetLayerId);
    if (!targetRec || !layerRegistry.isUnlocked(targetLayerId)) return;
    if (targetLayerId === currentLayer && !transition) return;

    const fromLayerId = currentLayer;
    const toTheme = targetRec.theme;
    const toTargetY = targetRec.y + 1.1;

    if (onBeforeTransition) onBeforeTransition(targetLayerId, fromLayerId);

    if (instant) {
      controls.target.set(0, toTargetY, 0.2);
      camera.position.set(
        0,
        toTargetY + Math.cos(initPolar) * initDist,
        0.2 + Math.sin(initPolar) * initDist
      );
      currentLayer = targetLayerId;
      transition = null;
      controls.enabled = true;
      applyThemeImmediate(targetLayerId);
      controls.update();
      if (onAfterTransition) onAfterTransition(targetLayerId);
      return;
    }

    tmpOffset.copy(camera.position).sub(controls.target);
    tmpSpherical.setFromVector3(tmpOffset);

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

    const floorDiff = Math.max(1, Math.abs(targetLayerId - fromLayerId));
    controls.enabled = false;
    transition = {
      targetLayer: targetLayerId,
      elapsed: 0,
      duration: Math.min(2.2, 1.3 * floorDiff),
      fromTarget: controls.target.clone(),
      toTarget: new THREE.Vector3(0, toTargetY, 0.2),
      fromRadius: tmpSpherical.radius,
      toRadius: Math.max(30, Math.min(48, tmpSpherical.radius)),
      fromTheta: tmpSpherical.theta,
      fromPhi: tmpSpherical.phi,
      fromFogDensity: scene.fog.density,
      toFogDensity: toTheme.fogDensity,
      fromSunInt: sunLight.intensity,
      toSunInt: toTheme.sunIntensity,
      fromSunPos: sunLight.position.clone(),
      toSunPos: new THREE.Vector3(
        toTheme.sunOffset[0],
        targetRec.y + toTheme.sunOffset[1],
        toTheme.sunOffset[2]
      ),
      fromHemiInt: hemiLight.intensity,
      toHemiInt: toTheme.hemiIntensity,
      fromRimInt: rimLight.intensity,
      toRimInt: toTheme.rimIntensity,
      fromExp: renderer.toneMappingExposure,
      toExp: toTheme.exposure,
    };

    currentLayer = targetLayerId;
  }

  function update(dt) {
    if (transition) {
      transition.elapsed += dt;
      const rawT = Math.min(1, transition.elapsed / transition.duration);
      const k = easeInOutCubic(rawT);

      const shaftFocus = Math.sin(rawT * Math.PI);
      const shaftPull = shaftFocus * shaftFocus;

      const curX = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(transition.fromTarget.x, transition.toTarget.x, k),
        SHAFT_POS.x,
        shaftPull
      );
      const curY = THREE.MathUtils.lerp(transition.fromTarget.y, transition.toTarget.y, k);
      const curZ = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(transition.fromTarget.z, transition.toTarget.z, k),
        SHAFT_POS.z,
        shaftPull
      );
      controls.target.set(curX, curY, curZ);

      const baseRadius = THREE.MathUtils.lerp(transition.fromRadius, transition.toRadius, k);
      const curRadius = THREE.MathUtils.lerp(baseRadius, 18.5, shaftPull);
      const curTheta = THREE.MathUtils.lerp(transition.fromTheta, 0, shaftPull * 0.85);
      const curPhi = THREE.MathUtils.lerp(transition.fromPhi, Math.PI / 2.65, shaftPull * 0.48);

      tmpSpherical.set(curRadius, curPhi, curTheta);
      tmpOffset.setFromSpherical(tmpSpherical);
      camera.position.copy(controls.target).add(tmpOffset);
      camera.lookAt(controls.target);

      scene.background.copy(cFromBg).lerp(cToBg, k);
      scene.fog.color.copy(cFromFog).lerp(cToFog, k);
      scene.fog.density =
        THREE.MathUtils.lerp(transition.fromFogDensity, transition.toFogDensity, k) +
        shaftPull * 0.0045;

      skyDome.material.uniforms.uTopColor.value.copy(cFromSkyTop).lerp(cToSkyTop, k);
      skyDome.material.uniforms.uMidColor.value.copy(cFromSkyMid).lerp(cToSkyMid, k);
      skyDome.material.uniforms.uBottomColor.value.copy(cFromSkyBot).lerp(cToSkyBot, k);
      skyDome.mesh.position.y = curY - 1.1;

      sunLight.color.copy(cFromSun).lerp(cToSun, k);
      sunLight.intensity = THREE.MathUtils.lerp(transition.fromSunInt, transition.toSunInt, k);
      sunLight.position.lerpVectors(transition.fromSunPos, transition.toSunPos, k);
      sunLight.target.position.set(0, curY - 1.1, 0);
      sunLight.target.updateMatrixWorld();

      hemiLight.color.copy(cFromHemiSky).lerp(cToHemiSky, k);
      hemiLight.groundColor.copy(cFromHemiGnd).lerp(cToHemiGnd, k);
      hemiLight.intensity = THREE.MathUtils.lerp(transition.fromHemiInt, transition.toHemiInt, k);

      rimLight.color.copy(cFromRim).lerp(cToRim, k);
      rimLight.intensity = THREE.MathUtils.lerp(transition.fromRimInt, transition.toRimInt, k);
      rimLight.position.set(-18, curY + 13, -16);

      renderer.toneMappingExposure = THREE.MathUtils.lerp(transition.fromExp, transition.toExp, k);

      if (rawT >= 1) {
        const finishedLayer = transition.targetLayer;
        transition = null;
        controls.enabled = true;
        controls.update();
        if (onAfterTransition) onAfterTransition(finishedLayer);
      }
      return;
    }

    controls.update();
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
