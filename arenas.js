import * as THREE from 'three';
import { createCourtPBRTextures, createHexWallTexture, createNetMeshTexture, createJumbotronDisplay } from './textures.js';

/**
 * High-polish Disc Jam-inspired 3D Arenas:
 *  - 'neon': Neon Cyber-Stadium (glossy PBR court, volumetric floodlight beams,
 *            curved roof trusses, animated crowd stands, glowing 3D goal pylons, live Jumbotron)
 *  - 'rooftop': Sunset Rooftop (US-Open concrete court, atmospheric sunset dome,
 *               golden volumetric rays, glowing city skyline, live rooftop scoreboard)
 */
export function createArenaManager(scene, cfg) {
  let activeGroup = null;
  let activeLights = [];
  let crowdDots = [];
  let goalPylons = [];
  let goalFlashT = 0;
  const texCache = {};
  const jumbotron = createJumbotronDisplay();

  function clearActive() {
    if (activeGroup) { scene.remove(activeGroup); activeGroup = null; }
    for (const l of activeLights) scene.remove(l);
    activeLights = [];
    crowdDots = [];
    goalPylons = [];
  }

  function addLight(light) {
    scene.add(light);
    activeLights.push(light);
    return light;
  }

  function buildArena(arenaId) {
    clearActive();
    const isNeon = arenaId === 'neon';
    const root = new THREE.Group();
    activeGroup = root;

    if (isNeon) {
      scene.background = new THREE.Color(0x040814);
      scene.fog = new THREE.FogExp2(0x050b1c, 0.011);
    } else {
      scene.background = new THREE.Color(0x281538);
      scene.fog = new THREE.FogExp2(0x4b2342, 0.0095);
    }

    // Crisp 3-point stadium lighting
    if (isNeon) {
      addLight(new THREE.HemisphereLight(0x8cb8ff, 0x0b1630, 0.95));
      const key = addLight(new THREE.DirectionalLight(0xf2f8ff, 1.55));
      key.position.set(14, 28, -12);
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);

      const rimA = addLight(new THREE.PointLight(0x00e5ff, 3.8, 36));
      rimA.position.set(0, 6.5, -13.5);
      const rimB = addLight(new THREE.PointLight(0xff2a6d, 3.8, 36));
      rimB.position.set(0, 6.5, 13.5);
    } else {
      addLight(new THREE.HemisphereLight(0xffb580, 0x2a1c3b, 1.1));
      const sunset = addLight(new THREE.DirectionalLight(0xffae5c, 2.2));
      sunset.position.set(-18, 17, 28);
      sunset.castShadow = true;
      sunset.shadow.mapSize.set(1024, 1024);

      const coolRim = addLight(new THREE.DirectionalLight(0x7ca2ff, 0.8));
      coolRim.position.set(18, 12, -18);
    }

    // Glossy PBR Court Floor
    if (!texCache[arenaId]) texCache[arenaId] = createCourtPBRTextures(arenaId);
    const pbr = texCache[arenaId];
    const courtGeo = new THREE.BoxGeometry(cfg.halfW * 2, 0.65, cfg.halfL * 2);
    const sideMat = new THREE.MeshStandardMaterial({
      color: isNeon ? 0x10203d : 0x623930, roughness: 0.45, metalness: 0.35
    });
    const topMat = new THREE.MeshStandardMaterial({
      map: pbr.map,
      roughnessMap: pbr.roughnessMap,
      bumpMap: pbr.bumpMap,
      bumpScale: isNeon ? 0.025 : 0.055,
      roughness: isNeon ? 0.3 : 0.68,
      metalness: isNeon ? 0.28 : 0.08
    });
    const courtMesh = new THREE.Mesh(courtGeo, [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
    courtMesh.position.y = -0.325;
    courtMesh.receiveShadow = true;
    root.add(courtMesh);

    // Outer metallic/concrete stadium deck
    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 110),
      new THREE.MeshStandardMaterial({
        color: isNeon ? 0x060c1b : 0x382834,
        roughness: 0.72, metalness: 0.25
      })
    );
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = -0.62;
    apron.receiveShadow = true;
    root.add(apron);

    // Holographic Center Net + Brushed Metal Posts
    const netTex = createNetMeshTexture(isNeon ? '#00e5ff' : '#ffe8b6');
    const netMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(cfg.halfW * 2, 1.18),
      new THREE.MeshBasicMaterial({
        map: netTex, transparent: true, opacity: isNeon ? 0.82 : 0.88, side: THREE.DoubleSide
      })
    );
    netMesh.position.set(0, 0.59, 0);
    root.add(netMesh);

    const netTop = new THREE.Mesh(
      new THREE.BoxGeometry(cfg.halfW * 2 + 0.55, 0.14, 0.18),
      new THREE.MeshBasicMaterial({ color: isNeon ? 0x9cf8ff : 0xffd166 })
    );
    netTop.position.set(0, 1.2, 0);
    root.add(netTop);

    // Glowing 3D Goal Gate Pylons at all 4 court corners (Disc Jam iconic detail!)
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x223252, metalness: 0.85, roughness: 0.22 });
    [[-1, -1, 0x00e5ff], [1, -1, 0x00e5ff], [-1, 1, 0xff2a6d], [1, 1, 0xff2a6d]].forEach(([sx, sz, col]) => {
      const px = sx * (cfg.halfW + 0.22);
      const pz = sz * cfg.halfL;
      const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 3.0, 12), metalMat);
      pylon.position.set(px, 1.5, pz);
      root.add(pylon);

      const beaconMat = new THREE.MeshBasicMaterial({ color: col });
      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.3, 12), beaconMat);
      beacon.position.set(px - sx * 0.14, 1.55, pz);
      root.add(beacon);
      goalPylons.push({ mat: beaconMat, baseCol: col });
    });

    // Side Hex-Energy Glass Walls + Heavy Chrome Rails
    const hexTex = createHexWallTexture(isNeon ? '#00e5ff' : '#ffb703');
    [-1, 1].forEach(side => {
      const wx = side * (cfg.halfW + 0.2);

      const base = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.56, cfg.halfL * 2 + 0.5),
        metalMat
      );
      base.position.set(wx, 0.28, 0);
      root.add(base);

      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 1.35, cfg.halfL * 2),
        new THREE.MeshBasicMaterial({
          map: hexTex, transparent: true, opacity: isNeon ? 0.78 : 0.48, side: THREE.DoubleSide
        })
      );
      glass.position.set(wx, 1.22, 0);
      root.add(glass);

      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.11, cfg.halfL * 2 + 0.5),
        new THREE.MeshBasicMaterial({ color: isNeon ? 0x3df0ff : 0xffaa33 })
      );
      rail.position.set(wx, 1.92, 0);
      root.add(rail);

      for (let z = -cfg.halfL; z <= cfg.halfL; z += cfg.halfL / 2) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.08, 0.4), metalMat);
        post.position.set(wx, 1.04, z);
        root.add(post);
      }
    });

    // Live 3D Jumbotron at far end of stadium (both arenas!)
    const jumboGroup = new THREE.Group();
    jumboGroup.position.set(0, isNeon ? 8.6 : 7.6, cfg.halfL + 6.8);
    const jumboFrame = new THREE.Mesh(new THREE.BoxGeometry(16.8, 4.4, 1.1), metalMat);
    jumboGroup.add(jumboFrame);

    const jumboScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(15.6, 3.6),
      new THREE.MeshBasicMaterial({ map: jumbotron.texture })
    );
    jumboScreen.position.z = -0.58;
    jumboScreen.rotation.y = Math.PI;
    jumboGroup.add(jumboScreen);

    // Support pillars for Jumbotron
    [-6.5, 6.5].forEach(sx => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 9, 10), metalMat);
      leg.position.set(sx, -4.5, 0);
      jumboGroup.add(leg);
    });
    root.add(jumboGroup);

    if (isNeon) buildNeonStadiumDecor(root, cfg, metalMat);
    else buildSunsetRooftopDecor(root, cfg);

    scene.add(root);
  }

  function buildNeonStadiumDecor(root, cfg, metalMat) {
    // 4 Corner Floodlight Towers + Volumetric Light Cones!
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xe6fcff });
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x6beeff, transparent: true, opacity: 0.055,
      side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
    });

    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const tx = sx * (cfg.halfW + 4.8);
      const tz = sz * (cfg.halfL + 3.4);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, 14.5, 10), metalMat);
      pole.position.set(tx, 7.25, tz);
      root.add(pole);

      const head = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.0, 0.7), lampMat);
      head.position.set(tx, 14.2, tz);
      head.lookAt(0, 0, 0);
      root.add(head);

      // Volumetric light cone pointing onto court
      const cone = new THREE.Mesh(new THREE.ConeGeometry(5.8, 19, 16, 1, true), beamMat);
      cone.position.set(tx * 0.52, 6.8, tz * 0.52);
      cone.lookAt(0, 0, 0);
      cone.rotateX(Math.PI / 2);
      root.add(cone);
    });

    // Overhead Curved Stadium Arch Ribs
    for (let z = -10; z <= 10; z += 10) {
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(cfg.halfW + 8.5, 0.35, 8, 32, Math.PI),
        metalMat
      );
      arch.position.set(0, 1.0, z);
      root.add(arch);
    }

    // Tiered Stadium Stands + Animated Glowing Crowd Lights!
    const standMat = new THREE.MeshStandardMaterial({ color: 0x0b152a, roughness: 0.6, metalness: 0.3 });
    const stripA = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
    const stripB = new THREE.MeshBasicMaterial({ color: 0xff2a6d });
    const crowdGeo = new THREE.BoxGeometry(0.45, 0.65, 0.45);

    [-1, 1].forEach(side => {
      for (let tier = 0; tier < 3; tier++) {
        const bx = side * (cfg.halfW + 5.0 + tier * 2.5);
        const by = 0.6 + tier * 1.3;
        const step = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.2, cfg.halfL * 2 + 6), standMat);
        step.position.set(bx, by, 0);
        root.add(step);

        const led = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, cfg.halfL * 2 + 5.6), tier % 2 === 0 ? stripA : stripB);
        led.position.set(bx - side * 1.26, by + 0.52, 0);
        root.add(led);

        // Stylized cheering crowd silhouettes along bleachers
        for (let z = -cfg.halfL; z <= cfg.halfL; z += 2.2) {
          if (Math.random() < 0.28) continue;
          const col = Math.random() > 0.5 ? 0x00e5ff : (Math.random() > 0.5 ? 0xff2a6d : 0xffd166);
          const fan = new THREE.Mesh(crowdGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.65 }));
          const baseY = by + 0.92;
          fan.position.set(bx + (Math.random() - 0.5) * 0.7, baseY, z + (Math.random() - 0.5) * 0.8);
          root.add(fan);
          crowdDots.push({ mesh: fan, baseY, phase: Math.random() * Math.PI * 2 });
        }
      }
    });
  }

  function buildSunsetRooftopDecor(root, cfg) {
    // Vibrant Setting Sun + Halo
    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(10, 36),
      new THREE.MeshBasicMaterial({ color: 0xffb347 })
    );
    sunDisc.position.set(-12, 13, 56);
    sunDisc.rotation.y = Math.PI;
    root.add(sunDisc);

    const sunHalo = new THREE.Mesh(
      new THREE.CircleGeometry(16, 36),
      new THREE.MeshBasicMaterial({ color: 0xff5e62, transparent: true, opacity: 0.25 })
    );
    sunHalo.position.set(-12, 13, 57);
    sunHalo.rotation.y = Math.PI;
    root.add(sunHalo);

    // City Skyscraper Skyline with warm glowing windows
    const bldgMat = new THREE.MeshStandardMaterial({ color: 0x1a132c, roughness: 0.75, metalness: 0.25 });
    const winMat = new THREE.MeshBasicMaterial({ color: 0xffd47a });
    const pinkSign = new THREE.MeshBasicMaterial({ color: 0xff2a6d });
    const buildings = [
      [-32, 34, 7, 24], [-22, 38, 6.5, 32], [-12, 42, 8, 28],
      [-1, 46, 7.5, 38], [9, 41, 8, 30], [19, 37, 6.5, 34], [29, 33, 8, 25],
      [-27, 12, 6, 19], [27, 10, 6, 21], [-26, -8, 6, 15], [26, -8, 6, 17]
    ];
    for (const [bx, bz, bw, bh] of buildings) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw), bldgMat);
      b.position.set(bx, bh / 2 - 4, bz);
      root.add(b);

      for (let wy = 4; wy < bh - 4; wy += 4.5) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.68, 0.32, bw + 0.14), winMat);
        strip.position.set(bx, wy, bz);
        root.add(strip);
      }
      if (bh > 29) {
        const neonRoof = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.9, 0.35, bw * 0.9), pinkSign);
        neonRoof.position.set(bx, bh - 3.8, bz);
        root.add(neonRoof);
      }
    }

    const parapetMat = new THREE.MeshStandardMaterial({ color: 0x4f3c4a, roughness: 0.85 });
    const backParapet = new THREE.Mesh(new THREE.BoxGeometry(cfg.halfW * 2 + 12, 1.5, 0.8), parapetMat);
    backParapet.position.set(0, 0.2, cfg.halfL + 4.5);
    root.add(backParapet);
  }

  function updateJumbotron(scoreA, scoreB, pot, p1Name, p2Name, flashText = '') {
    jumbotron.render(scoreA, scoreB, pot, p1Name, p2Name, flashText);
  }

  function triggerGoalFlash() {
    goalFlashT = 0.85;
  }

  function update(dt, timeSec) {
    // Subtle crowd bounce
    const excited = goalFlashT > 0 ? 3.2 : 1.0;
    for (const c of crowdDots) {
      c.mesh.position.y = c.baseY + Math.abs(Math.sin(timeSec * 3.8 * excited + c.phase)) * (0.14 * excited);
    }
    if (goalFlashT > 0) {
      goalFlashT = Math.max(0, goalFlashT - dt);
      const blink = Math.sin(timeSec * 32) > 0;
      for (const p of goalPylons) {
        p.mat.color.setHex(blink ? 0xffffff : p.baseCol);
      }
      if (goalFlashT <= 0) {
        for (const p of goalPylons) p.mat.color.setHex(p.baseCol);
      }
    }
  }

  return { buildArena, updateJumbotron, triggerGoalFlash, update };
}
