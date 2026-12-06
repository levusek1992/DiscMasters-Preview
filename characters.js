import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const loader = new GLTFLoader();
const gltfCache = new Map();

function loadModelCached(url) {
  if (!gltfCache.has(url)) {
    gltfCache.set(url, new Promise((resolve, reject) => {
      loader.load(url, gltf => resolve(gltf), undefined, err => reject(err));
    }));
  }
  return gltfCache.get(url);
}

/**
 * 4 Playable DiscMasters Archetypes (stats directly affect simulation!)
 */
export const CHARACTER_ROSTER = {
  vex: {
    id: 'vex', name: 'VEX', role: 'All-Rounder',
    desc: 'Zbalansowany cyber-vanguard z wizjerem',
    modelUrl: './assets/models/Soldier.glb', isXbot: false,
    scale: [1.08, 1.08, 1.08],
    uiStats: { speed: 84, power: 86, curve: 82 },
    mult: { move: 1.02, power: 1.04, curve: 1.02, catchR: 1.02 }
  },
  kora: {
    id: 'kora', name: 'KORA', role: 'Sprinterka',
    desc: 'Błyskawiczny bieg i daleki ślizg w obronie',
    modelUrl: './assets/models/Xbot.glb', isXbot: true,
    scale: [1.06, 1.10, 1.06],
    uiStats: { speed: 98, power: 78, curve: 88 },
    mult: { move: 1.13, power: 0.96, curve: 1.06, catchR: 1.04 }
  },
  titan: {
    id: 'titan', name: 'TITAN', role: 'Powerhouse',
    desc: 'Potężny siłacz ze złotym pasem — miażdżące rzuty',
    modelUrl: './assets/models/Soldier.glb', isXbot: false,
    scale: [1.32, 1.18, 1.26], // Broad-shouldered powerhouse silhouette like Gator!
    uiStats: { speed: 74, power: 99, curve: 75 },
    mult: { move: 0.91, power: 1.16, curve: 0.94, catchR: 1.12 }
  },
  nova: {
    id: 'nova', name: 'NOVA', role: 'Curve Master',
    desc: 'Ekstremalne podkręcanie dysku i szybki Super',
    modelUrl: './assets/models/Xbot.glb', isXbot: true,
    scale: [1.04, 1.12, 1.04],
    uiStats: { speed: 88, power: 82, curve: 99 },
    mult: { move: 1.04, power: 1.00, curve: 1.24, catchR: 1.00 }
  }
};

export function createCharacterRig(charId, teamColorHex) {
  const spec = CHARACTER_ROSTER[charId] || CHARACTER_ROSTER.vex;
  const primary = teamColorHex ?? 0xd92638;

  const root = new THREE.Group();

  // Base floor team ring
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.76, 0.92, 32),
    new THREE.MeshBasicMaterial({ color: primary, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  root.add(ring);

  // Perfect-throw timing ring
  const perfectRingMat = new THREE.MeshBasicMaterial({
    color: 0xffd166, side: THREE.DoubleSide, transparent: true, opacity: 0.0
  });
  const perfectRing = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.18, 32), perfectRingMat);
  perfectRing.rotation.x = -Math.PI / 2;
  perfectRing.position.y = 0.05;
  root.add(perfectRing);

  // Active Baseball Bat Swing Arc Trail VFX
  const swingArcMat = new THREE.MeshBasicMaterial({
    color: 0xffd166, transparent: true, opacity: 0.0, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  const swingArc = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.48, 28, 1, -0.5, Math.PI * 0.95), swingArcMat);
  swingArc.rotation.x = -Math.PI / 2;
  swingArc.position.set(0, 1.18, 0.55);
  root.add(swingArc);

  // Reusable sculpted 3D Cyber-Baseball Bat builder
  function createBaseballBatMesh(accentHex) {
    const bat = new THREE.Group();
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x161922, roughness: 0.85, metalness: 0.1 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xd8e2f0, roughness: 0.22, metalness: 0.88 });
    const glowMat = new THREE.MeshBasicMaterial({ color: accentHex });

    // Knob at base of handle
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), gripMat);
    bat.add(knob);
    // Wrapped grip handle
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.022, 0.34, 10), gripMat);
    handle.position.y = 0.17;
    bat.add(handle);
    // Tapered metallic aluminum barrel
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.028, 0.62, 12), metalMat);
    barrel.position.y = 0.65;
    barrel.castShadow = true;
    bat.add(barrel);
    // Rounded end cap
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), metalMat);
    cap.position.y = 0.96;
    bat.add(cap);
    // Neon team energy ring around sweet spot of barrel
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.014, 8, 16), glowMat);
    stripe.rotation.x = Math.PI / 2;
    stripe.position.y = 0.78;
    bat.add(stripe);
    return bat;
  }

  let batOnBack = null;
  let batInHand = null;

  const modelHolder = new THREE.Group();
  root.add(modelHolder);

  const placeholder = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.36, 1.0, 6, 10),
    new THREE.MeshStandardMaterial({ color: primary, roughness: 0.4, metalness: 0.3 })
  );
  placeholder.position.y = 0.9;
  modelHolder.add(placeholder);

  let mixer = null;
  let actions = {};
  let activeAction = null;
  let rightArmBone = null;
  let rightForeArmBone = null;
  let leftForeArmBone = null;
  let spineBone = null;
  let hipsBone = null;
  let modelReady = false;

  loadModelCached(spec.modelUrl).then(gltf => {
    modelHolder.remove(placeholder);
    const clone = SkeletonUtils.clone(gltf.scene);

    clone.scale.set(spec.scale[0], spec.scale[1], spec.scale[2]);
    clone.rotation.y = spec.isXbot ? 0 : Math.PI;

    const teamCol = new THREE.Color(primary);
    const goldCol = new THREE.Color(0xffc436);

    clone.traverse(obj => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (obj.material) {
          obj.material = obj.material.clone();
          const mName = (obj.material.name || '').toLowerCase();
          if (spec.isXbot) {
            if (mName.includes('joints')) {
              obj.material.color.setHex(0x141926);
              obj.material.emissive = charId === 'nova' ? new THREE.Color(0xc77dff) : teamCol.clone();
              obj.material.emissiveIntensity = 0.65;
              obj.material.roughness = 0.3;
              obj.material.metalness = 0.75;
            } else {
              obj.material.color.copy(teamCol);
              if (charId === 'nova') obj.material.color.lerp(new THREE.Color(0x9d4edd), 0.3);
              obj.material.roughness = 0.25;
              obj.material.metalness = 0.48;
            }
          } else {
            if (mName.includes('visor')) {
              obj.material.color.setHex(0xffffff);
              obj.material.emissive = charId === 'titan' ? goldCol.clone() : teamCol.clone();
              obj.material.emissiveIntensity = 0.95;
            } else {
              obj.material.color.lerp(teamCol, charId === 'titan' ? 0.65 : 0.56);
              obj.material.roughness = 0.34;
              obj.material.metalness = charId === 'titan' ? 0.45 : 0.35;
            }
          }
        }
      }
      if (obj.isBone) {
        const b = obj.name.toLowerCase();
        if (b.includes('rightarm') && !b.includes('fore')) rightArmBone = obj;
        if (b.includes('rightforearm')) rightForeArmBone = obj;
        if (b.includes('leftforearm')) leftForeArmBone = obj;
        if (b.includes('spine1') || b === 'mixamorigspine') spineBone = obj;
        if (b.includes('hips')) hipsBone = obj;
      }
    });

    // Character-specific signature 3D accessories attached to real Mixamo bones!
    const gauntletMat = new THREE.MeshBasicMaterial({ color: charId === 'titan' ? 0xffd166 : (charId === 'nova' ? 0xe0aaff : primary) });
    if (rightForeArmBone) {
      const gauntlet = new THREE.Mesh(
        new THREE.TorusGeometry(charId === 'titan' ? 0.11 : 0.085, charId === 'titan' ? 0.038 : 0.025, 8, 16),
        gauntletMat
      );
      gauntlet.rotation.x = Math.PI / 2;
      gauntlet.position.y = 0.14;
      rightForeArmBone.add(gauntlet);
    }
    if (charId === 'titan' && leftForeArmBone) {
      const lGaunt = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.038, 8, 16), gauntletMat);
      lGaunt.rotation.x = Math.PI / 2;
      lGaunt.position.y = 0.14;
      leftForeArmBone.add(lGaunt);
    }
    // Titan's iconic championship gold belt (like Gator in Disc Jam Image 4!)
    if (charId === 'titan' && hipsBone) {
      const belt = new THREE.Mesh(
        new THREE.TorusGeometry(0.22, 0.045, 8, 20),
        new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 0.9, roughness: 0.18, emissive: 0x664400 })
      );
      belt.rotation.x = Math.PI / 2;
      hipsBone.add(belt);
    }
    // Nova's floating plasma halo ring behind shoulders
    if (charId === 'nova' && spineBone) {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.022, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xd8a8ff })
      );
      halo.position.set(0, 0.25, -0.22);
      spineBone.add(halo);
    }

    // Attach Cyber-Baseball Bat diagonally on back (visible while playing) + in right hand (visible during swing!)
    const batAccent = charId === 'titan' ? 0xffd166 : primary;
    if (spineBone) {
      batOnBack = createBaseballBatMesh(batAccent);
      batOnBack.scale.setScalar(spec.isXbot ? 0.95 : 0.98);
      // Diagonal strap across the character's back (clearly visible from behind-the-back camera!)
      batOnBack.position.set(-0.18, -0.1, spec.isXbot ? -0.18 : 0.18);
      batOnBack.rotation.set(0.12, 0, -0.58);
      spineBone.add(batOnBack);
    }
    if (rightForeArmBone) {
      batInHand = createBaseballBatMesh(batAccent);
      batInHand.scale.setScalar(spec.isXbot ? 1.05 : 1.08);
      batInHand.position.set(0, 0.28, 0.06);
      batInHand.rotation.set(Math.PI / 2, 0, 0.2);
      batInHand.visible = false;
      rightForeArmBone.add(batInHand);
    }

    modelHolder.add(clone);

    mixer = new THREE.AnimationMixer(clone);
    for (const clip of gltf.animations) {
      actions[clip.name.toLowerCase()] = mixer.clipAction(clip);
    }
    const idleClip = actions['idle'] || Object.values(actions)[0];
    if (idleClip) { idleClip.play(); activeAction = idleClip; }
    modelReady = true;
  }).catch(err => console.error('Failed to load GLB:', spec.modelUrl, err));

  function switchClip(name, fadeSec = 0.14) {
    const next = actions[name];
    if (!next || next === activeAction) return;
    next.reset().setEffectiveWeight(1).play();
    if (activeAction) activeAction.crossFadeTo(next, fadeSec, false);
    activeAction = next;
  }

  let throwAnimT = 0, throwType = 'flat', catchAnimT = 0, celebrateT = 0, batSwingT = 0;

  function triggerThrow(isLob = false) { throwAnimT = 0.34; throwType = isLob ? 'lob' : 'flat'; }
  function triggerCatch() { catchAnimT = 0.22; }
  function triggerCelebrate() { celebrateT = 1.25; }
  function triggerBatSwing() { batSwingT = 0.36; }

  function update(dt, state) {
    const speed = Math.hypot(state.vx, state.vz);
    const speedRatio = Math.min(1, speed / 9.2);

    if (throwAnimT > 0) throwAnimT = Math.max(0, throwAnimT - dt);
    if (catchAnimT > 0) catchAnimT = Math.max(0, catchAnimT - dt);
    if (celebrateT > 0) celebrateT = Math.max(0, celebrateT - dt);
    if (batSwingT > 0) batSwingT = Math.max(0, batSwingT - dt);

    // Perfect-throw floor ring
    if (state.holding && state.perfectActive) {
      perfectRingMat.opacity = 0.92;
      const s = 1.0 + Math.sin(state.time * 28) * 0.1;
      perfectRing.scale.set(s, s, 1);
    } else {
      perfectRingMat.opacity = Math.max(0, perfectRingMat.opacity - dt * 6);
    }

    // Swap baseball bat from back -> right hand during active net swing!
    const swinging = batSwingT > 0 || state.shielding;
    if (batOnBack && batInHand) {
      batOnBack.visible = !swinging;
      batInHand.visible = swinging;
    }
    if (swinging) {
      const p = 1 - Math.max(0, batSwingT) / 0.36;
      swingArcMat.opacity = Math.sin(p * Math.PI) * 0.85;
      swingArc.rotation.z = -1.1 + p * 2.2;
    } else {
      swingArcMat.opacity = Math.max(0, swingArcMat.opacity - dt * 10);
    }

    if (modelReady && mixer) {
      if (state.sliding) { switchClip('run', 0.08); mixer.timeScale = 0.3; }
      else if (celebrateT > 0 && actions['agree']) { switchClip('agree', 0.12); mixer.timeScale = 1.2; }
      else if (speedRatio > 0.42) { switchClip('run', 0.14); mixer.timeScale = 0.9 + speedRatio * 0.55; }
      else if (speedRatio > 0.08) { switchClip('walk', 0.14); mixer.timeScale = 1.0 + speedRatio * 0.4; }
      else { switchClip('idle', 0.18); mixer.timeScale = 1.0; }
      mixer.update(dt);

      if (spineBone) {
        if (swinging) {
          const p = 1 - Math.max(0, batSwingT) / 0.36;
          spineBone.rotation.y += (-1.05 * (1 - p) + 1.15 * p);
        } else if (throwAnimT > 0) {
          const p = 1 - throwAnimT / 0.34;
          spineBone.rotation.y += (-0.7 * (1 - p) + 0.85 * p);
        } else if (state.holding) {
          spineBone.rotation.y -= 0.45;
        }
      }
      if (rightArmBone) {
        if (swinging) {
          const p = 1 - Math.max(0, batSwingT) / 0.36;
          rightArmBone.rotation.x -= 1.15;
          rightArmBone.rotation.z += (-1.35 * (1 - p) + 1.25 * p);
        } else if (throwAnimT > 0) {
          const p = 1 - throwAnimT / 0.34;
          rightArmBone.rotation.x += throwType === 'lob' ? -1.4 * p : -0.7;
          rightArmBone.rotation.z += throwType === 'lob' ? 0.2 : (-1.1 * (1 - p) + 0.8 * p);
        } else if (state.holding) {
          rightArmBone.rotation.z -= 0.75;
        } else if (state.sliding) {
          rightArmBone.rotation.x -= 1.15;
        }
      }
    }

    const lerp = Math.min(1, dt * 16);
    const targetY = state.sliding ? -0.35 : (celebrateT > 0 ? Math.abs(Math.sin(state.time * 11)) * 0.3 : (catchAnimT > 0 ? -0.1 : 0));
    const targetPitch = state.sliding ? 0.82 : (speedRatio * 0.12);
    modelHolder.position.y += (targetY - modelHolder.position.y) * lerp;
    modelHolder.rotation.x += (targetPitch - modelHolder.rotation.x) * lerp;
  }

  return { root, update, triggerThrow, triggerCatch, triggerCelebrate, triggerBatSwing, spec };
}
