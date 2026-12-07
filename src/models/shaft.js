import * as THREE from 'three';
import { LAYER_Y, SHAFT_POS } from '../config.js';

export const LADDER_POS = { x: SHAFT_POS.x - 1.65, z: SHAFT_POS.z + 1.22 };

function setShadows(obj, cast = true, receive = true) {
  obj.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = cast;
      c.receiveShadow = receive;
    }
  });
  return obj;
}

function createCrate(mats, glowing = false) {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 0.56), mats.woodWarm);
  box.position.y = 0.24;
  g.add(box);
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.6), mats.woodDark);
  band.position.y = 0.24;
  g.add(band);
  if (glowing) {
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.22, 6), mats.crystalIce);
    cap.position.set(0.08, 0.54, 0);
    g.add(cap);
    const shroom = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.16, 6), mats.mushroomCapJade);
    shroom.position.set(-0.12, 0.52, 0.06);
    g.add(shroom);
  }
  return g;
}

/**
 * Continuous Open-Front 3-Story Central Vertical Hub (y = +4.4 down to y = -27.0):
 * - Open timber frame spanning 0F -> -1F -> -2F (clear 360° visibility of every climber & lift!)
 * - Left flank: Continuous 36-rung Wooden Ladder for climbing Shroomkin & Beaver workers
 * - Center: Upgradable Winch Elevator Cage (Lv.1 Wood -> Lv.2 Glass Scenic -> Lv.3 Vine Glimmer)
 * - Right flank: Vertical Copper-Glass Water Pipe visibly pumping cerulean droplets from -2F up to -1F!
 */
export function createCentralShaft(mats) {
  const root = new THREE.Group();
  root.position.set(SHAFT_POS.x, 0, SHAFT_POS.z);

  const topY = LAYER_Y[0];      // 0
  const midY = LAYER_Y['-1'];   // -13.5
  const botY = LAYER_Y['-2'];   // -27.0
  const totalDepth = topY - botY; // 27.0

  // ---------- 1. CONTINUOUS 4-CORNER OPEN TIMBER SHAFT FRAME ----------
  const frameGroup = new THREE.Group();
  const postH = totalDepth + 4.3;
  const postGeo = new THREE.CylinderGeometry(0.13, 0.15, postH, 7);
  for (const [px, pz] of [[-1.65, -1.25], [1.65, -1.25], [-1.65, 1.25], [1.65, 1.25]]) {
    const post = new THREE.Mesh(postGeo, mats.woodDark);
    post.position.set(px, botY + postH * 0.5, pz);
    frameGroup.add(post);
  }

  // Horizontal timber tie-beams at every floor & mid-strata slab
  const braceYs = [0.05, -2.1, -6.5, -10.8, -13.45, -15.9, -20.2, -24.2, -26.95];
  for (const by of braceYs) {
    const beamB = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.2, 0.22), mats.woodWarm);
    beamB.position.set(0, by, -1.25);
    frameGroup.add(beamB);

    for (const sx of [-1.65, 1.65]) {
      const sideBeam = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 2.6), mats.woodWarm);
      sideBeam.position.set(sx, by, 0);
      frameGroup.add(sideBeam);
    }

    // Only place front header beams above each floor clearing (keep front completely open!)
    if (by === -2.1 || by === -15.9) {
      const frontHeader = new THREE.Mesh(new THREE.BoxGeometry(3.52, 0.24, 0.24), mats.woodWarm);
      frontHeader.position.set(0, by, 1.25);
      frameGroup.add(frontHeader);
    }
  }
  root.add(frameGroup);

  // ---------- 2. SURFACE WINCH PAVILION (0F HEADFRAME) ----------
  const pavilion = new THREE.Group();
  // Open stone rim curb around the 0F shaft pit
  const curbN = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.26, 0.55), mats.stoneLight);
  curbN.position.set(0, 0.13, -1.65);
  const curbS = curbN.clone();
  curbS.position.z = 1.65;
  const curbW = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.26, 3.85), mats.stoneLight);
  curbW.position.set(-2.0, 0.13, 0);
  const curbE = curbW.clone();
  curbE.position.x = 2.0;
  pavilion.add(curbN, curbS, curbW, curbE);

  // Pitched warm-cedar winch roof
  for (const side of [-1, 1]) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.16, 3.5), mats.roofCedar);
    roof.position.set(side * 1.05, 4.78, 0);
    roof.rotation.z = -side * 0.56;
    pavilion.add(roof);
  }
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 3.65), mats.woodDark);
  ridge.position.set(0, 5.42, 0);
  pavilion.add(ridge);

  // Spinning Winch Drum + Brass Gear Wheel
  const winchDrum = new THREE.Group();
  winchDrum.position.set(0, 3.68, 0);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 2.7, 10), mats.woodWarm);
  drum.rotation.z = Math.PI / 2;
  winchDrum.add(drum);
  const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.9, 10), mats.rope);
  coil.rotation.z = Math.PI / 2;
  winchDrum.add(coil);
  const gear = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.08, 6, 12), mats.brass);
  gear.rotation.y = Math.PI / 2;
  gear.position.x = 1.56;
  winchDrum.add(gear);
  pavilion.add(winchDrum);

  // Warm swaying headframe lanterns
  const swayLanterns = [];
  for (const [lx, lz, ph] of [[-1.78, 1.28, 0], [1.78, 1.28, 1.8]]) {
    const lan = new THREE.Group();
    lan.position.set(lx, 4.15, lz);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 5), mats.ironDark);
    cord.position.y = -0.22;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 7), mats.lanternGlow);
    bulb.position.y = -0.5;
    lan.add(cord, bulb);
    pavilion.add(lan);
    swayLanterns.push({ node: lan, ph });
  }
  root.add(pavilion);

  // Underground wooden landing aprons at -1F and -2F
  for (const ly of [midY, botY]) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 3.2), mats.woodDark);
    deck.position.set(0, ly + 0.08, 0.15);
    root.add(deck);

    const crateL = createCrate(mats, ly === botY);
    crateL.position.set(-2.35, ly + 0.16, 0.75);
    crateL.rotation.y = 0.32;
    root.add(crateL);

    const crateR = createCrate(mats, true);
    crateR.position.set(2.35, ly + 0.16, 0.75);
    crateR.rotation.y = -0.28;
    root.add(crateR);
  }

  // ---------- 3. CONTINUOUS 36-RUNG WOODEN LADDER (LEFT FLANK, 0F -> -2F) ----------
  const ladderGroup = new THREE.Group();
  ladderGroup.position.set(-1.65, 0, 1.15);
  const railH = totalDepth + 0.6;
  for (const rx of [-0.32, 0.32]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, railH, 6), mats.woodWarm);
    rail.position.set(rx, botY + railH * 0.5, 0);
    ladderGroup.add(rail);
  }
  const rungCount = 38;
  const rungGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.68, 5);
  rungGeo.rotateZ(Math.PI / 2);
  const rungInst = new THREE.InstancedMesh(rungGeo, mats.woodPale, rungCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < rungCount; i++) {
    const ry = botY + 0.45 + (i / (rungCount - 1)) * (totalDepth - 0.7);
    dummy.position.set(0, ry, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    rungInst.setMatrixAt(i, dummy.matrix);
  }
  ladderGroup.add(rungInst);
  root.add(ladderGroup);

  // ---------- 4. VERTICAL COPPER-GLASS WATER PIPE (-2F PUMP -> -1F IRRIGATION!) ----------
  const pipeGroup = new THREE.Group();
  const pipeX = 1.92;
  const pipeZ = -0.55;
  const pipeBotY = botY + 0.5;
  const pipeTopY = midY + 2.35;
  const pipeLen = pipeTopY - pipeBotY;

  const glassTube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, pipeLen, 8),
    mats.clearGlass
  );
  glassTube.position.set(pipeX, pipeBotY + pipeLen * 0.5, pipeZ);
  pipeGroup.add(glassTube);

  // Antique copper collar joints along the pipe
  for (let i = 0; i <= 5; i++) {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.22, 8), mats.copperPipe);
    collar.position.set(pipeX, pipeBotY + (i / 5) * pipeLen, pipeZ);
    pipeGroup.add(collar);
  }

  // Curved intake elbow on -2F (connecting right riverbank pump) & irrigation spout on -1F!
  const intakeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(pipeX + 4.2, botY + 1.1, pipeZ + 0.4),
    new THREE.Vector3(pipeX + 2.0, botY + 0.6, pipeZ + 0.15),
    new THREE.Vector3(pipeX, pipeBotY + 0.3, pipeZ),
  ]);
  const intakePipe = new THREE.Mesh(new THREE.TubeGeometry(intakeCurve, 12, 0.13, 7, false), mats.copperPipe);
  pipeGroup.add(intakePipe);

  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(pipeX, pipeTopY, pipeZ),
    new THREE.Vector3(pipeX + 1.2, pipeTopY + 0.45, pipeZ + 0.2),
    new THREE.Vector3(pipeX + 2.8, midY + 1.8, pipeZ + 0.4),
  ]);
  const spoutPipe = new THREE.Mesh(new THREE.TubeGeometry(spoutCurve, 10, 0.12, 7, false), mats.copperPipe);
  pipeGroup.add(spoutPipe);

  // Animated luminous cerulean water droplets rising inside the pipe & spraying onto -1F when active!
  const waterDrops = [];
  const dropGeo = new THREE.SphereGeometry(0.12, 7, 7);
  for (let i = 0; i < 14; i++) {
    const drop = new THREE.Mesh(dropGeo, mats.waterPulse);
    drop.visible = false;
    pipeGroup.add(drop);
    waterDrops.push({ mesh: drop, offset: i / 14 });
  }
  const sprayDrops = [];
  const sprayGeo = new THREE.SphereGeometry(0.08, 6, 6);
  for (let i = 0; i < 8; i++) {
    const sp = new THREE.Mesh(sprayGeo, mats.waterPulse);
    sp.visible = false;
    pipeGroup.add(sp);
    sprayDrops.push({ mesh: sp, offset: i / 8, spread: (i % 3 - 1) * 0.28 });
  }
  root.add(pipeGroup);

  // ---------- 5. UPGRADABLE WINCH ELEVATOR CAGE (Lv.1 -> Lv.2 -> Lv.3) ----------
  const elevatorGroup = new THREE.Group();
  elevatorGroup.position.set(0, topY + 0.16, 0);

  const plat = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.18, 1.95), mats.woodWarm);
  plat.position.y = 0.09;
  elevatorGroup.add(plat);

  for (const [rx, rz] of [[-1.08, -0.88], [1.08, -0.88], [-1.08, 0.88], [1.08, 0.88]]) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.05, 5), mats.woodDark);
    st.position.set(rx, 1.08, rz);
    elevatorGroup.add(st);
  }
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.14, 1.95), mats.woodDark);
  topBar.position.y = 2.12;
  elevatorGroup.add(topBar);

  // Lv.2 Glass Scenic Cabin panels
  const glassTier = new THREE.Group();
  const paneB = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.75, 0.05), mats.clearGlass);
  paneB.position.set(0, 1.12, -0.88);
  const paneL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.75, 1.75), mats.clearGlass);
  paneL.position.set(-1.08, 1.12, 0);
  const paneR = paneL.clone();
  paneR.position.x = 1.08;
  const brassTrim = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.1, 2.02), mats.brass);
  brassTrim.position.y = 2.2;
  const roofLamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 7), mats.lanternGlow);
  roofLamp.position.y = 1.96;
  glassTier.add(paneB, paneL, paneR, brassTrim, roofLamp);
  glassTier.visible = false;
  elevatorGroup.add(glassTier);

  // Lv.3 Glowing Vine & Crystal Crown
  const vineTier = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bud = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 6, 6),
      i % 2 === 0 ? mats.crystalIce : mats.lanternGlow
    );
    bud.position.set(Math.cos(a) * 1.15, 2.26, Math.sin(a) * 0.92);
    vineTier.add(bud);
  }
  vineTier.visible = false;
  elevatorGroup.add(vineTier);

  // Cargo crate & passenger mount inside elevator
  const cargoCrate = createCrate(mats, true);
  cargoCrate.position.set(-0.62, 0.18, -0.22);
  cargoCrate.scale.setScalar(0.85);
  elevatorGroup.add(cargoCrate);

  const passengerMount = new THREE.Group();
  passengerMount.position.set(0.35, 0.18, 0.1);
  elevatorGroup.add(passengerMount);
  root.add(elevatorGroup);

  // Dynamic steel/rope cables connecting 0F winch drum to elevator top
  const cableL = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1, 5), mats.rope);
  const cableR = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1, 5), mats.rope);
  root.add(cableL, cableR);

  // Clickable shaft hitbox spanning the center tower
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, totalDepth + 5.2, 3.0),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = botY + (totalDepth + 5.2) * 0.5;
  root.add(hitMesh);

  setShadows(root, true, true);
  root.traverse((c) => {
    if (c.isMesh) {
      c.userData.interactive = { kind: 'shaft' };
    }
  });

  let upgradeLevel = 1;
  let lastNormDepth = 0;

  function setUpgradeLevel(level) {
    upgradeLevel = Math.max(1, Math.min(3, level));
    glassTier.visible = upgradeLevel >= 2;
    vineTier.visible = upgradeLevel >= 3;
  }

  function update(elapsed, dt, normDepth, hasCargo, isWaterPumping) {
    const liftY = THREE.MathUtils.lerp(topY + 0.16, botY + 0.16, normDepth);
    elevatorGroup.position.y = liftY;
    cargoCrate.visible = hasCargo;

    const topAttach = 3.68;
    const botAttach = liftY + 2.15;
    const len = Math.max(0.2, topAttach - botAttach);
    cableL.scale.set(1, len, 1);
    cableR.scale.set(1, len, 1);
    cableL.position.set(-0.82, botAttach + len * 0.5, 0);
    cableR.position.set(0.82, botAttach + len * 0.5, 0);

    const vel = normDepth - lastNormDepth;
    winchDrum.rotation.x += vel * 30;
    lastNormDepth = normDepth;

    for (const l of swayLanterns) {
      l.node.rotation.z = Math.sin(elapsed * 1.6 + l.ph) * 0.06;
    }

    // Animate cerulean water droplets shooting UP the vertical copper-glass pipe when -2F pump is active!
    for (const d of waterDrops) {
      d.mesh.visible = isWaterPumping;
      if (isWaterPumping) {
        const t = (elapsed * 0.42 + d.offset) % 1;
        d.mesh.position.set(
          pipeX + Math.sin(t * 14) * 0.03,
          pipeBotY + t * pipeLen,
          pipeZ + Math.cos(t * 14) * 0.03
        );
        const sc = 0.78 + 0.28 * Math.sin(t * Math.PI);
        d.mesh.scale.setScalar(sc);
      }
    }
    for (const s of sprayDrops) {
      s.mesh.visible = isWaterPumping;
      if (isWaterPumping) {
        const t = (elapsed * 0.95 + s.offset) % 1;
        const sx = pipeX + 2.8 + t * 1.45;
        const sy = midY + 1.8 - t * t * 1.75;
        const sz = pipeZ + 0.4 + s.spread * t;
        s.mesh.position.set(sx, sy, sz);
        s.mesh.scale.setScalar(Math.max(0.2, 1 - t * 0.7));
      }
    }
  }

  return {
    root,
    passengerMount,
    setUpgradeLevel,
    update,
  };
}
