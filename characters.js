import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

/**
 * Articulated stylized 3D character rigs for:
 *  - VEX  (agile cyber-technician, cyan/white athletic armor, visor, energy gauntlet)
 *  - KORA (cyber-striker female athlete, coral-pink/graphite, glowing ponytail, shoulder guards)
 * Includes smooth procedural skeletal animations: Idle, Run/Strafe, Hold/Aim, Throw, Lob, Slide, Catch.
 */
export function createCharacterRig(charId, teamColorHex) {
  const isKora = charId === 'kora';
  const primary = teamColorHex ?? (isKora ? 0xff2a6d : 0x00e5ff);
  const secondary = isKora ? 0x1a1e2e : 0xeef6ff;
  const darkSuit = 0x161d2e;
  const skinCol = isKora ? 0xe5b293 : 0xd8a484;

  const matPrimary = new THREE.MeshStandardMaterial({
    color: primary, roughness: 0.28, metalness: 0.45,
    emissive: primary, emissiveIntensity: 0.25
  });
  const matSecondary = new THREE.MeshStandardMaterial({ color: secondary, roughness: 0.35, metalness: 0.3 });
  const matDark = new THREE.MeshStandardMaterial({ color: darkSuit, roughness: 0.5, metalness: 0.25 });
  const matSkin = new THREE.MeshStandardMaterial({ color: skinCol, roughness: 0.65, metalness: 0.05 });
  const matGlow = new THREE.MeshBasicMaterial({ color: primary });
  const matVisor = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const root = new THREE.Group();

  // Ground indicator ring
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.76, 0.94, 28),
    new THREE.MeshBasicMaterial({ color: primary, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  root.add(ring);

  // Hips / Pelvis pivot (allows crouching, leaning, sliding)
  const hips = new THREE.Group();
  hips.position.y = 0.96;
  root.add(hips);

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(isKora ? 0.5 : 0.56, 0.24, 0.34), matDark);
  pelvis.castShadow = true;
  hips.add(pelvis);

  // Torso pivot
  const torso = new THREE.Group();
  torso.position.y = 0.14;
  hips.add(torso);

  // Athletic chest / vest
  const chestW = isKora ? 0.52 : 0.64;
  const chest = new THREE.Mesh(new THREE.BoxGeometry(chestW, 0.62, 0.36), matSecondary);
  chest.position.y = 0.32;
  chest.castShadow = true;
  torso.add(chest);

  // Chest neon V-stripe / trim
  const trim = new THREE.Mesh(new THREE.BoxGeometry(chestW + 0.03, 0.12, 0.38), matPrimary);
  trim.position.y = 0.44;
  torso.add(trim);

  // Shoulder pads
  [-1, 1].forEach(s => {
    const pad = new THREE.Mesh(
      new THREE.SphereGeometry(isKora ? 0.15 : 0.19, 10, 10),
      matPrimary
    );
    pad.position.set(s * (chestW / 2 + 0.06), 0.56, 0);
    pad.scale.set(1.1, 0.75, 1.0);
    torso.add(pad);
  });

  // Head
  const head = new THREE.Group();
  head.position.y = 0.76;
  torso.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), matSkin);
  cranium.castShadow = true;
  head.add(cranium);

  // Hair / Helmet + Cyber Visor
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.235, 14, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
    isKora ? matDark : matSecondary
  );
  helmet.position.y = 0.03;
  head.add(helmet);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.16), matVisor);
  visor.position.set(0, 0.02, 0.16);
  head.add(visor);
  const visorGlow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.17), matGlow);
  visorGlow.position.set(0, 0.02, 0.165);
  head.add(visorGlow);

  // Kora's signature cyber-ponytail (animated dynamically!)
  let ponytail = null;
  if (isKora) {
    ponytail = new THREE.Group();
    ponytail.position.set(0, 0.12, -0.2);
    head.add(ponytail);
    const tailMain = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.58, 8), matDark);
    tailMain.rotation.x = -Math.PI * 0.72;
    tailMain.position.set(0, -0.14, -0.18);
    ponytail.add(tailMain);
    const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 8), matGlow);
    tailTip.rotation.x = -Math.PI * 0.72;
    tailTip.position.set(0, -0.29, -0.35);
    ponytail.add(tailTip);
  }

  // Arms (Right arm has the glowing Disc Gauntlet!)
  function makeArm(isRight) {
    const shoulder = new THREE.Group();
    shoulder.position.set(isRight ? -(chestW / 2 + 0.1) : (chestW / 2 + 0.1), 0.54, 0);
    torso.add(shoulder);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.24, 6, 8), matDark);
    upper.position.y = -0.16;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.34;
    shoulder.add(elbow);

    const lower = new THREE.Mesh(
      new THREE.CapsuleGeometry(isRight ? 0.095 : 0.078, 0.22, 6, 8),
      isRight ? matPrimary : matSkin
    );
    lower.position.y = -0.14;
    elbow.add(lower);

    if (isRight) {
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 8, 16), matGlow);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.24;
      elbow.add(cuff);
    }

    return { shoulder, elbow };
  }
  const rightArm = makeArm(true);
  const leftArm = makeArm(false);

  // Legs
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * (isKora ? 0.15 : 0.18), -0.06, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.32, 6, 8), matDark);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.44;
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.3, 6, 8), matSecondary);
    shin.position.y = -0.2;
    knee.add(shin);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.34), matPrimary);
    shoe.position.set(0, -0.4, 0.07);
    knee.add(shoe);

    return { hip, knee };
  }
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);

  // Animation state
  let runPhase = 0;
  let throwAnimT = 0;
  let throwType = 'flat'; // flat | lob
  let catchAnimT = 0;
  let celebrateT = 0;

  function triggerThrow(isLob = false) {
    throwAnimT = 0.32;
    throwType = isLob ? 'lob' : 'flat';
  }
  function triggerCatch() {
    catchAnimT = 0.22;
  }
  function triggerCelebrate() {
    celebrateT = 1.2;
  }

  function update(dt, state) {
    // state: { vx, vz, holding, sliding, time }
    const speed = Math.hypot(state.vx, state.vz);
    const speedRatio = Math.min(1, speed / 9.2);

    if (throwAnimT > 0) throwAnimT = Math.max(0, throwAnimT - dt);
    if (catchAnimT > 0) catchAnimT = Math.max(0, catchAnimT - dt);
    if (celebrateT > 0) celebrateT = Math.max(0, celebrateT - dt);

    // Default neutral pose
    let hipY = 0.96;
    let torsoPitch = 0.08;
    let torsoYaw = 0;
    let lLegX = 0, rLegX = 0, lKneeX = 0.12, rKneeX = 0.12;
    let lArmX = -0.25, lArmZ = 0.22, rArmX = -0.25, rArmZ = -0.22;
    let rElbowX = -0.35, lElbowX = -0.35;

    if (state.sliding) {
      // Dramatic low slide/dive with throwing arm outstretched!
      hipY = 0.42;
      torsoPitch = 0.58;
      lLegX = -1.25; lKneeX = 0.25;
      rLegX = 0.65; rKneeX = 1.35;
      rArmX = -1.45; rArmZ = -0.25; rElbowX = -0.15;
      lArmX = 0.55; lArmZ = 0.65;
    } else if (celebrateT > 0) {
      const bounce = Math.abs(Math.sin(state.time * 12)) * 0.24;
      hipY = 0.96 + bounce;
      rArmX = -2.5; rArmZ = -0.4;
      lArmX = -2.3; lArmZ = 0.4;
      lLegX = -0.2; rLegX = 0.2;
    } else if (speedRatio > 0.08) {
      // Dynamic athletic run cycle
      runPhase += dt * (8.5 + speedRatio * 6.5);
      const s = Math.sin(runPhase);
      const c = Math.cos(runPhase);
      hipY = 0.94 + Math.abs(c) * 0.08 * speedRatio;
      torsoPitch = 0.16 + speedRatio * 0.16;
      lLegX = s * 0.92 * speedRatio;
      rLegX = -s * 0.92 * speedRatio;
      lKneeX = Math.max(0.1, -c * 0.85 * speedRatio);
      rKneeX = Math.max(0.1, c * 0.85 * speedRatio);
      lArmX = -s * 0.78 * speedRatio;
      rArmX = s * 0.78 * speedRatio;
      lElbowX = -0.7;
      rElbowX = -0.7;
    } else {
      // Ready athletic bounce (tennis stance)
      const idle = Math.sin(state.time * 5.2);
      hipY = 0.91 + idle * 0.035;
      torsoPitch = 0.18;
      lKneeX = 0.32; rKneeX = 0.32;
      lArmX = -0.45; lArmZ = 0.32; lElbowX = -0.75;
      rArmX = -0.45; rArmZ = -0.32; rElbowX = -0.75;
    }

    // Holding disc wind-up (overrides upper body smoothly)
    if (state.holding && !state.sliding) {
      torsoYaw = -0.58;
      rArmX = -0.55;
      rArmZ = -1.15;
      rElbowX = -0.85;
      lArmX = -0.6;
      lArmZ = 0.45;
    }

    // Active throw whip animation
    if (throwAnimT > 0) {
      const p = 1 - throwAnimT / 0.32; // 0 -> 1
      if (throwType === 'lob') {
        torsoPitch = -0.15 * Math.sin(p * Math.PI);
        rArmX = -2.2 * p + 0.5 * (1 - p);
        rArmZ = -0.2;
      } else {
        torsoYaw = -0.75 * (1 - p) + 0.85 * p;
        rArmX = -1.35;
        rArmZ = -1.2 * (1 - p) + 0.55 * p;
        rElbowX = -0.15;
      }
    }

    // Catch impact recoil
    if (catchAnimT > 0) {
      const k = catchAnimT / 0.22;
      hipY -= 0.14 * k;
      torsoPitch -= 0.25 * k;
    }

    // Smooth lerp into bone transforms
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
