import * as THREE from 'three';

function seeded(seed) {
  let s = Math.abs(Math.round(seed * 9973)) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Ecological Magic Wand (生态魔法棒) 3D Biome Enchantments!
 * Local Y=0 sits directly on the carved cave floor (`floorY`), rising up to `hSpan = ceilY - floorY`,
 * so blooming scale animation rises organically from the floor with ZERO floating artifacts!
 *  - 'forest'   (森灵萤火咒): Plush emerald moss meadow, wildflowers, dual glowing Ghibli spirit saplings,
 *                             hanging flowering ivy curtains & 12 dancing golden-lime fireflies!
 *  - 'mushroom' (幽光菌海咒): Tiered bioluminescent jade & honey-amber umbrella mushrooms,
 *                             glowing dewdrop lily puddle, hanging spore pods & 11 drifting spore fireflies!
 *  - 'crystal'  (星晶泉流咒): Faceted ice-blue & frost-white crystal spires, hanging ceiling icicles,
 *                             shimmering cerulean waterfall veil & 11 twinkling ice fireflies!
 */
export function createEnchantedGrove3D(spellId, mats, glowTex, floorY, ceilY, seed = 1) {
  const rand = seeded(seed + 13);
  const group = new THREE.Group();
  const hSpan = Math.max(2.6, ceilY - floorY);
  const fireflies = [];
  const swayingVines = [];
  const pulsingGlows = [];

  if (spellId === 'forest') {
    // 1. Plush curved emerald moss meadow rug hugging the carved floor (local y = 0)
    const rugGeo = new THREE.CylinderGeometry(2.55, 2.75, 0.24, 18);
    rugGeo.scale(1.18, 1, 0.68);
    const rug = new THREE.Mesh(rugGeo, mats.cavernMoss);
    rug.position.set(0, 0.04, -2.0);
    rug.receiveShadow = true;
    group.add(rug);

    // Rich moss tufts, ferns & colorful Ghibli wildflowers (cream / gold / coral)
    const flowerMats = [mats.flowerCream, mats.flowerGold, mats.flowerCoral];
    for (let i = 0; i < 14; i++) {
      const fx = (rand() - 0.5) * 4.6;
      const fz = -1.1 - rand() * 2.0;
      if (i < 6) {
        const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26 + rand() * 0.18, 0), mats.cavernMossBright);
        tuft.scale.set(1.35, 0.56, 1.0);
        tuft.position.set(fx, 0.14, fz);
        group.add(tuft);
      }
      if (i < 9) {
        const fern = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.68 + rand() * 0.28, 4), mats.foliageSun);
        fern.position.set(fx, 0.36, fz);
        fern.rotation.z = (rand() - 0.5) * 0.78;
        fern.rotation.x = (rand() - 0.5) * 0.3;
        group.add(fern);
      }
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.36, 4), mats.bushDeep);
      stem.position.set(fx + 0.1, 0.24, fz + 0.14);
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.095, 6, 6), flowerMats[i % flowerMats.length]);
      petal.scale.set(1.25, 0.65, 1.25);
      petal.position.set(fx + 0.1, 0.44, fz + 0.14);
      group.add(stem, petal);
    }

    // 2. Dual Curved Ghibli Spirit Saplings framing the cozy forest grotto!
    for (const [treeX, treeH, treeZ] of [
      [-1.15 + (rand() - 0.5) * 0.5, hSpan * 0.76, -3.25],
      [1.25 + (rand() - 0.5) * 0.5, hSpan * 0.68, -3.45],
    ]) {
      const trunkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(treeX, 0, treeZ),
        new THREE.Vector3(treeX + (treeX < 0 ? 0.26 : -0.24), treeH * 0.48, treeZ + 0.15),
        new THREE.Vector3(treeX + (treeX < 0 ? -0.1 : 0.12), treeH, treeZ + 0.05),
      ]);
      const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 10, 0.17, 6, false), mats.rootWood);
      group.add(trunk);

      for (let c = 0; c < 4; c++) {
        const crown = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.58 + rand() * 0.26, 1),
          c % 2 === 0 ? mats.foliageSun : mats.foliageMid
        );
        crown.scale.set(1.28, 0.84, 0.92);
        crown.position.set(
          treeX + (c - 1.5) * 0.46,
          treeH * 0.92 + (c % 2) * 0.24,
          treeZ + 0.2 + (rand() - 0.5) * 0.35
        );
        group.add(crown);
      }
    }

    // 3. Cascading Hanging Ivy Curtains with Warm Golden Lantern-Blossoms from Ceiling!
    for (let v = 0; v < 6; v++) {
      const vx = -2.1 + v * 0.84 + (rand() - 0.5) * 0.25;
      const vz = -0.95 - (v % 3) * 0.75;
      const vLen = Math.min(hSpan * 0.54, 1.1 + rand() * 1.1);
      const vg = new THREE.Group();
      vg.position.set(vx, hSpan - 0.05, vz);

      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.018, vLen, 5), mats.vineLeaf);
      cord.position.y = -vLen * 0.5;
      vg.add(cord);

      for (let k = 0; k < 4; k++) {
        const lf = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.24, 4), mats.foliageLight);
        lf.position.set((k % 2 === 0 ? 1 : -1) * 0.075, -0.22 - k * (vLen * 0.22), 0);
        lf.rotation.z = (k % 2 === 0 ? -1 : 1) * 0.82;
        vg.add(lf);
      }

      const blossom = new THREE.Mesh(new THREE.OctahedronGeometry(0.125, 0), mats.lanternGlow);
      blossom.position.y = -vLen - 0.07;
      vg.add(blossom);

      group.add(vg);
      swayingVines.push({ node: vg, ph: rand() * Math.PI * 2 });
    }

    // 4. Soft sunlit forest mist halo + 12 Dancing Warm-Gold & Lime Fireflies!
    const mist = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xd8f59a,
        transparent: true,
        opacity: 0.3,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    mist.scale.set(5.8, 4.0, 1);
    mist.position.set(0, hSpan * 0.48, -2.5);
    group.add(mist);
    pulsingGlows.push({ sprite: mist, baseOp: 0.28, ph: rand() * 6 });

    for (let f = 0; f < 12; f++) {
      const ff = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: f % 3 === 0 ? 0xc4ff9e : 0xffe68a,
          transparent: true,
          opacity: 0.94,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const sz = 0.24 + rand() * 0.18;
      ff.scale.set(sz, sz, 1);
      const bx = (rand() - 0.5) * 4.6;
      const by = 0.5 + rand() * Math.max(1.4, hSpan - 1.0);
      const bz = -1.0 - rand() * 1.9;
      ff.position.set(bx, by, bz);
      group.add(ff);
      fireflies.push({ sprite: ff, bx, by, bz, ph: rand() * Math.PI * 2, spd: 0.9 + rand() * 0.8 });
    }
  } else if (spellId === 'mushroom') {
    // 1. Soft emerald-jade mossy floor + glowing dew lily puddle
    const puddle = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.72, 0.1, 16), mats.cavernPool);
    puddle.scale.set(1.28, 1, 0.68);
    puddle.position.set(0.3, 0.06, -2.0);
    group.add(puddle);

    for (const [lx, lz] of [[-0.4, -1.8], [0.75, -2.1], [0.15, -2.3]]) {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 8), mats.lilyPad);
      pad.position.set(lx, 0.13, lz);
      group.add(pad);
    }

    // 2. Layered Storybook Glowing Umbrella Mushrooms (jade + warm honey-amber!)
    for (let i = 0; i < 9; i++) {
      const mx = (rand() - 0.5) * 4.4;
      const mz = -1.3 - rand() * 1.9;
      const tall = 0.52 + rand() * 1.15;
      const capR = 0.26 + rand() * 0.36;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(capR * 0.18, capR * 0.28, tall, 6), mats.mushroomStem);
      stem.position.set(mx, tall * 0.5, mz);
      stem.rotation.z = (rand() - 0.5) * 0.18;

      const capMat = i % 3 === 0 ? mats.mushroomCapAmber : mats.mushroomCapJade;
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(capR, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.56),
        capMat
      );
      cap.position.set(mx, tall, mz);
      group.add(stem, cap);

      for (let s = 0; s < 3; s++) {
        const a = s * 2.1 + i;
        const spot = new THREE.Mesh(new THREE.SphereGeometry(capR * 0.14, 5, 5), mats.mushroomSpot);
        spot.position.set(mx + Math.cos(a) * capR * 0.58, tall + capR * 0.42, mz + Math.sin(a) * capR * 0.58);
        group.add(spot);
      }
    }

    // 3. Ceiling glowing hanging spore tendrils
    for (let v = 0; v < 5; v++) {
      const vx = -1.9 + v * 0.95;
      const vLen = Math.min(hSpan * 0.48, 0.9 + rand() * 0.95);
      const vg = new THREE.Group();
      vg.position.set(vx, hSpan - 0.05, -1.1 - (v % 2) * 0.8);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.015, vLen, 5), mats.cavernMossBright);
      cord.position.y = -vLen * 0.5;
      const pod = new THREE.Mesh(new THREE.SphereGeometry(0.12, 7, 7), mats.mushroomCapJade);
      pod.position.y = -vLen;
      vg.add(cord, pod);
      group.add(vg);
      swayingVines.push({ node: vg, ph: rand() * 6 });
    }

    // 4. Seafoam spore aura + 11 rising luminescent spore fireflies
    const mist = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0x82f0cc,
        transparent: true,
        opacity: 0.3,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    mist.scale.set(5.6, 4.0, 1);
    mist.position.set(0, hSpan * 0.48, -2.5);
    group.add(mist);
    pulsingGlows.push({ sprite: mist, baseOp: 0.28, ph: rand() * 6 });

    for (let f = 0; f < 11; f++) {
      const ff = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: f % 3 === 0 ? 0xffe49c : 0x8cf4d6,
          transparent: true,
          opacity: 0.94,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const sz = 0.24 + rand() * 0.16;
      ff.scale.set(sz, sz, 1);
      const bx = (rand() - 0.5) * 4.4;
      const by = 0.45 + rand() * Math.max(1.4, hSpan - 1.0);
      const bz = -1.0 - rand() * 1.9;
      ff.position.set(bx, by, bz);
      group.add(ff);
      fireflies.push({ sprite: ff, bx, by, bz, ph: rand() * Math.PI * 2, spd: 0.8 + rand() * 0.7 });
    }
  } else {
    // 'crystal' (星晶泉流咒): Ice-blue crystal garden + shimmering mini waterfall curtain + ceiling icicles!
    for (let i = 0; i < 9; i++) {
      const cx = (rand() - 0.5) * 4.4;
      const cz = -1.35 - rand() * 1.85;
      const h = 0.65 + rand() * 1.28;
      const r = 0.13 + rand() * 0.14;
      const spire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, r, h, 6),
        i % 3 === 0 ? mats.crystalWhite : mats.crystalIce
      );
      spire.position.set(cx, h * 0.45, cz);
      spire.rotation.z = (rand() - 0.5) * 0.48;
      spire.rotation.x = (rand() - 0.5) * 0.25;
      group.add(spire);
    }

    // Hanging ceiling crystal icicles
    for (let i = 0; i < 6; i++) {
      const cx = -1.9 + i * 0.76 + (rand() - 0.5) * 0.25;
      const h = 0.55 + rand() * 0.8;
      const icicle = new THREE.Mesh(
        new THREE.ConeGeometry(0.11 + rand() * 0.06, h, 5),
        i % 2 === 0 ? mats.crystalIce : mats.crystalWhite
      );
      icicle.rotation.x = Math.PI;
      icicle.position.set(cx, hSpan - h * 0.45, -1.1 - (i % 3) * 0.7);
      group.add(icicle);
    }

    // Shimmering mini cerulean waterfall veil along back wall!
    const fallMat = new THREE.MeshStandardMaterial({
      color: 0x8ef2ff,
      emissive: 0x45c8e8,
      emissiveIntensity: 0.9,
      roughness: 0.25,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
    });
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(1.15, hSpan * 0.92), fallMat);
    fall.position.set((rand() - 0.5) * 1.4, hSpan * 0.46, -3.7);
    group.add(fall);

    const pool = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.8, 0.12, 16), mats.riverWater);
    pool.scale.set(1.25, 1, 0.65);
    pool.position.set(fall.position.x, 0.06, -2.35);
    group.add(pool);

    const mist = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0x8ef2ff,
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    mist.scale.set(5.6, 4.0, 1);
    mist.position.set(0, hSpan * 0.48, -2.5);
    group.add(mist);
    pulsingGlows.push({ sprite: mist, baseOp: 0.3, ph: rand() * 6 });

    for (let f = 0; f < 11; f++) {
      const ff = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: f % 3 === 0 ? 0xe8fbff : 0x7ef0ff,
          transparent: true,
          opacity: 0.94,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const sz = 0.24 + rand() * 0.16;
      ff.scale.set(sz, sz, 1);
      const bx = (rand() - 0.5) * 4.4;
      const by = 0.5 + rand() * Math.max(1.4, hSpan - 1.1);
      const bz = -1.0 - rand() * 1.9;
      ff.position.set(bx, by, bz);
      group.add(ff);
      fireflies.push({ sprite: ff, bx, by, bz, ph: rand() * Math.PI * 2, spd: 1.0 + rand() * 0.9 });
    }
  }

  group.userData.update = (elapsed) => {
    for (const v of swayingVines) {
      v.node.rotation.z = Math.sin(elapsed * 1.25 + v.ph) * 0.06;
    }
    for (const g of pulsingGlows) {
      g.sprite.material.opacity = g.baseOp * (0.82 + 0.22 * Math.sin(elapsed * 1.7 + g.ph));
    }
    for (const f of fireflies) {
      f.sprite.position.set(
        f.bx + Math.sin(elapsed * f.spd + f.ph) * 0.48,
        f.by + Math.cos(elapsed * (f.spd * 0.85) + f.ph) * 0.34,
        f.bz + Math.sin(elapsed * 0.7 + f.ph) * 0.25
      );
      f.sprite.material.opacity = 0.55 + 0.45 * Math.sin(elapsed * 3.4 + f.ph);
    }
  };

  return group;
}

/**
 * Sparkling fairy stardust pool emitted whenever the player swipes/casts the Magic Wand!
 */
export function createWandSparklePool(root, glowTex) {
  const pool = [];
  for (let i = 0; i < 64; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffe89c,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sp.visible = false;
    root.add(sp);
    pool.push({ sprite: sp, vel: new THREE.Vector3(), life: 0, maxLife: 0.9, baseSize: 0.38 });
  }
  let cur = 0;

  function spawn(wx, wy, spellId = 'forest', count = 12) {
    const palette =
      spellId === 'forest'
        ? [0xffe88c, 0xa8f59c, 0xfff6d2]
        : spellId === 'mushroom'
        ? [0x8cf4d6, 0xffe298, 0xbefae2]
        : [0x8ef2ff, 0xe8fbff, 0xffe69c];
    for (let i = 0; i < count; i++) {
      const p = pool[cur % pool.length];
      cur += 1;
      p.sprite.material.color.setHex(palette[i % palette.length]);
      p.sprite.position.set(wx + (Math.random() - 0.5) * 2.0, wy + (Math.random() - 0.5) * 1.4, 0.45);
      p.vel.set((Math.random() - 0.5) * 2.8, 0.8 + Math.random() * 2.4, (Math.random() - 0.5) * 1.2);
      p.life = 0.65 + Math.random() * 0.5;
      p.maxLife = p.life;
      p.baseSize = 0.32 + Math.random() * 0.28;
      p.sprite.visible = true;
    }
  }

  function update(dt) {
    for (const p of pool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.sprite.visible = false;
        continue;
      }
      const k = p.life / p.maxLife;
      p.sprite.position.addScaledVector(p.vel, dt);
      p.vel.multiplyScalar(0.96);
      p.sprite.material.opacity = Math.sin(k * Math.PI);
      const sz = p.baseSize * (0.6 + 0.6 * k);
      p.sprite.scale.set(sz, sz, 1);
    }
  }

  return { spawn, update };
}
