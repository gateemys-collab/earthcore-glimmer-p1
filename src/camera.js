import * as THREE from 'three';
import { CAMERA_PRESETS, DEPTH_THEMES } from './config.js';
import { OrbitControls } from './vendor/OrbitControls.js';

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Full-Screen Cross-Section Camera Rig.
 * - Starts framed with sunny 0F meadow filling the upper third & rich diggable earth filling the lower two-thirds!
 * - Smoothly pans X/Y across the full-screen earth & caves without ever exposing void edges.
 * - Continuously blends sky dome, fog & warm-cool lighting as you scroll deeper underground.
 */
export function createCameraRig({
  canvas,
  scene,
  renderer,
  skyDome,
  sunLight,
  hemiLight,
  rimLight,
  onDepthZoneChange,
}) {
  const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
  const camera = new THREE.PerspectiveCamera(30, aspect, 0.5, 320);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.1;
  controls.minDistance = 21;
  controls.maxDistance = 44;
  controls.minPolarAngle = Math.PI / 2.65;
  controls.maxPolarAngle = Math.PI / 2.02;
  controls.minAzimuthAngle = -0.32;
  controls.maxAzimuthAngle = 0.32;
  controls.panBounds = {
    minX: -18,
    maxX: 18,
    minY: -22.5,
    maxY: 2.2,
    minZ: -1.5,
    maxZ: 1.5,
  };

  let glide = null;
  let depthZone = 'layer1'; // 'surface' | 'layer1' | 'layer2' | 'layer3'

  controls.onUserInteract = () => {
    glide = null;
  };

  const cA = new THREE.Color();
  const cB = new THREE.Color();
  const tmpOffset = new THREE.Vector3();
  const tmpSpherical = new THREE.Spherical();

  function setImmediate(p) {
    controls.target.set(p.x ?? 0, p.y, 0);
    tmpSpherical.set(p.distance, p.phi, p.theta ?? 0);
    tmpOffset.setFromSpherical(tmpSpherical);
    camera.position.copy(controls.target).add(tmpOffset);
    controls.resetDeltas();
    controls.update();
  }

  setImmediate(CAMERA_PRESETS.start);

  function blendColor(target, hexA, hexB, t) {
    cA.setHex(hexA);
    cB.setHex(hexB);
    target.copy(cA).lerp(cB, t);
  }

  function applyAtmosphere(y) {
    const tSurf = DEPTH_THEMES.surface;
    const tShal = DEPTH_THEMES.shallow;
    const tDeep = DEPTH_THEMES.deep;

    let from = tSurf;
    let to = tShal;
    let k = 0;

    if (y >= -11.5) {
      from = tSurf;
      to = tShal;
      // Keep sunny bright blue sky while 0F meadow is visible in the upper viewport!
      k = THREE.MathUtils.clamp((-4.0 - y) / 7.5, 0, 1);
    } else {
      from = tShal;
      to = tDeep;
      k = THREE.MathUtils.clamp((-11.5 - y) / 8.5, 0, 1);
    }

    blendColor(scene.background, from.bgHex, to.bgHex, k);
    blendColor(scene.fog.color, from.fogHex, to.fogHex, k);
    scene.fog.density = THREE.MathUtils.lerp(from.fogDensity, to.fogDensity, k);

    blendColor(skyDome.material.uniforms.uTopColor.value, from.skyTopHex, to.skyTopHex, k);
    blendColor(skyDome.material.uniforms.uMidColor.value, from.skyMidHex, to.skyMidHex, k);
    blendColor(skyDome.material.uniforms.uBottomColor.value, from.skyHorizonHex, to.skyHorizonHex, k);
    skyDome.mesh.position.y = Math.max(-6, y);

    blendColor(sunLight.color, from.sunColor, to.sunColor, k);
    sunLight.intensity = THREE.MathUtils.lerp(from.sunIntensity, to.sunIntensity, k);
    sunLight.position.set(controls.target.x + 16, y + 24, 18);
    sunLight.target.position.set(controls.target.x, y, -1);
    sunLight.target.updateMatrixWorld();

    blendColor(hemiLight.color, from.hemiSky, to.hemiSky, k);
    blendColor(hemiLight.groundColor, from.hemiGround, to.hemiGround, k);
    hemiLight.intensity = THREE.MathUtils.lerp(from.hemiIntensity, to.hemiIntensity, k);

    renderer.toneMappingExposure = 1.12;

    const nextZone =
      y > -2.2 ? 'surface' : y >= -8.8 ? 'layer1' : y >= -17.0 ? 'layer2' : 'layer3';
    if (nextZone !== depthZone) {
      depthZone = nextZone;
      if (onDepthZoneChange) onDepthZoneChange(depthZone);
    }
  }

  applyAtmosphere(controls.target.y);

  function focusPreset(key, instant = false) {
    const p = CAMERA_PRESETS[key];
    if (!p) return;
    if (instant) {
      setImmediate(p);
      glide = null;
      applyAtmosphere(controls.target.y);
      return;
    }

    tmpOffset.copy(camera.position).sub(controls.target);
    tmpSpherical.setFromVector3(tmpOffset);
    controls.resetDeltas();

    glide = {
      elapsed: 0,
      duration: 0.72,
      fromTarget: controls.target.clone(),
      toTarget: new THREE.Vector3(p.x ?? controls.target.x, p.y, 0),
      fromRadius: tmpSpherical.radius,
      toRadius: p.distance,
      fromPhi: tmpSpherical.phi,
      toPhi: p.phi,
      fromTheta: tmpSpherical.theta,
      toTheta: p.theta ?? 0,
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

      if (rawT >= 1) glide = null;
    } else {
      controls.update();
    }
    applyAtmosphere(controls.target.y);
  }

  function onResize() {
    camera.aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    camera.updateProjectionMatrix();
  }

  return {
    camera,
    controls,
    focusPreset,
    update,
    onResize,
    get depthZone() {
      return depthZone;
    },
    get normDepth() {
      return THREE.MathUtils.clamp((2.2 - controls.target.y) / 24.7, 0, 1);
    },
  };
}
