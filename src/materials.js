import * as THREE from 'three';
import {
  createAwningTexture,
  createBarkTexture,
  createGrassTexture,
  createRockTexture,
  createWoodTexture,
} from './textures.js';

/**
 * Shared matte clay / hand-painted wood PBR material library.
 * High roughness (0.82 - 0.92), minimal metalness (0.0 - 0.05) to avoid plastic look.
 * Strictly zero purple / magenta / fluorescent pink tones.
 */
export function createMaterialLibrary() {
  const grassTex = createGrassTexture();
  const warmWoodTex = createWoodTexture('#b07d50', '#7e5534', '#c99768', 6);
  const darkWoodTex = createWoodTexture('#725238', '#4f3724', '#8b684a', 5);
  const paleWoodTex = createWoodTexture('#d8bc93', '#b19168', '#ebd5b2', 6);
  const surfaceRockTex = createRockTexture('#938b7a', '#a9977c', '#6a8e5c', 0.25);
  const cavernRockTex = createRockTexture('#394c48', '#4a4339', '#2f6556', 0.65);
  const mossTex = createRockTexture('#356852', '#477a58', '#528b62', 0.9);
  const barkTex = createBarkTexture('#76543b', '#503827', '#946f52');
  const rootBarkTex = createBarkTexture('#5b4534', '#3b2b20', '#775e48');
  const awningTex = createAwningTexture();

  const matte = (color, extra = {}) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.88,
      metalness: 0.02,
      flatShading: true,
      ...extra,
    });

  const smoothMatte = (color, extra = {}) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.85,
      metalness: 0.02,
      flatShading: false,
      ...extra,
    });

  const grassTexWide = createGrassTexture();
  grassTexWide.repeat.set(34, 34);
  const cavernTexWide = createRockTexture('#394c48', '#4a4339', '#2f6556', 0.65);
  cavernTexWide.repeat.set(28, 28);

  return {
    // 0F Terrain & Nature (vertexColors for warm meadow -> cool distant hills)
    grassTop: new THREE.MeshStandardMaterial({
      map: grassTexWide,
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.0,
      flatShading: true,
    }),
    earthCliff: new THREE.MeshStandardMaterial({
      map: surfaceRockTex,
      color: 0xb79976,
      roughness: 0.92,
      metalness: 0.0,
      flatShading: true,
    }),
    earthDeep: matte(0x7c654d, { roughness: 0.93 }),
    plotSoil: matte(0xcbb794, { roughness: 0.93 }),
    plotSoilSurface: matte(0xcbb794, { roughness: 0.93 }),
    plotSoilCavern: matte(0x3b4841, { roughness: 0.94 }),
    cobbleStone: matte(0xd6ccb8, { roughness: 0.9 }),
    cobbleWarm: matte(0xc5b89e, { roughness: 0.9 }),
    boulder: new THREE.MeshStandardMaterial({
      map: surfaceRockTex,
      color: 0xc2bcb0,
      roughness: 0.9,
      metalness: 0.02,
      flatShading: true,
    }),
    pebbleLight: matte(0xd2c9b8, { roughness: 0.9 }),
    pebbleMoss: matte(0x526e5c, { roughness: 0.92 }),

    // Foliage (vertex-colored sunlit olive-lime crown -> cool shaded jade underside)
    foliageVC: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.0,
      flatShading: true,
    }),
    foliageSun: matte(0x95bc5f, { roughness: 0.86 }),
    foliageLight: matte(0x9bc764, { roughness: 0.86 }),
    foliageMid: matte(0x6fa159, { roughness: 0.88 }),
    foliageDeep: matte(0x4b7d59, { roughness: 0.9 }),
    pineLight: matte(0x5e905f, { roughness: 0.88 }),
    pineDeep: matte(0x3b6757, { roughness: 0.91 }),
    bushLight: matte(0x88b45c, { roughness: 0.88 }),
    bushDeep: matte(0x578856, { roughness: 0.9 }),
    grassBlade: matte(0x84b357, { roughness: 0.88, side: THREE.DoubleSide }),
    flowerCream: matte(0xfaf0d2, { roughness: 0.82 }),
    flowerGold: matte(0xf4c451, { roughness: 0.82 }),
    flowerCoral: matte(0xe58665, { roughness: 0.84 }),

    // Wood & Architecture
    woodWarm: new THREE.MeshStandardMaterial({
      map: warmWoodTex,
      color: 0xf7e7d4,
      roughness: 0.86,
      metalness: 0.02,
    }),
    woodDark: new THREE.MeshStandardMaterial({
      map: darkWoodTex,
      color: 0xe6d3be,
      roughness: 0.88,
      metalness: 0.03,
    }),
    woodPale: new THREE.MeshStandardMaterial({
      map: paleWoodTex,
      color: 0xffffff,
      roughness: 0.85,
      metalness: 0.01,
    }),
    woodCutEnd: matte(0xebd2a9, { roughness: 0.88, flatShading: false }),
    bark: new THREE.MeshStandardMaterial({
      map: barkTex,
      color: 0xe8d9c8,
      roughness: 0.92,
      metalness: 0.0,
      flatShading: true,
    }),
    roofTerracotta: matte(0xc87451, { roughness: 0.86 }),
    roofTerracottaDark: matte(0xb26243, { roughness: 0.88 }),
    roofCedar: matte(0x966041, { roughness: 0.88 }),
    roofCedarLight: matte(0xad7450, { roughness: 0.86 }),
    roofSage: matte(0x5f856b, { roughness: 0.87 }),
    roofSageLight: matte(0x70987c, { roughness: 0.86 }),
    plasterWarm: matte(0xf2e8d4, { roughness: 0.9, flatShading: false }),
    awningStripe: new THREE.MeshStandardMaterial({
      map: awningTex,
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }),
    rope: matte(0xcbb282, { roughness: 0.92, flatShading: false }),
    ironDark: new THREE.MeshStandardMaterial({
      color: 0x3b4445,
      roughness: 0.62,
      metalness: 0.35,
      flatShading: true,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xd0a254,
      roughness: 0.45,
      metalness: 0.48,
      flatShading: true,
    }),
    terracottaPot: matte(0xc77550, { roughness: 0.86, flatShading: false }),

    // Warm Emissives (Lanterns, Windows, Campfire)
    lanternGlow: new THREE.MeshStandardMaterial({
      color: 0xfff3cf,
      emissive: 0xffba5a,
      emissiveIntensity: 2.1,
      roughness: 0.4,
      metalness: 0.0,
    }),
    windowGlow: new THREE.MeshStandardMaterial({
      color: 0xffecc0,
      emissive: 0xffb85c,
      emissiveIntensity: 1.75,
      roughness: 0.45,
      metalness: 0.0,
    }),
    flameCore: new THREE.MeshStandardMaterial({
      color: 0xfff6cf,
      emissive: 0xffdc7a,
      emissiveIntensity: 2.5,
      roughness: 0.3,
    }),
    flameOuter: new THREE.MeshStandardMaterial({
      color: 0xffa447,
      emissive: 0xf47a2a,
      emissiveIntensity: 2.0,
      roughness: 0.4,
      transparent: true,
      opacity: 0.9,
    }),

    // Vertical Shaft Rock Strata (vertex-colored topsoil brown -> deep slate -> mossy rock)
    shaftStrataVC: new THREE.MeshStandardMaterial({
      map: cavernRockTex,
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.0,
      flatShading: true,
    }),

    // -1F Cavern Terrain, Roots & Moss
    cavernFloor: new THREE.MeshStandardMaterial({
      map: cavernTexWide,
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.93,
      metalness: 0.0,
      flatShading: true,
    }),
    cavernRockDark: matte(0x243632, { roughness: 0.93 }),
    cavernRockMid: matte(0x354b45, { roughness: 0.91 }),
    cavernRockWarm: matte(0x444239, { roughness: 0.92 }),
    cavernSoil: matte(0x3a2e25, { roughness: 0.94 }),
    cavernMoss: new THREE.MeshStandardMaterial({
      map: mossTex,
      color: 0xb7d9be,
      roughness: 0.9,
      metalness: 0.0,
      flatShading: true,
    }),
    cavernMossBright: matte(0x5f9c74, { roughness: 0.88 }),
    rootWood: new THREE.MeshStandardMaterial({
      map: rootBarkTex,
      color: 0xdccbb9,
      roughness: 0.91,
      metalness: 0.0,
      flatShading: true,
    }),
    rootWoodVC: new THREE.MeshStandardMaterial({
      map: rootBarkTex,
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.91,
      metalness: 0.0,
      flatShading: true,
    }),
    vineLeaf: matte(0x4c8a6b, { roughness: 0.86, side: THREE.DoubleSide }),
    lilyPad: matte(0x4b8766, { roughness: 0.86 }),
    reedGreen: matte(0x5d9a72, { roughness: 0.88, side: THREE.DoubleSide }),
    // Soft translucent low-glare cavern water (high roughness eliminates harsh white specular spot!)
    cavernPool: new THREE.MeshStandardMaterial({
      color: 0x26655f,
      emissive: 0x174a44,
      emissiveIntensity: 0.5,
      roughness: 0.78,
      metalness: 0.0,
      transparent: true,
      opacity: 0.78,
      envMapIntensity: 0.15,
    }),
    cavernPoolBed: matte(0x163834, { roughness: 0.95 }),

    // Bioluminescent Mushrooms & Amber Sap (strictly warm amber / seafoam jade, zero purple!)
    mushroomStem: smoothMatte(0xf0e9d6, { roughness: 0.84 }),
    mushroomCapJade: new THREE.MeshStandardMaterial({
      color: 0x8be2c7,
      emissive: 0x4cc7a5,
      emissiveIntensity: 1.05,
      roughness: 0.55,
      metalness: 0.0,
      flatShading: true,
    }),
    mushroomCapAmber: new THREE.MeshStandardMaterial({
      color: 0xffd27d,
      emissive: 0xf2a841,
      emissiveIntensity: 1.15,
      roughness: 0.52,
      metalness: 0.0,
      flatShading: true,
    }),
    mushroomSpot: new THREE.MeshStandardMaterial({
      color: 0xfff8e2,
      emissive: 0xfff1c9,
      emissiveIntensity: 0.8,
      roughness: 0.5,
    }),
    amberGlass: new THREE.MeshStandardMaterial({
      color: 0xffcb72,
      emissive: 0xf49d37,
      emissiveIntensity: 1.25,
      roughness: 0.24,
      metalness: 0.05,
      transparent: true,
      opacity: 0.86,
    }),
    clearGlass: new THREE.MeshStandardMaterial({
      color: 0xdcf4ef,
      roughness: 0.2,
      metalness: 0.05,
      transparent: true,
      opacity: 0.42,
    }),

    // Chibi Residents
    skinCream: smoothMatte(0xfbe6cf, { roughness: 0.84 }),
    eyeDark: smoothMatte(0x28231f, { roughness: 0.35 }),
    cheekBlush: smoothMatte(0xeea18b, { roughness: 0.86 }),
    strawHat: matte(0xe5c77e, { roughness: 0.88 }),
    hatRibbon: matte(0x5c896c, { roughness: 0.86 }),
    tunicOchre: matte(0xd6964f, { roughness: 0.88 }),
    tunicTeal: matte(0x528279, { roughness: 0.88 }),
    tunicSage: matte(0x73986c, { roughness: 0.88 }),
    shroomBody: smoothMatte(0xf5efe0, { roughness: 0.86 }),
    leafScarf: matte(0x5f966e, { roughness: 0.86 }),

    // -2F Subterranean River & Crystal Cavern (Cerulean-Jade + Ice-Blue + Warm Amber, zero purple!)
    riverCavernFloor: new THREE.MeshStandardMaterial({
      map: cavernTexWide,
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.04,
      flatShading: true,
    }),
    riverSlateDark: matte(0x1f333c, { roughness: 0.91 }),
    riverSlateMid: matte(0x2f4954, { roughness: 0.89 }),
    riverWater: new THREE.MeshStandardMaterial({
      color: 0x248b94,
      emissive: 0x13545e,
      emissiveIntensity: 0.58,
      roughness: 0.58,
      metalness: 0.06,
      transparent: true,
      opacity: 0.84,
      envMapIntensity: 0.25,
    }),
    riverBed: matte(0x12363e, { roughness: 0.94 }),
    crystalIce: new THREE.MeshStandardMaterial({
      color: 0x9ae8fa,
      emissive: 0x4cc4df,
      emissiveIntensity: 1.05,
      roughness: 0.28,
      metalness: 0.08,
      transparent: true,
      opacity: 0.9,
      flatShading: true,
    }),
    crystalWhite: new THREE.MeshStandardMaterial({
      color: 0xeafbff,
      emissive: 0x8cdcf0,
      emissiveIntensity: 1.15,
      roughness: 0.26,
      metalness: 0.06,
      transparent: true,
      opacity: 0.92,
      flatShading: true,
    }),
    plotSoilRiver: matte(0x2d434b, { roughness: 0.92 }),
    beaverFur: smoothMatte(0x8c6042, { roughness: 0.88 }),
    beaverBelly: smoothMatte(0xdab894, { roughness: 0.88 }),
    beaverTail: matte(0x4c3a30, { roughness: 0.9 }),
    captainCap: matte(0x3b6e78, { roughness: 0.86 }),

    // Cross-Section Geological Strata, Pipes & Cave Lamps (strictly zero purple/neon!)
    dioramaGrass: new THREE.MeshStandardMaterial({
      map: grassTex,
      color: 0x8cc268,
      roughness: 0.9,
      metalness: 0.0,
      flatShading: true,
    }),
    strataTopsoil: matte(0x7c5a40, { roughness: 0.93 }),
    strataSubsoil: matte(0x523e30, { roughness: 0.94 }),
    strataMossRock: matte(0x354942, { roughness: 0.92 }),
    strataSlateRock: matte(0x253a44, { roughness: 0.92 }),
    strataBedrock: matte(0x3a2e2c, { roughness: 0.94 }),
    emberCrevice: new THREE.MeshStandardMaterial({
      color: 0xf4984a,
      emissive: 0xe66e28,
      emissiveIntensity: 1.4,
      roughness: 0.5,
      flatShading: true,
    }),
    copperPipe: new THREE.MeshStandardMaterial({
      color: 0xc47e52,
      roughness: 0.42,
      metalness: 0.45,
      flatShading: true,
    }),
    waterPulse: new THREE.MeshStandardMaterial({
      color: 0x9cf3ff,
      emissive: 0x45cbe6,
      emissiveIntensity: 1.65,
      roughness: 0.22,
      metalness: 0.05,
    }),
    cloudSoft: new THREE.MeshStandardMaterial({
      color: 0xfbfdf9,
      roughness: 0.95,
      metalness: 0.0,
      transparent: true,
      opacity: 0.82,
      flatShading: true,
    }),
    lampUnlit: new THREE.MeshStandardMaterial({
      color: 0x5c6d70,
      emissive: 0x3a5258,
      emissiveIntensity: 0.28,
      roughness: 0.55,
      metalness: 0.05,
    }),
    lampAmberLit: new THREE.MeshStandardMaterial({
      color: 0xfff4cf,
      emissive: 0xffba54,
      emissiveIntensity: 2.6,
      roughness: 0.25,
      metalness: 0.0,
    }),
    lampCyanLit: new THREE.MeshStandardMaterial({
      color: 0xeaffff,
      emissive: 0x6ce8ff,
      emissiveIntensity: 2.5,
      roughness: 0.24,
      metalness: 0.0,
    }),
    sunSapGlow: new THREE.MeshStandardMaterial({
      color: 0xffe89e,
      emissive: 0xf5b841,
      emissiveIntensity: 1.8,
      roughness: 0.35,
      transparent: true,
      opacity: 0.9,
    }),
  };
}
