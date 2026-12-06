import * as THREE from 'three';

/**
 * Sculpted athletic 3D rigs for VEX and KORA with metallic PBR armor,
 * contoured visors, glowing disc gauntlet, and an on-court Perfect-Throw timing ring.
 */
export function createCharacterRig(charId, teamColorHex) {
  const isKora = charId === 'kora';
  const primary = teamColorHex ?? (isKora ? 0xff2a6d : 0x00e5ff);
  const secondary = isKora ? 0x1e2438 : 0xeef7ff;
  const darkSuit = 0x141b2d;
  const skinCol = isKora ? 0xe5b293 : 0xd6a283;

  const matPrimary = new THREE.MeshStandardMaterial({
    color: primary, roughness: 0.22, metalness: 0.55,
    emissive: primary, emissiveIntensity: 0.35
  });
  const matSecondary = new THREE.MeshStandardMaterial({ color: secondary, roughness: 0.28, metalness: 0.45 });
  const matDark = new THREE.MeshStandardMaterial({ color: darkSuit, roughness: 0.48, metalness: 0.3 });
  const matSkin = new THREE.MeshStandardMaterial({ color: skinCol, roughness: 0.62, metalness: 0.05 });
  const matGlow = new THREE.MeshBasicMaterial({ color: primary });
  const matVisor = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const root = new THREE.Group();

  // Base team ring
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.76, 0.92, 32),
    new THREE.MeshBasicMaterial({ color: primary, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  root.add(ring);

  // On-court Perfect-Throw timing ring (flashes gold when holding right after catch!)
  const perfectRingMat = new THREE.MeshBasicMaterial({
    color: 0xffd166, side: THREE.DoubleSide, transparent: true, opacity: 0.0
  });
  const perfectRing = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.18, 32), perfectRingMat);
  perfectRing.rotation.x = -Math.PI / 2;
  perfectRing.position.y = 0.05;
  root.add(perfectRing);

  // Hips / Pelvis (sculpted tapered cylinder instead of box)
  const hips = new THREE.Group();
  hips.position.y = 0.98;
  root.add(hips);

  const pelvis = new THREE.Mesh(
    new THREE.CylinderGeometry(isKora ? 0.23 : 0.26, isKora ? 0.26 : 0.25, 0.26, 12),
    matDark
  );
  pelvis.scale.set(1.12, 1, 0.78);
  pelvis.castShadow = true;
  hips.add(pelvis);

  // Glowing athletic belt
  const belt = new THREE.Mesh(new THREE.TorusGeometry(isKora ? 0.24 : 0.26, 0.03, 8, 20), matGlow);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.12, 0.78, 1);
  belt.position.y = 0.1;
  hips.add(belt);

  // Sculpted Torso (V-tapered athletic chest)
  const torso = new THREE.Group();
  torso.position.y = 0.13;
  hips.add(torso);

  const chestTopR = isKora ? 0.27 : 0.34;
  const chestBotR = isKora ? 0.19 : 0.23;
  const chest = new THREE.Mesh(
    new THREE.CylinderGeometry(chestTopR, chestBotR, 0.62, 14),
    matSecondary
  );
  chest.position.y = 0.32;
  chest.scale.set(1.12, 1, 0.72);
  chest.castShadow = true;
  torso.add(chest);

  // Sculpted Chest Harness / Neon Collar
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(chestTopR * 0.96, 0.045, 8, 20),
    matPrimary
  );
  collar.rotation.x = Math.PI / 2;
  collar.scale.set(1.12, 0.72, 1);
  collar.position.y = 0.56;
  torso.add(collar);

  // Back spine energy core (super readable from behind-the-back landscape camera!)
  const spineCore = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.26, 6, 10), matGlow);
  spineCore.position.set(0, 0.35, -chestTopR * 0.72);
  torso.add(spineCore);

  // Contoured Shoulder Armor Guards
  [-1, 1].forEach(s => {
    const pad = new THREE.Mesh(new THREE.SphereGeometry(isKora ? 0.145 : 0.185, 12, 10), matPrimary);
    pad.position.set(s * (chestTopR * 1.15), 0.56, 0);
    pad.scale.set(1.15, 0.72, 0.95);
    torso.add(pad);
  });

  // Head + Sleek Contoured Cyber Helmet & Visor
  const head = new THREE.Group();
  head.position.y = 0.76;
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.16, 10), matSkin);
  neck.position.y = -0.14;
  head.add(neck);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.215, 16, 14), matSkin);
  cranium.scale.set(0.94, 1.06, 0.98);
  cranium.castShadow = true;
  head.add(cranium);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.23, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
    isKora ? matDark : matSecondary
  );
  helmet.position.y = 0.03;
  head.add(helmet);

  // Curved wrap-around cyber visor
  const visor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.228, 0.228, 0.09, 16, 1, true, -Math.PI * 0.35, Math.PI * 0.7),
    matVisor
  );
  visor.position.set(0, 0.025, 0.01);
  head.add(visor);

  const visorStrip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.232, 0.232, 0.032, 16, 1, true, -Math.PI * 0.36, Math.PI * 0.72),
    matGlow
  );
  visorStrip.position.set(0, 0.025, 0.01);
  head.add(visorStrip);

  // Kora's dynamic glowing cyber-ponytail
  let ponytail = null;
  if (isKora) {
    ponytail = new THREE.Group();
    ponytail.position.set(0, 0.11, -0.2);
    head.add(ponytail);
    const tailBase = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.02, 8, 12), matGlow);
    tailBase.rotation.x = Math.PI / 2;
    ponytail.add(tailBase);
    const tailMain = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.62, 10), matDark);
    tailMain.rotation.x = -Math.PI * 0.72;
    tailMain.position.set(0, -0.15, -0.19);
    ponytail.add(tailMain);
    const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.26, 10), matGlow);
    tailTip.rotation.x = -Math.PI * 0.72;
    tailTip.position.set(0, -0.32, -0.37);
    ponytail.add(tailTip);
  }

  // Arms (Right arm carries the radiant Disc Gauntlet)
  function makeArm(isRight) {
    const shoulder = new THREE.Group();
    shoulder.position.set(isRight ? -(chestTopR * 1.18) : (chestTopR * 1.18), 0.54, 0);
    torso.add(shoulder);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.24, 6, 10), matDark);
    upper.position.y = -0.16;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.34;
    shoulder.add(elbow);

    const lower = new THREE.Mesh(
      new THREE.CapsuleGeometry(isRight ? 0.094 : 0.076, 0.22, 6, 10),
      isRight ? matPrimary : matSkin
    );
    lower.position.y = -0.14;
    elbow.add(lower);

    if (isRight) {
      const cuff1 = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.028, 8, 18), matGlow);
      cuff1.rotation.x = Math.PI / 2;
      cuff1.position.y = -0.22;
      elbow.add(cuff1);
    }

    return { shoulder, elbow };
  }
  const rightArm = makeArm(true);
  const leftArm = makeArm(false);

  // Sculpted Athletic Legs + Futuristic Sneakers
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * (isKora ? 0.145 : 0.175), -0.06, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.102, 0.32, 6, 10), matDark);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.44;
    hip.add(knee);

    const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), matPrimary);
    kneePad.position.set(0, 0, 0.05);
    knee.add(kneePad);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.084, 0.3, 6, 10), matSecondary);
    shin.position.y = -0.2;
    knee.add(shin);

    // Sculpted sneaker
    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.18, 6, 10), matPrimary);
    shoe.rotation.x = Math.PI / 2;
    shoe.position.set(0, -0.41, 0.07);
    knee.add(shoe);

    return { hip, knee };
  }
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);

  let runPhase = 0;
  let throwAnimT = 0;
  let throwType = 'flat';
  let catchAnimT = 0;
  let celebrateT = 0;

  function triggerThrow(isLob = false) { throwAnimT = 0.32; throwType = isLob ? 'lob' : 'flat'; }
  function triggerCatch() { catchAnimT = 0.22; }
  function triggerCelebrate() { celebrateT = 1.25; }

  function update(dt, state) {
    const speed = Math.hypot(state.vx, state.vz);
    const speedRatio = Math.min(1, speed / 9.2);

    if (throwAnimT > 0) throwAnimT = Math.max(0, throwAnimT - dt);
    if (catchAnimT > 0) catchAnimT = Math.max(0, catchAnimT - dt);
    if (celebrateT > 0) celebrateT = Math.max(0, celebrateT - dt);

    // Visual Perfect-Throw timing ring on court
    if (state.holding && state.perfectActive) {
      perfectRingMat.opacity = 0.9;
      const s = 1.0 + Math.sin(state.time * 28) * 0.1;
      perfectRing.scale.set(s, s, 1);
    } else {
      perfectRingMat.opacity = Math.max(0, perfectRingMat.opacity - dt * 6);
    }

    let hipY = 0.98, torsoPitch = 0.08, torsoYaw = 0;
    let lLegX = 0, rLegX = 0, lKneeX = 0.12, rKneeX = 0.12;
    let lArmX = -0.25, lArmZ = 0.22, rArmX = -0.25, rArmZ = -0.22;
    let rElbowX = -0.35, lElbowX = -0.35;

    if (state.sliding) {
      hipY = 0.44; torsoPitch = 0.58;
      lLegX = -1.25; lKneeX = 0.25; rLegX = 0.65; rKneeX = 1.35;
      rArmX = -1.45; rArmZ = -0.25; rElbowX = -0.15;
      lArmX = 0.55; lArmZ = 0.65;
    } else if (celebrateT > 0) {
      hipY = 0.98 + Math.abs(Math.sin(state.time * 12)) * 0.26;
      rArmX = -2.55; rArmZ = -0.4; lArmX = -2.35; lArmZ = 0.4;
      lLegX = -0.2; rLegX = 0.2;
    } else if (speedRatio > 0.08) {
      runPhase += dt * (8.5 + speedRatio * 6.5);
      const s = Math.sin(runPhase), c = Math.cos(runPhase);
      hipY = 0.96 + Math.abs(c) * 0.08 * speedRatio;
      torsoPitch = 0.16 + speedRatio * 0.16;
      lLegX = s * 0.92 * speedRatio; rLegX = -s * 0.92 * speedRatio;
      lKneeX = Math.max(0.1, -c * 0.85 * speedRatio); rKneeX = Math.max(0.1, c * 0.85 * speedRatio);
      lArmX = -s * 0.78 * speedRatio; rArmX = s * 0.78 * speedRatio;
      lElbowX = -0.7; rElbowX = -0.7;
    } else {
      const idle = Math.sin(state.time * 5.2);
      hipY = 0.93 + idle * 0.035;
      torsoPitch = 0.18;
      lKneeX = 0.32; rKneeX = 0.32;
      lArmX = -0.45; lArmZ = 0.32; lElbowX = -0.75;
      rArmX = -0.45; rArmZ = -0.32; rElbowX = -0.75;
    }

    if (state.holding && !state.sliding) {
      torsoYaw = -0.62; rArmX = -0.55; rArmZ = -1.18; rElbowX = -0.85;
      lArmX = -0.6; lArmZ = 0.45;
    }

    if (throwAnimT > 0) {
      const p = 1 - throwAnimT / 0.32;
      if (throwType === 'lob') {
        torsoPitch = -0.15 * Math.sin(p * Math.PI);
        rArmX = -2.2 * p + 0.5 * (1 - p); rArmZ = -0.2;
      } else {
        torsoYaw = -0.78 * (1 - p) + 0.88 * p;
        rArmX = -1.35; rArmZ = -1.2 * (1 - p) + 0.58 * p; rElbowX = -0.15;
      }
    }

    if (catchAnimT > 0) {
      const k = catchAnimT / 0.22;
      hipY -= 0.15 * k; torsoPitch -= 0.26 * k;
    }

    const lerp = Math.min(1, dt * 18);
    hips.position.y += (hipY - hips.position.y) * lerp;
    torso.rotation.x += (torsoPitch - torso.rotation.x) * lerp;
    torso.rotation.y += (torsoYaw - torso.rotation.y) * lerp;
    leftLeg.hip.rotation.x += (lLegX - leftLeg.hip.rotation.x) * lerp;
    rightLeg.hip.rotation.x += (rLegX - rightLeg.hip.rotation.x) * lerp;
    leftLeg.knee.rotation.x += (lKneeX - leftLeg.knee.rotation.x) * lerp;
    rightLeg.knee.rotation.x += (rKneeX - rightLeg.knee.rotation.x) * lerp;
    leftArm.shoulder.rotation.x += (lArmX - leftArm.shoulder.rotation.x) * lerp;
    leftArm.shoulder.rotation.z += (lArmZ - leftArm.shoulder.rotation.z) * lerp;
    leftArm.elbow.rotation.x += (lElbowX - leftArm.elbow.rotation.x) * lerp;
    rightArm.shoulder.rotation.x += (rArmX - rightArm.shoulder.rotation.x) * lerp;
    rightArm.shoulder.rotation.z += (rArmZ - rightArm.shoulder.rotation.z) * lerp;
    rightArm.elbow.rotation.x += (rElbowX - rightArm.elbow.rotation.x) * lerp;

    if (ponytail) {
      ponytail.rotation.x = 0.15 + speedRatio * 0.45 + Math.sin(state.time * 9) * 0.08;
      ponytail.rotation.z = Math.sin(runPhase) * 0.18 * speedRatio;
    }
  }

  return { root, update, triggerThrow, triggerCatch, triggerCelebrate };
}
