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

  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 6), mats.rope);
  cord.position.y = -0.21;
  pivot.add(cord);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 6), mats.ironDark);
  cap.position.y = -0.45;
  pivot.add(cap);

  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.28, 6), mats.lanternGlow);
  core.position.y = -0.66;
  pivot.add(core);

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

    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.26, 7), mats.amberGlass);
    jar.position.set(-0.22, 0.6, -0.14);
    group.add(jar);
  }

  return group;
}

/**
 * Builds a vertical rock-strata cutaway wall slab with organic facet displacement
 * and vertex colors transitioning from warm topsoil brown -> dark slate -> damp moss stone.
 */
function createStrataWall(mats, width, height, segW, segH, seedOffset = 0) {
  const geo = new THREE.PlaneGeometry(width, height, segW, segH);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cTop = new THREE.Color(0x6e533c); // Rich earth brown near 0F
  const cMid = new THREE.Color(0x414946); // Deep rock slate mid-shaft
  const cBot = new THREE.Color(0x28433c); // Damp moss rock near -1F
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = 1 - (y + height * 0.5) / height; // 0 at top, 1 at bottom

    // Faceted organic rock bulge
    const bulge =
      Math.sin(x * 1.15 + y * 0.42 + seedOffset) * 0.36 +
      Math.cos(y * 0.85 - x * 0.7 + seedOffset * 1.7) * 0.22;
    pos.setZ(i, bulge);

    if (t < 0.45) {
      tmp.copy(cTop).lerp(cMid, t / 0.45);
    } else {
      tmp.copy(cMid).lerp(cBot, (t - 0.45) / 0.55);
    }
    // Subtle per-vertex tonal variation
    const vJitter = 0.92 + 0.16 * Math.sin(x * 2.3 + y * 1.7 + seedOffset);
    colors[i * 3] = tmp.r * vJitter;
    colors[i * 3 + 1] = tmp.g * vJitter;
    colors[i * 3 + 2] = tmp.b * vJitter;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mats.shaftStrataVC);
  mesh.receiveShadow = true;
  return mesh;
}

function createShaftRootTendril(mats, points, radius = 0.14) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const segs = 20;
  const radSegs = 6;
  const geo = new THREE.TubeGeometry(curve, segs, radius, radSegs, false);
  const pos = geo.attributes.position;
  const ring = radSegs + 1;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const center = curve.getPointAt(t);
    const taper = 1.25 - 0.82 * t;
    for (let j = 0; j < ring; j++) {
      const idx = i * ring + j;
      pos.setXYZ(
        idx,
        center.x + (pos.getX(idx) - center.x) * taper,
        center.y + (pos.getY(idx) - center.y) * taper,
        center.z + (pos.getZ(idx) - center.z) * taper
      );
    }
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mats.rootWood);
}

/**
 * Builds the central vertical shaft spanning 0F (y=0) through a real rock-strata
 * & timber-cribbed vertical tunnel (y=-1.5..-26.5) down to -1F (y=-32).
 */
export function createCentralShaft(mats) {
  const root = new THREE.Group();
  root.position.set(SHAFT_POS.x, 0, SHAFT_POS.z);

  const surfaceHead = new THREE.Group();
  const tunnelGroup = new THREE.Group();
  const cavernBase = new THREE.Group();
  cavernBase.position.y = LAYER_Y['-1'];

  const lanterns = [];
  const tunnelLights = [];

  // ---------- 0F SURFACE HEADFRAME ----------
  // Hollow stone masonry curb framing an open central vertical shaft mouth
  const curbOuter = [
    [0, -1.96, 4.15, 0.44, 0.56],
    [0, 1.96, 4.15, 0.44, 0.56],
    [-1.96, 0, 0.56, 0.44, 3.45],
    [1.96, 0, 0.56, 0.44, 3.45],
  ];
  for (const [cx, cz, w, h, d] of curbOuter) {
    const stone = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.cobbleWarm);
    stone.position.set(cx, h * 0.5, cz);
    surfaceHead.add(stone);
  }

  // Timber rim beams around the open shaft mouth
  const rimBeamGeo = new THREE.BoxGeometry(3.9, 0.24, 0.26);
  for (const zOff of [-1.82, 1.82]) {
    const b = new THREE.Mesh(rimBeamGeo, mats.woodDark);
    b.position.set(0, 0.46, zOff);
    surfaceHead.add(b);
  }
  const sideBeamGeo = new THREE.BoxGeometry(0.26, 0.24, 3.9);
  for (const xOff of [-1.82, 1.82]) {
    const b = new THREE.Mesh(sideBeamGeo, mats.woodDark);
    b.position.set(xOff, 0.46, 0);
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

  // Layered pitched cedar hoist roof (dual-tone plank strips for handcrafted detail)
  for (const side of [-1, 1]) {
    const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.16, 3.28), mats.roofCedar);
    roofSlab.position.set(side * 0.98, 5.68, 0);
    roofSlab.rotation.z = -side * 0.48;
    surfaceHead.add(roofSlab);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 3.32), mats.roofCedarLight);
    trim.position.set(side * 0.62, 5.93, 0);
    trim.rotation.z = -side * 0.48;
    surfaceHead.add(trim);
  }

  const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 3.45), mats.woodDark);
  ridgeBeam.position.set(0, 6.24, 0);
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

  const lantern0L = createHangingLantern(mats, false);
  lantern0L.position.set(-1.68, 4.6, 1.25);
  surfaceHead.add(lantern0L);
  lanterns.push({ node: lantern0L, phase: 0.0 });

  const lantern0R = createHangingLantern(mats, false);
  lantern0R.position.set(1.68, 4.6, 1.25);
  surfaceHead.add(lantern0R);
  lanterns.push({ node: lantern0R, phase: 1.7 });

  // ---------- REAL VERTICAL ROCK-STRATA SHAFT TUNNEL (y = -1.5 .. -21.5) ----------
  // Compact 3-sided rock-earth cutaway shaft (back, left, right) open toward +Z camera.
  // Ends cleanly at y = -21.5 (10.5 units above -1F floor) so the vertical descent glides
  // right past lit rock strata, timber cribbing & roots, then opens into the wide -1F cavern vault!
  const tunnelH = 20.0;
  const tunnelMidY = -11.5;
  const halfSpan = 2.35;

  const backWall = createStrataWall(mats, halfSpan * 2.15, tunnelH, 7, 15, 0.5);
  backWall.position.set(0, tunnelMidY, -halfSpan);
  tunnelGroup.add(backWall);

  const leftWall = createStrataWall(mats, halfSpan * 1.95, tunnelH, 6, 15, 2.2);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-halfSpan, tunnelMidY, -0.25);
  tunnelGroup.add(leftWall);

  const rightWall = createStrataWall(mats, halfSpan * 1.95, tunnelH, 6, 15, 4.1);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(halfSpan, tunnelMidY, -0.25);
  tunnelGroup.add(rightWall);

  // 4 full-length vertical timber guide rails running from 0F all the way to -1F!
  const fullHeight = Math.abs(LAYER_Y['-1']) - 0.5;
  for (const [gx, gz] of [[-1.65, -1.48], [1.65, -1.48], [-1.65, 1.48], [1.65, 1.48]]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, fullHeight, 6), mats.woodDark);
    rail.position.set(gx, -fullHeight * 0.5, gz);
    tunnelGroup.add(rail);
  }

  // Reinforced horizontal timber cribbing rings + corner knee braces every 4.5 units
  const ringHeights = [-3.5, -8.0, -12.5, -17.0, -21.2];
  for (const ry of ringHeights) {
    const beamBack = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.28, 0.28), mats.woodWarm);
    beamBack.position.set(0, ry, -2.0);
    tunnelGroup.add(beamBack);

    const beamFront = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.22, 0.22), mats.woodDark);
    beamFront.position.set(0, ry, 1.52);
    tunnelGroup.add(beamFront);

    for (const sx of [-1, 1]) {
      const sideBeam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 4.0), mats.woodWarm);
      sideBeam.position.set(sx * 2.0, ry, -0.22);
      tunnelGroup.add(sideBeam);

      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.15, 0.15), mats.woodDark);
      brace.position.set(sx * 1.75, ry - 0.5, -1.85);
      brace.rotation.z = sx * 0.65;
      tunnelGroup.add(brace);
    }
  }

  // Slender organic tree roots dangling down the rock shaft walls!
  const shaftRoots = [
    [[-1.95, -1.8, -1.5], [-2.15, -6.2, -1.0], [-1.85, -11.5, -1.6], [-2.05, -17.5, -1.1]],
    [[1.95, -2.4, -1.1], [2.1, -7.8, -1.6], [1.8, -13.2, -1.3], [2.05, -19.2, -0.8]],
    [[-0.75, -4.5, -2.1], [-1.15, -10.8, -1.9], [-0.55, -16.8, -2.05], [-0.95, -21.4, -1.7]],
    [[0.95, -7.2, -2.05], [1.35, -13.4, -1.85], [0.85, -18.8, -2.0], [1.2, -21.8, -1.5]],
  ];
  for (const pts of shaftRoots) {
    tunnelGroup.add(createShaftRootTendril(mats, pts, 0.14));
  }

  // 3 warm amber hanging lanterns spaced down the vertical rock shaft (2 shared warm lights = zero shader hitch!)
  const shaftLanternSpecs = [
    [-1.75, -6.4, 1.32, 1.1, true],
    [1.75, -12.6, -1.35, 2.7, true],
    [-1.75, -18.6, 1.32, 4.2, false],
  ];
  for (const [lx, ly, lz, ph, hasLight] of shaftLanternSpecs) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.1), mats.woodDark);
    bracket.position.set(lx > 0 ? lx + 0.18 : lx - 0.18, ly, lz);
    tunnelGroup.add(bracket);

    const lan = createHangingLantern(mats, hasLight, 11.5, 18);
    lan.position.set(lx, ly, lz);
    tunnelGroup.add(lan);
    lanterns.push({ node: lan, phase: ph });
    if (lan.userData.light) tunnelLights.push({ light: lan.userData.light, base: 11.5 });
  }

  // ---------- -1F CAVERN SHAFT LANDING ----------
  const cavernApron = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 3.15, 0.38, 8), mats.cavernRockMid);
  cavernApron.position.y = 0.18;
  cavernApron.rotation.y = Math.PI / 8;
  cavernBase.add(cavernApron);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.16, 3.4), mats.woodDark);
  deck.position.y = 0.36;
  cavernBase.add(deck);

  const cavernCross = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.24, 0.26), mats.woodWarm);
  cavernCross.position.set(0, 4.6, 1.48);
  cavernBase.add(cavernCross);

  const cavernCrossBack = cavernCross.clone();
  cavernCrossBack.position.z = -1.48;
  cavernBase.add(cavernCrossBack);

  const lantern1L = createHangingLantern(mats, false);
  lantern1L.position.set(-1.72, 4.5, 1.55);
  cavernBase.add(lantern1L);
  lanterns.push({ node: lantern1L, phase: 0.9 });

  const lantern1R = createHangingLantern(mats, false);
  lantern1R.position.set(1.72, 4.5, 1.55);
  cavernBase.add(lantern1R);
  lanterns.push({ node: lantern1R, phase: 2.5 });

  // Single warm central landing light illuminating the whole -1F shaft hub
  const hubLight = new THREE.PointLight(0xffbe6b, 12.5, 22, 1.45);
  hubLight.position.set(0, 3.9, 1.65);
  cavernBase.add(hubLight);

  const dockCrate = createCrate(mats, true);
  dockCrate.position.set(2.45, 0.34, 1.25);
  dockCrate.rotation.y = -0.35;
  cavernBase.add(dockCrate);

  const dockCrate2 = createCrate(mats, false);
  dockCrate2.position.set(-2.5, 0.34, 1.15);
  dockCrate2.rotation.y = 0.42;
  cavernBase.add(dockCrate2);

  // ---------- DYNAMIC CABLES ----------
  const cableL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1, 5), mats.rope);
  const cableR = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1, 5), mats.rope);
  root.add(cableL, cableR);

  // ---------- WOODEN ELEVATOR PLATFORM ----------
  const elevator = new THREE.Group();
  elevator.position.y = 0.48;

  const plat = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.18, 2.25), mats.woodWarm);
  plat.position.y = 0.09;
  elevator.add(plat);

  for (const [rx, rz] of [[-1.16, -1.02], [1.16, -1.02], [-1.16, 1.02], [1.16, 1.02]]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.05, 0.11), mats.woodDark);
    p.position.set(rx, 0.62, rz);
    elevator.add(p);
  }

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

  for (const xOff of [-1.16, 1.16]) {
    const riser = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.55, 0.12), mats.woodDark);
    riser.position.set(xOff, 1.65, 0);
    elevator.add(riser);
  }
  const yokeBar = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.18, 0.2), mats.ironDark);
  yokeBar.position.set(0, 2.42, 0);
  elevator.add(yokeBar);

  const liftLantern = createHangingLantern(mats, false);
  liftLantern.scale.setScalar(0.75);
  liftLantern.position.set(0, 2.38, -0.55);
  elevator.add(liftLantern);
  lanterns.push({ node: liftLantern, phase: 3.3 });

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

  root.add(surfaceHead, tunnelGroup, cavernBase, elevator);

  let prevElevY = 0.48;
  let tunnelLightsActive = false;

  return {
    root,
    surfaceHead,
    tunnelGroup,
    cavernBase,
    elevator,
    setTunnelLightsEnabled(enabled) {
      tunnelLightsActive = enabled;
      for (const item of tunnelLights) {
        item.light.intensity = enabled ? item.base : 0;
      }
    },
    update(elapsed, dt, normalizedDepth, hasCargo) {
      const topY = 0.48;
      const bottomY = LAYER_Y['-1'] + 0.46;
      const targetY = THREE.MathUtils.lerp(topY, bottomY, normalizedDepth);
      const deltaY = targetY - prevElevY;
      prevElevY = targetY;

      elevator.position.y = targetY;

      const pulleyY = 4.78;
      const yokeY = targetY + 2.42;
      const len = Math.max(0.2, pulleyY - yokeY);
      const midY = (pulleyY + yokeY) * 0.5;

      cableL.scale.set(1, len, 1);
      cableL.position.set(-0.62, midY, 0);
      cableR.scale.set(1, len, 1);
      cableR.position.set(0.62, midY, 0);

      const spin = deltaY * 2.2;
      for (const p of pulleys) {
        p.rotation.x += spin;
      }

      emptyCargo.visible = !hasCargo;
      fullCargo.visible = hasCargo;

      for (const l of lanterns) {
        l.node.rotation.z = Math.sin(elapsed * 1.45 + l.phase) * 0.065;
        l.node.rotation.x = Math.cos(elapsed * 1.15 + l.phase * 1.3) * 0.04;
        if (l.node.userData.light) {
          const base = tunnelLightsActive ? l.node.userData.baseIntensity : 0;
          l.node.userData.light.intensity = base * (0.94 + 0.08 * Math.sin(elapsed * 3.1 + l.phase));
        }
      }
    },
  };
}
