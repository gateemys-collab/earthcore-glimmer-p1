import * as THREE from 'three';
import { LAYER_Y, SHAFT_POS } from '../config.js';

function setShadows(obj, cast = true, receive = true) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
  return obj;
}

function createHangingLantern(mats, withPointLight = false, lightIntensity = 4.2, lightDistance = 12) {
  const pivot = new THREE.Group();

  // Suspension cord
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 6), mats.rope);
  cord.position.y = -0.21;
  pivot.add(cord);

  // Brass cap
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 6), mats.ironDark);
  cap.position.y = -0.45;
  pivot.add(cap);

  // Warm glowing paper/glass lantern core
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.28, 6), mats.lanternGlow);
  core.position.y = -0.66;
  pivot.add(core);

  // Subtle brass frame ring
  const bottom = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.06, 6), mats.ironDark);
  bottom.position.y = -0.82;
  pivot.add(bottom);

  if (withPointLight) {
    const light = new THREE.PointLight(0xffbe6b, lightIntensity, lightDistance, 1.55);
    light.position.set(0, -0.75, 0);
    pivot.add(light);
    pivot.userData.light = light;
    pivot.userData.baseIntensity = lightIntensity;
  }

  return pivot;
}

function createCrate(mats, filled = false) {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.52, 0.62), mats.woodPale);
  base.position.y = 0.26;
  group.add(base);

  // Corner wooden posts & trim slats
  const frameMat = mats.woodDark;
  const slatGeo = new THREE.BoxGeometry(0.8, 0.07, 0.06);
  for (const zSign of [-1, 1]) {
    for (const yOff of [0.1, 0.45]) {
      const slat = new THREE.Mesh(slatGeo, frameMat);
      slat.position.set(0, yOff, zSign * 0.3);
      group.add(slat);
    }
  }

  if (filled) {
    // Overflowing glowing mushrooms & an amber sap bottle
    const shroomPositions = [
      [-0.18, 0.56, 0.05, 0.19, true],
      [0.06, 0.6, -0.06, 0.22, false],
      [0.21, 0.55, 0.11, 0.16, true],
      [-0.04, 0.56, 0.14, 0.15, false],
    ];
    for (const [x, y, z, r, isJade] of shroomPositions) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.24, r * 0.32, r * 1.1, 6), mats.mushroomStem);
      stem.position.set(x, y - r * 0.35, z);
      group.add(stem);

      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(r, r * 0.72, 7),
        isJade ? mats.mushroomCapJade : mats.mushroomCapAmber
      );
      cap.position.set(x, y + r * 0.15, z);
      group.add(cap);
    }

    // Small glowing amber sap bottle tucked in corner
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.26, 7), mats.amberGlass);
    jar.position.set(-0.22, 0.6, -0.14);
    group.add(jar);
  }

  return group;
}

/**
 * Builds the central vertical shaft spanning 0F (y=0) and -1F (y=-45),
 * with head frame, rotating pulley wheels, cables, swaying warm lanterns,
 * and open wooden elevator platform with dynamic empty/full crates.
 */
export function createCentralShaft(mats) {
  const root = new THREE.Group();
  root.position.set(SHAFT_POS.x, 0, SHAFT_POS.z);

  const surfaceHead = new THREE.Group();
  const cavernBase = new THREE.Group();
  cavernBase.position.y = LAYER_Y['-1'];

  // ---------- 0F SURFACE HEADFRAME ----------
  // Hollow stone masonry curb framing an open central vertical shaft mouth
  const curbOuter = [
    [0, -1.96, 4.1, 0.42, 0.56],
    [0, 1.96, 4.1, 0.42, 0.56],
    [-1.96, 0, 0.56, 0.42, 3.4],
    [1.96, 0, 0.56, 0.42, 3.4],
  ];
  for (const [cx, cz, w, h, d] of curbOuter) {
    const stone = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.cobbleWarm);
    stone.position.set(cx, h * 0.5, cz);
    surfaceHead.add(stone);
  }

  // Deep recessed shaft opening (dark teal-slate pit directly visible when elevator descends!)
  const pitWallMat = new THREE.MeshStandardMaterial({
    color: 0x162925,
    roughness: 0.95,
  });
  const pitDepthMat = new THREE.MeshBasicMaterial({ color: 0x0d1d1a });
  const pitMouth = new THREE.Mesh(new THREE.PlaneGeometry(3.36, 3.36), pitDepthMat);
  pitMouth.rotation.x = -Math.PI / 2;
  pitMouth.position.y = 0.09;
  surfaceHead.add(pitMouth);

  // Subtle inner recessed timber shaft cribbing steps around pit edge for depth illusion
  for (const [yStep, inset, op] of [[0.34, 1.66, 0x2a3b36], [0.22, 1.56, 0x1d2e29], [0.14, 1.46, 0x13221f]]) {
    const ringMat = new THREE.MeshStandardMaterial({ color: op, roughness: 0.94 });
    const hBar = new THREE.BoxGeometry(inset * 2 + 0.14, 0.1, 0.14);
    const vBar = new THREE.BoxGeometry(0.14, 0.1, inset * 2 + 0.14);
    for (const zSign of [-1, 1]) {
      const m = new THREE.Mesh(hBar, ringMat);
      m.position.set(0, yStep, zSign * inset);
      surfaceHead.add(m);
    }
    for (const xSign of [-1, 1]) {
      const m = new THREE.Mesh(vBar, ringMat);
      m.position.set(xSign * inset, yStep, 0);
      surfaceHead.add(m);
    }
  }
  void pitWallMat;

  // Timber rim beams
  const rimBeamGeo = new THREE.BoxGeometry(3.85, 0.24, 0.26);
  for (const zOff of [-1.82, 1.82]) {
    const b = new THREE.Mesh(rimBeamGeo, mats.woodDark);
    b.position.set(0, 0.45, zOff);
    surfaceHead.add(b);
  }
  const sideBeamGeo = new THREE.BoxGeometry(0.26, 0.24, 3.85);
  for (const xOff of [-1.82, 1.82]) {
    const b = new THREE.Mesh(sideBeamGeo, mats.woodDark);
    b.position.set(xOff, 0.45, 0);
    surfaceHead.add(b);
  }

  // 4 slanted sturdy log support legs forming an A-frame tower
  const postPositions = [
    [-1.72, -1.52, -0.09, -0.08],
    [1.72, -1.52, 0.09, -0.08],
    [-1.72, 1.52, -0.09, 0.08],
    [1.72, 1.52, 0.09, 0.08],
  ];
  for (const [px, pz, rz, rx] of postPositions) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 5.2, 7), mats.woodWarm);
    post.position.set(px * 0.88, 2.75, pz * 0.88);
    post.rotation.z = rz;
    post.rotation.x = rx;
    surfaceHead.add(post);
  }

  // Cross-bracing horizontal beams at top
  const topBeamFront = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.24, 0.26), mats.woodDark);
  topBeamFront.position.set(0, 5.05, 1.15);
  surfaceHead.add(topBeamFront);

  const topBeamBack = topBeamFront.clone();
  topBeamBack.position.z = -1.15;
  surfaceHead.add(topBeamBack);

  for (const xOff of [-1.35, 1.35]) {
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 2.75), mats.woodDark);
    tie.position.set(xOff, 5.05, 0);
    surfaceHead.add(tie);
  }

  // Pitched cedar hoist roof protecting the pulley block
  const roofL = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.16, 3.25), mats.roofCedar);
  roofL.position.set(-0.98, 5.68, 0);
  roofL.rotation.z = 0.48;
  surfaceHead.add(roofL);

  const roofR = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.16, 3.25), mats.roofCedar);
  roofR.position.set(0.98, 5.68, 0);
  roofR.rotation.z = -0.48;
  surfaceHead.add(roofR);

  const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 3.4), mats.woodDark);
  ridgeBeam.position.set(0, 6.22, 0);
  surfaceHead.add(ridgeBeam);

  // Rotating dual pulley wheels + axle
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.9, 8), mats.ironDark);
  axle.rotation.z = Math.PI / 2;
  axle.position.set(0, 4.78, 0);
  surfaceHead.add(axle);

  const pulleys = [];
  for (const xOff of [-0.62, 0.62]) {
    const wheel = new THREE.Group();
    wheel.position.set(xOff, 4.78, 0);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.075, 6, 12), mats.brass);
    rim.rotation.y = Math.PI / 2;
    wheel.add(rim);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.16, 8), mats.woodDark);
    hub.rotation.z = Math.PI / 2;
    wheel.add(hub);

    for (let s = 0; s < 4; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.84, 0.07), mats.woodWarm);
      spoke.rotation.x = (s * Math.PI) / 4;
      wheel.add(spoke);
    }

    surfaceHead.add(wheel);
    pulleys.push(wheel);
  }

  // Swaying warm lanterns on 0F headframe
  const lanterns = [];
  const lantern0L = createHangingLantern(mats, true, 1.8, 8);
  lantern0L.position.set(-1.68, 4.6, 1.25);
  surfaceHead.add(lantern0L);
  lanterns.push({ node: lantern0L, phase: 0.0 });

  const lantern0R = createHangingLantern(mats, true, 1.8, 8);
  lantern0R.position.set(1.68, 4.6, 1.25);
  surfaceHead.add(lantern0R);
  lanterns.push({ node: lantern0R, phase: 1.7 });

  // ---------- -1F CAVERN SHAFT LANDING ----------
  const cavernApron = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 3.15, 0.38, 8), mats.cavernRockMid);
  cavernApron.position.y = 0.18;
  cavernApron.rotation.y = Math.PI / 8;
  cavernBase.add(cavernApron);

  // Wooden bumper deck at landing
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.16, 3.4), mats.woodDark);
  deck.position.y = 0.36;
  cavernBase.add(deck);

  // 4 tall timber guide columns reaching up into cavern ceiling
  for (const [cx, cz] of [[-1.65, -1.48], [1.65, -1.48], [-1.65, 1.48], [1.65, 1.48]]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 13.5, 7), mats.woodDark);
    col.position.set(cx, 7.0, cz);
    cavernBase.add(col);
  }

  // Crossbeams with hanging cavern warm lanterns (strong warm refuge focal point!)
  const cavernCross = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.24, 0.26), mats.woodWarm);
  cavernCross.position.set(0, 4.6, 1.48);
  cavernBase.add(cavernCross);

  const cavernCrossBack = cavernCross.clone();
  cavernCrossBack.position.z = -1.48;
  cavernBase.add(cavernCrossBack);

  const lantern1L = createHangingLantern(mats, true, 9.5, 19);
  lantern1L.position.set(-1.72, 4.5, 1.55);
  cavernBase.add(lantern1L);
  lanterns.push({ node: lantern1L, phase: 0.9 });

  const lantern1R = createHangingLantern(mats, true, 9.5, 19);
  lantern1R.position.set(1.72, 4.5, 1.55);
  cavernBase.add(lantern1R);
  lanterns.push({ node: lantern1R, phase: 2.5 });

  // Extra dockside crates & rope coil on -1F
  const dockCrate = createCrate(mats, true);
  dockCrate.position.set(2.45, 0.34, 1.25);
  dockCrate.rotation.y = -0.35;
  cavernBase.add(dockCrate);

  const dockCrate2 = createCrate(mats, false);
  dockCrate2.position.set(-2.5, 0.34, 1.15);
  dockCrate2.rotation.y = 0.42;
  cavernBase.add(dockCrate2);

  // ---------- DYNAMIC CABLES (stretch from 0F pulleys to elevator yoke) ----------
  const cableMat = mats.rope;
  const cableL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1, 5), cableMat);
  const cableR = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1, 5), cableMat);
  root.add(cableL, cableR);

  // ---------- WOODEN ELEVATOR PLATFORM ----------
  const elevator = new THREE.Group();
  elevator.position.y = 0.48;

  // Slatted wood platform base
  const plat = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.18, 2.25), mats.woodWarm);
  plat.position.y = 0.09;
  elevator.add(plat);

  // 4 corner railing posts
  for (const [rx, rz] of [[-1.16, -1.02], [1.16, -1.02], [-1.16, 1.02], [1.16, 1.02]]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.05, 0.11), mats.woodDark);
    p.position.set(rx, 0.62, rz);
    elevator.add(p);
  }

  // Side wooden railings (left, right, back — front stays open for loading!)
  for (const yRail of [0.55, 0.96]) {
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 2.08), mats.woodPale);
    railL.position.set(-1.16, yRail, 0);
    elevator.add(railL);

    const railR = railL.clone();
    railR.position.x = 1.16;
    elevator.add(railR);

    const railBack = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.09, 0.08), mats.woodPale);
    railBack.position.set(0, yRail, -1.02);
    elevator.add(railBack);
  }

  // Overhead timber/iron hoisting yoke
  for (const xOff of [-1.16, 1.16]) {
    const riser = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.55, 0.12), mats.woodDark);
    riser.position.set(xOff, 1.65, 0);
    elevator.add(riser);
  }
  const yokeBar = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.18, 0.2), mats.ironDark);
  yokeBar.position.set(0, 2.42, 0);
  elevator.add(yokeBar);

  // Small warm lantern hanging inside the elevator yoke!
  const liftLantern = createHangingLantern(mats, true, 3.2, 9);
  liftLantern.scale.setScalar(0.75);
  liftLantern.position.set(0, 2.38, -0.55);
  elevator.add(liftLantern);
  lanterns.push({ node: liftLantern, phase: 3.3 });

  // Dynamic cargo crates (empty vs overflowing with glowing mushrooms)
  const emptyCargo = new THREE.Group();
  const ec1 = createCrate(mats, false);
  ec1.position.set(-0.46, 0.18, -0.18);
  ec1.rotation.y = 0.08;
  const ec2 = createCrate(mats, false);
  ec2.position.set(0.48, 0.18, 0.12);
  ec2.rotation.y = -0.16;
  emptyCargo.add(ec1, ec2);
  elevator.add(emptyCargo);

  const fullCargo = new THREE.Group();
  const fc1 = createCrate(mats, true);
  fc1.position.set(-0.46, 0.18, -0.18);
  fc1.rotation.y = 0.08;
  const fc2 = createCrate(mats, true);
  fc2.position.set(0.48, 0.18, 0.12);
  fc2.rotation.y = -0.16;
  fullCargo.add(fc1, fc2);
  fullCargo.visible = false;
  elevator.add(fullCargo);

  setShadows(surfaceHead, true, true);
  setShadows(cavernBase, true, true);
  setShadows(elevator, true, true);

  root.add(surfaceHead, cavernBase, elevator);

  let prevElevY = 0.48;

  return {
    root,
    surfaceHead,
    cavernBase,
    elevator,
    update(elapsed, dt, normalizedDepth, hasCargo) {
      const topY = 0.48;
      const bottomY = LAYER_Y['-1'] + 0.46;
      const targetY = THREE.MathUtils.lerp(topY, bottomY, normalizedDepth);
      const deltaY = targetY - prevElevY;
      prevElevY = targetY;

      elevator.position.y = targetY;

      // Update cable stretches from pulley height (4.78) to elevator yoke (targetY + 2.42)
      const pulleyY = 4.78;
      const yokeY = targetY + 2.42;
      const len = Math.max(0.2, pulleyY - yokeY);
      const midY = (pulleyY + yokeY) * 0.5;

      cableL.scale.set(1, len, 1);
      cableL.position.set(-0.62, midY, 0);
      cableR.scale.set(1, len, 1);
      cableR.position.set(0.62, midY, 0);

      // Spin pulleys proportional to vertical motion
      const spin = deltaY * 2.2;
      for (const p of pulleys) {
        p.rotation.x += spin;
      }

      // Toggle cargo crates
      emptyCargo.visible = !hasCargo;
      fullCargo.visible = hasCargo;

      // Gentle breeze sway & subtle lantern warmth breathing
      for (const l of lanterns) {
        l.node.rotation.z = Math.sin(elapsed * 1.45 + l.phase) * 0.065;
        l.node.rotation.x = Math.cos(elapsed * 1.15 + l.phase * 1.3) * 0.04;
        if (l.node.userData.light) {
          l.node.userData.light.intensity =
            l.node.userData.baseIntensity * (0.94 + 0.08 * Math.sin(elapsed * 3.1 + l.phase));
        }
      }
    },
  };
}
