import * as THREE from 'three';
import { LAYER_THEMES, LAYER_Y, SHAFT_POS } from './config.js';
import { OrbitControls } from './vendor/OrbitControls.js';

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Anti-motion-sickness landscape camera rig with 1.3s EaseInOutCubic real
 * vertical shaft descent/ascent camera choreography synced with FogExp2, sky & lights.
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

  function applyThemeImmediate(layer) {
    const th = LAYER_THEMES[layer];
    const baseY = LAYER_Y[layer];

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

  function switchLayer(targetLayer, instant = false) {
    if (targetLayer !== 0 && targetLayer !== -1) return;
    if (targetLayer === currentLayer && !transition) return;

    const fromLayer = currentLayer;
    const toTheme = LAYER_THEMES[targetLayer];
    const toTargetY = LAYER_Y[targetLayer] + 1.1;

    if (onBeforeTransition) onBeforeTransition(targetLayer, fromLayer);

    if (instant) {
      const dy = toTargetY - controls.target.y;
      controls.target.set(0, toTargetY, 0.2);
      camera.position.set(
        0,
        toTargetY + Math.cos(initPolar) * initDist,
        0.2 + Math.sin(initPolar) * initDist
      );
      void dy;
      currentLayer = targetLayer;
      transition = null;
      controls.enabled = true;
      applyThemeImmediate(targetLayer);
      controls.update();
      if (onAfterTransition) onAfterTransition(targetLayer);
      return;
    }

    // Capture current spherical framing relative to target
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

    controls.enabled = false;
    transition = {
      targetLayer,
      elapsed: 0,
      duration: 1.3, // 1.3s EaseInOutCubic vertical journey through the real rock shaft!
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
      const k = easeInOutCubic(rawT);

      // Bell curve peaking mid-shaft (rawT = 0.5): swoops closer to the central vertical
      // rock shaft & gently straightens theta toward front cutaway (+Z) so the player clearly
      // glides past timber crossbeams, dangling roots & glowing shaft lanterns!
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

      // Pull radius in from ~42 -> ~18.5 mid-shaft so the rock walls & lanterns frame the screen,
      // then smoothly bloom back out into the full 16:9 panoramic view on arrival!
      const baseRadius = THREE.MathUtils.lerp(transition.fromRadius, transition.toRadius, k);
      const curRadius = THREE.MathUtils.lerp(baseRadius, 18.5, shaftPull);
      // Gently align azimuth toward front cutaway during mid-shaft so walls never occlude view
      const curTheta = THREE.MathUtils.lerp(transition.fromTheta, 0, shaftPull * 0.85);
      // Slightly level pitch mid-shaft so you gaze straight into the glowing timber shaft
      const curPhi = THREE.MathUtils.lerp(transition.fromPhi, Math.PI / 2.65, shaftPull * 0.48);

      tmpSpherical.set(curRadius, curPhi, curTheta);
      tmpOffset.setFromSpherical(tmpSpherical);
      camera.position.copy(controls.target).add(tmpOffset);
      camera.lookAt(controls.target);

      // Sync sky, background, FogExp2 color & mid-shaft atmospheric density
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
