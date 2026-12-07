import * as THREE from 'three';
import { createMossHollow, createMushroomBed, createRootCollector } from './cavern.js';
import { createCrystalVeinMine, createWaterwheelPump } from './diorama.js';

function setShadows(obj, cast = true, receive = true) {
  obj.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = cast;
      c.receiveShadow = receive;
    }
  });
  return obj;
}

/**
 * Adds cozy architectural side props based on `variant` so even placing 2 of the same
 * facility creates a lively Studio Ghibli village street with ZERO clone fatigue!
 */
function attachVariantDecor(root, mats, variant = 0) {
  const v = Math.abs(variant || 0) % 4;
  if (v === 0) {
    // Cozy stacked firewood & glowing mini lantern post on the right
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 5), mats.woodDark);
    post.position.set(1.22, 0.45, 0.32);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 7), mats.lanternGlow);
    bulb.position.set(1.22, 0.94, 0.32);
    root.add(post, bulb);
  } else if (v === 1) {
    // Wooden flower planter box bursting with cream/gold Ghibli blossoms on the left
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.32), mats.woodWarm);
    box.position.set(-1.18, 0.14, 0.34);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), mats.foliageSun);
    bush.scale.set(1.3, 0.72, 0.9);
    bush.position.set(-1.18, 0.32, 0.34);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), mats.flowerGold);
    fl.position.set(-1.05, 0.44, 0.42);
    const fl2 = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 6), mats.flowerCream);
    fl2.position.set(-1.28, 0.42, 0.38);
    root.add(box, bush, fl, fl2);
  } else if (v === 2) {
    // Tiny stone bench + glowing toadstool cluster
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.12, 0.28), mats.cobbleWarm);
    bench.position.set(1.16, 0.24, 0.3);
    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.24), mats.cobbleStone);
    leg1.position.set(0.94, 0.12, 0.3);
    const leg2 = leg1.clone();
    leg2.position.x = 1.38;
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.56),
      mats.mushroomCapAmber
    );
    cap.position.set(-1.12, 0.28, 0.28);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.26, 5), mats.mushroomStem);
    st.position.set(-1.12, 0.13, 0.28);
    root.add(bench, leg1, leg2, st, cap);
  } else {
    // Little wooden signpost & terracotta flower pot
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.24, 7), mats.terracottaPot);
    pot.position.set(1.18, 0.12, 0.34);
    const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), mats.cavernMossBright);
    leaf.position.set(1.18, 0.32, 0.34);
    const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.78, 5), mats.woodDark);
    signPost.position.set(-1.18, 0.39, 0.32);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.06), mats.woodPale);
    board.position.set(-1.18, 0.68, 0.32);
    board.rotation.z = 0.08;
    root.add(pot, leaf, signPost, board);
  }
}

/**
 * -1F NEW LANDMARK: 树根茶歇小栈 (Cozy Fairy Tea Nook under curved leaf awning with steaming cups!)
 */
function createTeaNook(mats, variant = 0) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.5, 0.18, 10), mats.cobbleWarm);
  base.position.y = 0.09;
  g.add(base);

  // 4 warm cedar corner posts
  for (const [px, pz] of [[-0.95, -0.58], [0.95, -0.58], [-0.95, 0.52], [0.95, 0.52]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 1.65, 6), mats.woodDark);
    p.position.set(px, 0.9, pz);
    g.add(p);
  }

  // Curved Ghibli striped or sage-terracotta pitched tea awning roof
  const roofMat = variant % 2 === 0 ? mats.roofTerracotta : mats.roofSage;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.68, 0.72, 6), roofMat);
  roof.scale.set(1.08, 1.0, 0.86);
  roof.position.y = 2.02;
  g.add(roof);

  // Serving tea counter + warm teapot + 2 tiny steaming cream cups
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.58, 0.44), mats.woodWarm);
  counter.position.set(0, 0.44, -0.18);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.09, 0.56), mats.woodPale);
  top.position.set(0, 0.76, -0.18);
  g.add(counter, top);

  const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 7), mats.terracottaPot);
  teapot.position.set(-0.22, 0.92, -0.16);
  const cup1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.048, 0.1, 6), mats.plasterWarm);
  cup1.position.set(0.18, 0.86, -0.12);
  const cup2 = cup1.clone();
  cup2.position.set(0.38, 0.86, -0.16);
  g.add(teapot, cup1, cup2);

  // Two cute stump stools in front
  for (const sx of [-0.42, 0.42]) {
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.34, 7), mats.bark);
    stool.position.set(sx, 0.28, 0.42);
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 7), mats.woodCutEnd);
    seat.position.set(sx, 0.46, 0.42);
    g.add(stool, seat);
  }

  // Hanging warm paper lanterns under the eaves!
  const lanterns = [];
  for (const lx of [-0.74, 0.74]) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 7), mats.lanternGlow);
    l.scale.set(0.85, 1.15, 0.85);
    l.position.set(lx, 1.54, 0.52);
    g.add(l);
    lanterns.push(l);
  }

  // Rising tiny steam puffs from the teapot
  const puffs = [];
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xfff8e8, transparent: true, opacity: 0.45 })
    );
    puff.position.set(-0.22, 1.1 + i * 0.22, -0.16);
    g.add(puff);
    puffs.push({ mesh: puff, off: i / 3 });
  }

  g.userData.update = (elapsed) => {
    for (const p of puffs) {
      const t = (elapsed * 0.55 + p.off) % 1;
      p.mesh.position.y = 1.05 + t * 0.65;
      p.mesh.position.x = -0.22 + Math.sin(elapsed * 2 + p.off * 6) * 0.07;
      p.mesh.scale.setScalar(0.6 + t * 0.9);
      p.mesh.material.opacity = (1 - t) * 0.48;
    }
    for (let i = 0; i < lanterns.length; i++) {
      lanterns[i].position.x = (i === 0 ? -0.74 : 0.74) + Math.sin(elapsed * 1.8 + i) * 0.03;
    }
  };

  return setShadows(g);
}

/**
 * -2F BRAND NEW UNIQUE MODEL: 螺旋蜗牛生态园 (Giant Sculpted Mossy Spiral Shell Pavilion + Dew Fountain!)
 * Completely distinct from -1F moss_hollow!
 */
function createSnailPavilion(mats, variant = 0) {
  const g = new THREE.Group();

  // Soft mossy garden stone base with miniature glowing dew pond
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.62, 0.2, 12), mats.cavernMoss);
  base.position.y = 0.1;
  g.add(base);

  const pond = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.07, 12), mats.cavernPool);
  pond.position.set(0.68, 0.21, 0.32);
  g.add(pond);

  // Sculpted Giant Spiral Snail-Shell Pavilion (warm terracotta-cedar or glowing jade-cream shell!)
  const shellMat = variant % 2 === 0 ? mats.roofCedarLight : mats.roofSageLight;
  const mainShell = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), shellMat);
  mainShell.scale.set(1.12, 1.02, 0.88);
  mainShell.position.set(-0.22, 0.98, -0.08);
  g.add(mainShell);

  // Coiled spiral rib rings wrapping the shell facade!
  const spiralA = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.14, 7, 14), mats.plasterWarm);
  spiralA.position.set(-0.22, 0.98, 0.66);
  const spiralB = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.1, 6, 12), mats.mushroomCapJade);
  spiralB.position.set(-0.22, 0.98, 0.74);
  g.add(spiralA, spiralB);

  // Cozy arched glowing sanctuary doorway
  const door = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.26, 5, 8), mats.windowGlow);
  door.position.set(0.32, 0.56, 0.56);
  g.add(door);

  // Tiny moss stone lantern next to the dew pond
  const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.42, 6), mats.cobbleStone);
  lBase.position.set(1.12, 0.38, -0.12);
  const lCore = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.18), mats.lanternGlow);
  lCore.position.set(1.12, 0.68, -0.12);
  const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.16, 6), mats.cavernMossBright);
  lCap.position.set(1.12, 0.86, -0.12);
  g.add(lBase, lCore, lCap);

  return setShadows(g);
}

/**
 * -2F NEW LANDMARK: 萤火观测树塔 (Slender Spiral Wooden Firefly Observatory Tower + Brass Telescope!)
 */
function createFireflyObservatory(mats, variant = 0) {
  const g = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.24, 8), mats.cobbleWarm);
  plinth.position.y = 0.12;
  g.add(plinth);

  // Tapered timber lighthouse-style tower shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.72, 1.85, 8), mats.woodWarm);
  shaft.position.y = 1.12;
  g.add(shaft);

  // Glowing round observatory window mid-tower
  const win = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 10), mats.windowGlow);
  win.rotation.x = Math.PI / 2;
  win.position.set(0, 1.18, 0.55);
  g.add(win);

  // Wooden wrap-around balcony deck
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.82, 0.16, 10), mats.woodDark);
  deck.position.y = 2.04;
  g.add(deck);

  // Pointed fairy pagoda roof + glowing star-jar beacon at the pinnacle!
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(1.06, 0.88, 8),
    variant % 2 === 0 ? mats.roofSage : mats.roofCedar
  );
  roof.position.y = 2.98;
  g.add(roof);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.56, 5), mats.woodDark);
    post.position.set(Math.cos(a) * 0.72, 2.36, Math.sin(a) * 0.72);
    g.add(post);
  }

  // Rotating brass telescope + glowing firefly jar!
  const scopeGroup = new THREE.Group();
  scopeGroup.position.set(0.32, 2.34, 0.45);
  const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.68, 8), mats.brass);
  scope.rotation.z = -1.1;
  scopeGroup.add(scope);
  g.add(scopeGroup);

  const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 1), mats.lanternGlow);
  beacon.position.y = 2.42;
  g.add(beacon);

  g.userData.update = (elapsed) => {
    scopeGroup.rotation.y = Math.sin(elapsed * 0.65) * 0.55;
    beacon.rotation.y = elapsed * 0.9;
    beacon.position.y = 2.42 + Math.sin(elapsed * 2.4) * 0.06;
  };

  return setShadows(g);
}

/**
 * -3F NEW LANDMARK: 秘境晶泉浴亭 (Open-air Cedar & Cerulean Steaming Mineral Hot Spring Pavilion!)
 */
function createHotSpringPavilion(mats, variant = 0) {
  const g = new THREE.Group();

  // Natural mossy stone rim around a glowing warm-turquoise steaming mineral bath!
  const stoneRim = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.28, 7, 14), mats.cobbleStone);
  stoneRim.rotation.x = Math.PI / 2;
  stoneRim.scale.set(1.18, 0.82, 1.0);
  stoneRim.position.y = 0.24;
  g.add(stoneRim);

  const bathWater = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.16, 16), mats.riverWater);
  bathWater.scale.set(1.14, 1, 0.78);
  bathWater.position.y = 0.22;
  g.add(bathWater);

  // Open-air Japanese/Ghibli cedar roof on 4 slender posts
  for (const [px, pz] of [[-1.12, -0.64], [1.12, -0.64], [-1.12, 0.58], [1.12, 0.58]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 1.72, 6), mats.woodDark);
    p.position.set(px, 0.92, pz);
    g.add(p);
  }
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(1.92, 0.74, 4),
    variant % 2 === 0 ? mats.roofCedar : mats.roofSage
  );
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.18, 1.0, 0.85);
  roof.position.y = 2.12;
  g.add(roof);

  // Bamboo water spout pouring into the steaming pool + floating wooden bath bucket!
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.76, 6), mats.foliageMid);
  spout.position.set(-0.92, 0.74, -0.18);
  spout.rotation.z = -1.15;
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.45, 6), mats.waterPulse);
  stream.position.set(-0.62, 0.46, -0.18);
  g.add(spout, stream);

  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.16, 8), mats.woodPale);
  bucket.position.set(0.38, 0.34, 0.15);
  g.add(bucket);

  // Hanging warm cedar lanterns contrasting the cool cyan spring!
  for (const lx of [-0.9, 0.9]) {
    const lan = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.22), mats.lanternGlow);
    lan.position.set(lx, 1.54, 0.54);
    g.add(lan);
  }

  // Rising dreamy mineral steam clouds
  const steams = [];
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 7, 7),
      new THREE.MeshBasicMaterial({ color: 0xe6fbff, transparent: true, opacity: 0.34 })
    );
    g.add(s);
    steams.push({ mesh: s, off: i / 4, bx: -0.45 + i * 0.3 });
  }

  g.userData.update = (elapsed) => {
    bucket.position.y = 0.34 + Math.sin(elapsed * 2.1) * 0.03;
    bucket.rotation.z = Math.sin(elapsed * 1.5) * 0.08;
    for (const st of steams) {
      const t = (elapsed * 0.38 + st.off) % 1;
      st.mesh.position.set(st.bx + Math.sin(elapsed + st.off * 6) * 0.15, 0.4 + t * 1.15, 0);
      st.mesh.scale.setScalar(0.65 + t * 1.15);
      st.mesh.material.opacity = (1 - t) * 0.32;
    }
  };

  return setShadows(g);
}

/**
 * Factory creating 9 COMPLETELY DISTINCT, non-repetitive handcrafted buildings with
 * automatic `variant` visual diversity (scale, flip, cozy village props, roof hues)!
 */
export function createRichFacility3D(type, mats, variant = 0) {
  let m;
  switch (type) {
    case 'sap_tap':
      m = createRootCollector(mats);
      m.scale.setScalar(0.84);
      break;
    case 'moss_hollow':
      m = createMossHollow(mats);
      m.scale.setScalar(0.78);
      break;
    case 'tea_nook':
      m = createTeaNook(mats, variant);
      m.scale.setScalar(0.82);
      break;
    case 'mushroom_bed':
      m = createMushroomBed(mats);
      m.scale.setScalar(0.86);
      break;
    case 'snail_sanctuary':
      m = createSnailPavilion(mats, variant);
      m.scale.setScalar(0.84);
      break;
    case 'firefly_observatory':
      m = createFireflyObservatory(mats, variant);
      m.scale.setScalar(0.82);
      break;
    case 'crystal_rig':
      m = createCrystalVeinMine(mats);
      m.scale.setScalar(0.84);
      break;
    case 'waterwheel_pump':
      m = createWaterwheelPump(mats);
      m.scale.setScalar(0.84);
      break;
    case 'hotspring_pavilion':
      m = createHotSpringPavilion(mats, variant);
      m.scale.setScalar(0.82);
      break;
    default:
      m = createTeaNook(mats, variant);
      m.scale.setScalar(0.82);
  }

  // Wrap in a container so variant mirror/scale/props never clobber inner update() hooks
  const wrap = new THREE.Group();
  if (variant % 2 === 1 && type !== 'waterwheel_pump') {
    m.scale.x *= -1;
  }
  const gentleScale = 0.94 + (variant % 3) * 0.06;
  m.scale.multiplyScalar(gentleScale);
  wrap.add(m);
  attachVariantDecor(wrap, mats, variant);

  wrap.userData.update = (elapsed, dt) => {
    if (m.userData && m.userData.update) m.userData.update(elapsed, dt);
  };
  return wrap;
}
