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
 * Loads real Mixamo-rigged humanoid .glb models:
 *  - 'vex'  -> Soldier.glb (armored cyber-vanguard with visor, real Idle/Walk/Run mocap)
 *  - 'kora' -> Xbot.glb    (sleek athletic cyber-striker, real idle/walk/run/agree mocap)
 * Applies Red (Alpha) / Blue (Bravo) Disc Jam team styling, glowing gauntlet,
 * smooth AnimationMixer cross-fading, and upper-body throw/lob/slide pose blending.
 */
export function createCharacterRig(charId, teamColorHex) {
  const isKora = charId === 'kora';
  const primary = teamColorHex ?? (isKora ? 0x1e56d9 : 0xd92638);
  const modelUrl = isKora ? './assets/models/Xbot.glb' : './assets/models/Soldier.glb';

  const root = new THREE.Group();

  // Team ground ring (matches Disc Jam floor ring)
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

  // Model container (for slide tilt & bounce)
  const modelHolder = new THREE.Group();
  root.add(modelHolder);

  // Subtle placeholder silhouette while GLB streams in (~100-250ms)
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
  let spineBone = null;
  let modelReady = false;

  loadModelCached(modelUrl).then(gltf => {
    modelHolder.remove(placeholder);
    const clone = SkeletonUtils.clone(gltf.scene);

    // Normalize height (~1.95m athletic scale) and face +Z
    clone.scale.setScalar(isKora ? 1.12 : 1.08);
    // Soldier.glb faces -Z by default; Xbot.glb faces +Z
    clone.rotation.y = isKora ? 0 : Math.PI;

    const teamCol = new THREE.Color(primary);
    clone.traverse(obj => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        // Clone material per character so Alpha (Red) & Bravo (Blue) tint independently
        if (obj.material) {
          obj.material = obj.material.clone();
          const mName = (obj.material.name || '').toLowerCase();
          if (isKora) {
            if (mName.includes('joints')) {
              obj.material.color.setHex(0x161b26);
              obj.material.emissive = teamCol.clone();
              obj.material.emissiveIntensity = 0.45;
              obj.material.roughness = 0.35;
              obj.material.metalness = 0.7;
            } else {
              // Sleek metallic team jersey/armor plates
              obj.material.color.copy(teamCol);
              obj.material.roughness = 0.28;
              obj.material.metalness = 0.42;
            }
          } else {
            // Soldier.glb (Vanguard): tint armor with team color while keeping dark carbon contrast
            if (mName.includes('visor')) {
              obj.material.color.setHex(0xffffff);
              obj.material.emissive = teamCol.clone();
              obj.material.emissiveIntensity = 0.85;
            } else {
              obj.material.color.lerp(teamCol, 0.58);
              obj.material.roughness = 0.36;
              obj.material.metalness = 0.35;
            }
          }
        }
      }
      if (obj.isBone) {
        const b = obj.name.toLowerCase();
        if (b.includes('rightarm') && !b.includes('fore')) rightArmBone = obj;
        if (b.includes('rightforearm')) rightForeArmBone = obj;
        if (b.includes('spine1') || b === 'mixamorigspine') spineBone = obj;
      }
    });

    // Attach glowing sci-fi throwing gauntlet onto right forearm bone!
    if (rightForeArmBone) {
      const gauntlet = new THREE.Mesh(
        new THREE.TorusGeometry(0.085, 0.025, 8, 16),
        new THREE.MeshBasicMaterial({ color: primary })
      );
      gauntlet.rotation.x = Math.PI / 2;
      gauntlet.position.y = 0.14;
      rightForeArmBone.add(gauntlet);
    }

    modelHolder.add(clone);

    // Setup AnimationMixer with real Mixamo clips
    mixer = new THREE.AnimationMixer(clone);
    for (const clip of gltf.animations) {
      const key = clip.name.toLowerCase();
      actions[key] = mixer.clipAction(clip);
    }
    const idleClip = actions['idle'] || Object.values(actions)[0];
    if (idleClip) {
      idleClip.play();
      activeAction = idleClip;
    }
    modelReady = true;
  }).catch(err => {
    console.error('Failed to load GLB model:', modelUrl, err);
  });

  function switchClip(name, fadeSec = 0.15) {
    const next = actions[name];
    if (!next || next === activeAction) return;
    next.reset().setEffectiveWeight(1).play();
    if (activeAction) activeAction.crossFadeTo(next, fadeSec, false);
    activeAction = next;
  }

  let throwAnimT = 0;
  let throwType = 'flat';
  let catchAnimT = 0;
  let celebrateT = 0;

  function triggerThrow(isLob = false) { throwAnimT = 0.34; throwType = isLob ? 'lob' : 'flat'; }
  function triggerCatch() { catchAnimT = 0.22; }
  function triggerCelebrate() { celebrateT = 1.25; }

  function update(dt, state) {
    const speed = Math.hypot(state.vx, state.vz);
    const speedRatio = Math.min(1, speed / 9.2);

    if (throwAnimT > 0) throwAnimT = Math.max(0, throwAnimT - dt);
    if (catchAnimT > 0) catchAnimT = Math.max(0, catchAnimT - dt);
    if (celebrateT > 0) celebrateT = Math.max(0, celebrateT - dt);

    // Perfect-throw timing ring
    if (state.holding && state.perfectActive) {
      perfectRingMat.opacity = 0.92;
      const s = 1.0 + Math.sin(state.time * 28) * 0.1;
      perfectRing.scale.set(s, s, 1);
    } else {
      perfectRingMat.opacity = Math.max(0, perfectRingMat.opacity - dt * 6);
    }

    // Select Mixamo skeletal animation smoothly
    if (modelReady && mixer) {
      if (state.sliding) {
        switchClip('run', 0.08);
        mixer.timeScale = 0.3;
      } else if (celebrateT > 0 && actions['agree']) {
        switchClip('agree', 0.12);
        mixer.timeScale = 1.2;
      } else if (speedRatio > 0.42) {
        switchClip('run', 0.14);
        mixer.timeScale = 0.9 + speedRatio * 0.55;
      } else if (speedRatio > 0.08) {
        switchClip('walk', 0.14);
        mixer.timeScale = 1.0 + speedRatio * 0.4;
      } else {
        switchClip('idle', 0.18);
        mixer.timeScale = 1.0;
      }
      mixer.update(dt);

      // Layer expressive Disc Jam upper-body throw / catch / hold poses onto real Mixamo bones!
      if (spineBone) {
        if (throwAnimT > 0) {
          const p = 1 - throwAnimT / 0.34;
          spineBone.rotation.y += (-0.7 * (1 - p) + 0.85 * p);
        } else if (state.holding) {
          spineBone.rotation.y -= 0.45;
        }
      }
      if (rightArmBone) {
        if (throwAnimT > 0) {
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

    // Whole-body dynamic slide / catch recoil / victory hop on modelHolder
    const lerp = Math.min(1, dt * 16);
    const targetY = state.sliding ? -0.35 : (celebrateT > 0 ? Math.abs(Math.sin(state.time * 11)) * 0.3 : (catchAnimT > 0 ? -0.1 : 0));
    const targetPitch = state.sliding ? 0.82 : (speedRatio * 0.12);
    modelHolder.position.y += (targetY - modelHolder.position.y) * lerp;
    modelHolder.rotation.x += (targetPitch - modelHolder.rotation.x) * lerp;
  }

  return { root, update, triggerThrow, triggerCatch, triggerCelebrate };
}
