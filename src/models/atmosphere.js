import * as THREE from 'three';
import { LAYER_THEMES, LAYER_Y } from '../config.js';
import { createLeafTexture, createSoftGlowTexture } from '../textures.js';

/**
 * Sky gradient backdrop sphere that smoothly lerps between Shinkai sunlit sky (0F)
 * and Ghibli deep moss-teal cavern backdrop (-1F).
 */
export function createSkyDome() {
  const geo = new THREE.SphereGeometry(145, 24, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(LAYER_THEMES[0].skyTopHex) },
      uMidColor: { value: new THREE.Color(LAYER_THEMES[0].skyMidHex) },
      uBottomColor: { value: new THREE.Color(LAYER_THEMES[0].skyHorizonHex) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uBottomColor;
      varying vec3 vLocalPos;
      void main() {
        // Camera looks downward (~48 deg pitch), so map lower-to-mid sphere cleanly to Shinkai sky gradient
        float h = clamp((vLocalPos.y + 0.55) / 0.85, 0.0, 1.0);
        vec3 col = mix(uBottomColor, uMidColor, smoothstep(0.05, 0.48, h));
        col = mix(col, uTopColor, smoothstep(0.45, 0.95, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;
  return { mesh, material: mat };
}

/**
 * Volumetric Tyndall God Ray cone with custom vertical gradient & view-Fresnel edge feathering.
 * Uses AdditiveBlending + depthWrite: false for luminous anime-film airiness.
 */
function createGodRayBeam({ topRadius, bottomRadius, height, colorHex, opacity = 0.24, phase = 0 }) {
  const geo = new THREE.CylinderGeometry(topRadius, bottomRadius, height, 20, 1, true);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
      uTime: { value: 0 },
      uPhase: { value: phase },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      uniform float uPhase;
      varying vec2 vUv;
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      void main() {
        // Soft vertical falloff (fades cleanly at both top ceiling & ground contact)
        float vFade = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
        // Soft radial Fresnel fade so cylinder silhouettes never look hard-edged
        float ndv = abs(dot(normalize(vNormalWorld), normalize(vViewDir)));
        float edgeFade = pow(ndv, 1.75);
        // Subtle animated atmospheric streaks inside the beam
        float streak = 0.84 + 0.16 * sin(vUv.x * 18.8495 + uTime * 0.35 + uPhase);
        float breathe = 0.85 + 0.15 * sin(uTime * 0.7 + uPhase);
        float alpha = vFade * edgeFade * streak * breathe * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 5;
  return { mesh, mat };
}

/**
 * 0F Atmosphere: 3 slanted Shinkai golden sunlight god rays + floating golden dust motes + drifting leaves.
 */
export function createSurfaceAtmosphere() {
  const group = new THREE.Group();
  const beams = [];

  const beamSpecs = [
    { pos: [-5.5, 9.5, -2.5], rot: [0.12, 0.0, -0.34], top: 1.5, bot: 4.3, h: 20, op: 0.16, ph: 0.0 },
    { pos: [1.8, 10.2, -1.2], rot: [0.1, 0.0, -0.32], top: 1.8, bot: 4.8, h: 21, op: 0.18, ph: 2.1 },
    { pos: [8.8, 9.0, -2.2], rot: [0.14, 0.0, -0.36], top: 1.3, bot: 3.6, h: 19, op: 0.13, ph: 4.2 },
  ];

  for (const s of beamSpecs) {
    const b = createGodRayBeam({
      topRadius: s.top,
      bottomRadius: s.bot,
      height: s.h,
      colorHex: 0xfff0c4,
      opacity: s.op,
      phase: s.ph,
    });
    b.mesh.position.set(s.pos[0], s.pos[1], s.pos[2]);
    b.mesh.rotation.set(s.rot[0], s.rot[1], s.rot[2]);
    group.add(b.mesh);
    beams.push(b);
  }

  // Sunlit golden dust motes
  const glowTex = createSoftGlowTexture();
  const dustCount = 68;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustSeeds = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 32;
    dustPositions[i * 3 + 1] = 0.8 + Math.random() * 10.5;
    dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 16;
    dustSeeds[i] = Math.random() * Math.PI * 2;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    map: glowTex,
    color: 0xffe8a3,
    size: 0.42,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  // Gentle drifting sunlit leaves
  const leafTex = createLeafTexture();
  const leafCount = 24;
  const leafPos = new Float32Array(leafCount * 3);
  const leafMeta = [];
  for (let i = 0; i < leafCount; i++) {
    leafPos[i * 3] = (Math.random() - 0.5) * 30;
    leafPos[i * 3 + 1] = 1.0 + Math.random() * 10.0;
    leafPos[i * 3 + 2] = (Math.random() - 0.5) * 15;
    leafMeta.push({
      speedY: 0.35 + Math.random() * 0.3,
      driftX: 0.45 + Math.random() * 0.35,
      phase: Math.random() * Math.PI * 2,
    });
  }
  const leafGeo = new THREE.BufferGeometry();
  leafGeo.setAttribute('position', new THREE.BufferAttribute(leafPos, 3));
  const leafMat = new THREE.PointsMaterial({
    map: leafTex,
    color: 0xd9df82,
    size: 0.52,
    transparent: true,
    opacity: 0.86,
    alphaTest: 0.1,
    depthWrite: false,
  });
  const leafPoints = new THREE.Points(leafGeo, leafMat);
  group.add(leafPoints);

  return {
    group,
    update(elapsed, dt) {
      for (const b of beams) {
        b.mat.uniforms.uTime.value = elapsed;
      }

      // Gentle float for sunlit dust
      const dp = dustGeo.attributes.position;
      for (let i = 0; i < dustCount; i++) {
        const ph = dustSeeds[i];
        dp.setX(i, dp.getX(i) + Math.sin(elapsed * 0.45 + ph) * 0.16 * dt);
        let y = dp.getY(i) + Math.cos(elapsed * 0.6 + ph) * 0.14 * dt;
        if (y > 12) y = 1.0;
        if (y < 0.7) y = 11.0;
        dp.setY(i, y);
      }
      dp.needsUpdate = true;

      // Drifting falling leaves
      const lp = leafGeo.attributes.position;
      for (let i = 0; i < leafCount; i++) {
        const m = leafMeta[i];
        let x = lp.getX(i) + (Math.sin(elapsed * 1.1 + m.phase) * 0.45 - m.driftX * 0.5) * dt;
        let y = lp.getY(i) - m.speedY * dt;
        let z = lp.getZ(i) + Math.cos(elapsed * 0.9 + m.phase) * 0.25 * dt;
        if (y < 0.3) {
          y = 9.5 + Math.random() * 3.0;
          x = (Math.random() - 0.5) * 30;
          z = (Math.random() - 0.5) * 14;
        }
        lp.setXYZ(i, x, y, z);
      }
      lp.needsUpdate = true;
    },
  };
}

/**
 * -1F Atmosphere: 3 Ghibli fissure & shaft Tyndall light beams + slowly rising
 * warm-white & pale-cyan bioluminescent spores.
 */
export function createCavernAtmosphere() {
  const group = new THREE.Group();
  group.position.y = LAYER_Y['-1'];
  const beams = [];

  const beamSpecs = [
    // Main central shaft sunlight beam piercing into the moss cavern
    { pos: [0.3, 8.8, -1.2], rot: [0.06, 0.0, -0.14], top: 1.5, bot: 3.9, h: 18, color: 0xeaf6d8, op: 0.22, ph: 0.5 },
    // Left ceiling fissure slanted Tyndall beam
    { pos: [-7.2, 8.6, -2.4], rot: [0.1, 0.0, -0.32], top: 1.1, bot: 3.4, h: 17.5, color: 0xc2f0dd, op: 0.17, ph: 2.3 },
    // Right ceiling fissure slanted warm-filtered beam
    { pos: [7.6, 8.4, -2.0], rot: [0.08, 0.0, 0.28], top: 1.0, bot: 3.1, h: 17, color: 0xffe8b5, op: 0.15, ph: 4.1 },
  ];

  for (const s of beamSpecs) {
    const b = createGodRayBeam({
      topRadius: s.top,
      bottomRadius: s.bot,
      height: s.h,
      colorHex: s.color,
      opacity: s.op,
      phase: s.ph,
    });
    b.mesh.position.set(s.pos[0], s.pos[1], s.pos[2]);
    b.mesh.rotation.set(s.rot[0], s.rot[1], s.rot[2]);
    group.add(b.mesh);
    beams.push(b);
  }

  // Rising bioluminescent spores (warm white #fff1d0 & pale cyan #9ef0d8, zero purple!)
  const glowTex = createSoftGlowTexture();
  const sporeCount = 96;
  const sporePos = new Float32Array(sporeCount * 3);
  const sporeCol = new Float32Array(sporeCount * 3);
  const sporeMeta = [];
  const colWarm = new THREE.Color(0xfff1d0);
  const colCyan = new THREE.Color(0x9ef0d8);

  for (let i = 0; i < sporeCount; i++) {
    sporePos[i * 3] = (Math.random() - 0.5) * 30;
    sporePos[i * 3 + 1] = 0.5 + Math.random() * 11.5;
    sporePos[i * 3 + 2] = (Math.random() - 0.5) * 16;

    const c = i % 2 === 0 ? colWarm : colCyan;
    sporeCol[i * 3] = c.r;
    sporeCol[i * 3 + 1] = c.g;
    sporeCol[i * 3 + 2] = c.b;

    sporeMeta.push({
      riseSpeed: 0.24 + Math.random() * 0.32,
      swayAmp: 0.32 + Math.random() * 0.35,
      phase: Math.random() * Math.PI * 2,
    });
  }

  const sporeGeo = new THREE.BufferGeometry();
  sporeGeo.setAttribute('position', new THREE.BufferAttribute(sporePos, 3));
  sporeGeo.setAttribute('color', new THREE.BufferAttribute(sporeCol, 3));

  const sporeMat = new THREE.PointsMaterial({
    map: glowTex,
    size: 0.48,
    vertexColors: true,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sporePoints = new THREE.Points(sporeGeo, sporeMat);
  group.add(sporePoints);

  return {
    group,
    update(elapsed, dt) {
      for (const b of beams) {
        b.mat.uniforms.uTime.value = elapsed;
      }

      const sp = sporeGeo.attributes.position;
      for (let i = 0; i < sporeCount; i++) {
        const m = sporeMeta[i];
        let x = sp.getX(i) + Math.sin(elapsed * 0.85 + m.phase) * m.swayAmp * dt;
        let y = sp.getY(i) + m.riseSpeed * dt;
        let z = sp.getZ(i) + Math.cos(elapsed * 0.72 + m.phase) * m.swayAmp * 0.7 * dt;
        if (y > 12.2) {
          y = 0.4 + Math.random() * 0.8;
          x = (Math.random() - 0.5) * 28;
          z = (Math.random() - 0.5) * 15;
        }
        sp.setXYZ(i, x, y, z);
      }
      sp.needsUpdate = true;
    },
  };
}
