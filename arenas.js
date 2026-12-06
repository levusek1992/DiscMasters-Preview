import * as THREE from 'three';
import { createCourtPBRTextures, createNetMeshTexture, createNetCounterDisplay, createJumbotronDisplay } from './textures.js';

/**
 * Disc Jam Authentic 3D Arenas:
 *  - 'discjam': Clay/Terracotta Pro Arena (exact match to reference screenshots:
 *               industrial olive-green armored net with live central LED rally counter,
 *               ribbed steel side cages with glowing white floor LED blocks,
 *               red vs blue end-zone lighting, trapezoidal red/blue far scoreboard)
 *  - 'neon':    Futuristic Neon Cyber-Arena
 */
export function createArenaManager(scene, cfg) {
  let activeGroup = null;
  let activeLights = [];
  let goalLightStrips = [];
  let goalFlashT = 0;
  const texCache = {};
  const netCounter = createNetCounterDisplay();
  const jumbotron = createJumbotronDisplay();

  function clearActive() {
    if (activeGroup) { scene.remove(activeGroup); activeGroup = null; }
    for (const l of activeLights) scene.remove(l);
    activeLights = [];
    goalLightStrips = [];
  }

  function addLight(l) { scene.add(l); activeLights.push(l); return l; }

  function buildArena(arenaId) {
    clearActive();
    const isClassic = arenaId === 'discjam';
    const isRooftop = arenaId === 'rooftop';
    const root = new THREE.Group();
    activeGroup = root;

    scene.background = new THREE.Color(isRooftop ? 0x2a1638 : (isClassic ? 0x0b0e17 : 0x040814));
    scene.fog = new THREE.FogExp2(isRooftop ? 0x4c2444 : (isClassic ? 0x0e121f : 0x050b1c), 0.01);

    // Rich Stadium Lighting
    addLight(new THREE.HemisphereLight(isRooftop ? 0xffb87a : (isClassic ? 0xfff0dd : 0x8cb8ff), 0x1a1420, isRooftop ? 1.15 : 0.95));

    const overhead = addLight(new THREE.DirectionalLight(isRooftop ? 0xffb366 : 0xfff7eb, isRooftop ? 2.0 : 1.65));
    overhead.position.set(isRooftop ? -14 : 10, isRooftop ? 18 : 28, isRooftop ? 22 : -8);
    overhead.castShadow = true;
    overhead.shadow.mapSize.set(1024, 1024);
    overhead.shadow.camera.left = -16; overhead.shadow.camera.right = 16;
    overhead.shadow.camera.top = 18; overhead.shadow.camera.bottom = -18;

    const nearRedLight = addLight(new THREE.PointLight(isClassic ? 0xff2a3c : (isRooftop ? 0xff9f1c : 0x00e5ff), 3.0, 26));
    nearRedLight.position.set(0, 4.5, -cfg.halfL);

    const farBlueLight = addLight(new THREE.PointLight(isClassic ? 0x2668ff : (isRooftop ? 0xff5e62 : 0xff2a6d), 3.0, 26));
    farBlueLight.position.set(0, 4.5, cfg.halfL);

    // PBR Textured Court Floor
    if (!texCache[arenaId]) texCache[arenaId] = createCourtPBRTextures(arenaId);
    const pbr = texCache[arenaId];

    const sideMat = new THREE.MeshStandardMaterial({ color: 0x222630, roughness: 0.6, metalness: 0.4 });
    const topMat = new THREE.MeshStandardMaterial({
      map: pbr.map,
      roughnessMap: pbr.roughnessMap,
      bumpMap: pbr.bumpMap,
      bumpScale: 0.04,
      roughness: isClassic ? 0.66 : 0.52,
      metalness: isClassic ? 0.06 : 0.14,
      envMapIntensity: 0.14
    });
    const courtMesh = new THREE.Mesh(
      new THREE.BoxGeometry(cfg.halfW * 2, 0.6, cfg.halfL * 2),
      [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
    );
    courtMesh.position.y = -0.3;
    courtMesh.receiveShadow = true;
    root.add(courtMesh);

    // Outer Terracotta / Dark Stadium Deck
    const deck = new THREE.Mesh(
      new THREE.PlaneGeometry(100, 100),
      new THREE.MeshStandardMaterial({
        color: isClassic ? 0x6b281c : 0x081020,
        roughness: 0.82, metalness: 0.1, envMapIntensity: 0.1
      })
    );
    deck.rotation.x = -Math.PI / 2;
    deck.position.y = -0.58;
    deck.receiveShadow = true;
    root.add(deck);

    // =========================================================================
    // ICONIC INDUSTRIAL SCI-FI CENTER NET BARRIER (Image 1, 2, 3, 5!)
    // =========================================================================
    const oliveMat = new THREE.MeshStandardMaterial({ color: 0x3b6346, roughness: 0.42, metalness: 0.55 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x5c6a75, roughness: 0.35, metalness: 0.78 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1c222b, roughness: 0.45, metalness: 0.7 });
    const mintGlow = new THREE.MeshBasicMaterial({ color: 0x8affd1 });

    const netGroup = new THREE.Group();
    // Central Armored Score Module (holds the glowing digital rally number!)
    const centerBox = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.38, 0.52), oliveMat);
    centerBox.position.set(0, 0.69, 0);
    centerBox.castShadow = true;
    netGroup.add(centerBox);

    // Glowing LED Rally Counter on BOTH front & back of the net!
    const counterGeo = new THREE.PlaneGeometry(1.75, 1.15);
    const counterMat = new THREE.MeshBasicMaterial({ map: netCounter.texture });
    const counterFront = new THREE.Mesh(counterGeo, counterMat);
    counterFront.position.set(0, 0.69, -0.28);
    counterFront.rotation.y = Math.PI;
    netGroup.add(counterFront);

    const counterBack = new THREE.Mesh(counterGeo, counterMat);
    counterBack.position.set(0, 0.69, 0.28);
    netGroup.add(counterBack);

    // Mint-green glowing energy coils flanking the central rally counter (Image 3!)
    [-1.7, 1.7].forEach(cx => {
      for (let row = 0; row < 3; row++) {
        const coil = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.56), mintGlow);
        coil.position.set(cx, 0.36 + row * 0.32, 0);
        netGroup.add(coil);
      }
    });

    // Left & Right Armored Truss Wings + Hex Wire-Mesh Panels
    const netTex = createNetMeshTexture();
    const wingW = cfg.halfW - 2.6;
    [-1, 1].forEach(side => {
      const wx = side * (2.6 + wingW / 2);
      // Top & bottom olive-steel beams
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(wingW, 0.24, 0.36), oliveMat);
      topBar.position.set(wx, 1.18, 0);
      netGroup.add(topBar);

      const botBar = new THREE.Mesh(new THREE.BoxGeometry(wingW, 0.18, 0.36), steelMat);
      botBar.position.set(wx, 0.09, 0);
      netGroup.add(botBar);

      // Black rubber bumper pads on top rail
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 0.42), darkMetal);
      bumper.position.set(wx, 1.2, 0);
      netGroup.add(bumper);

      // Wire-mesh hex glass panel
      const meshPanel = new THREE.Mesh(
        new THREE.PlaneGeometry(wingW, 0.96),
        new THREE.MeshBasicMaterial({ map: netTex, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
      );
      meshPanel.position.set(wx, 0.62, 0);
      netGroup.add(meshPanel);

      // Diagonal steel truss struts (Image 1 & 2!)
      for (let i = 0; i < 3; i++) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 0.26), steelMat);
        strut.position.set(side * (3.4 + i * 1.9), 0.62, 0);
        strut.rotation.z = (i % 2 === 0 ? 0.42 : -0.42) * side;
        netGroup.add(strut);
      }

      // Heavy corner anchor block where net meets side cage
      const anchor = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.65, 1.1), oliveMat);
      anchor.position.set(side * (cfg.halfW + 0.35), 0.82, 0);
      netGroup.add(anchor);
    });
    root.add(netGroup);

    // =========================================================================
    // RIBBED STEEL SIDE CAGES + GLOWING FLOOR LED CURB BLOCKS (Image 1, 2, 5!)
    // =========================================================================
    const ledWhite = new THREE.MeshBasicMaterial({ color: 0xf4fbff });
    [-1, 1].forEach(side => {
      const wx = side * (cfg.halfW + 0.26);

      // Slanted lower curb bumper
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, cfg.halfL * 2 + 0.6), darkMetal);
      curb.position.set(wx, 0.21, 0);
      root.add(curb);

      // Upper heavy top cage rail
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, cfg.halfL * 2 + 0.6), steelMat);
      topRail.position.set(wx, 2.35, 0);
      root.add(topRail);

      // Vertical ribbed steel fence stanchions + bright glowing curb LED blocks
      for (let z = -cfg.halfL; z <= cfg.halfL; z += 1.62) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.35, 0.16), darkMetal);
        rib.position.set(wx, 1.18, z);
        root.add(rib);

        // Glowing floor-level LED block facing inward onto court!
        const ledBlock = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.72), ledWhite);
        ledBlock.position.set(wx - side * 0.28, 0.24, z);
        root.add(ledBlock);
      }

      // Team-colored neon accent strip along top of each half's cage (Red near, Blue far)
      const nearStripMat = new THREE.MeshBasicMaterial({ color: isClassic ? 0xff2a3c : 0x00e5ff });
      const nearStrip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, cfg.halfL - 0.5), nearStripMat);
      nearStrip.position.set(wx - side * 0.16, 2.15, -cfg.halfL / 2);
      root.add(nearStrip);
      goalLightStrips.push({ mat: nearStripMat, baseCol: isClassic ? 0xff2a3c : 0x00e5ff });

      const farStripMat = new THREE.MeshBasicMaterial({ color: isClassic ? 0x2668ff : 0xff2a6d });
      const farStrip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, cfg.halfL - 0.5), farStripMat);
      farStrip.position.set(wx - side * 0.16, 2.15, cfg.halfL / 2);
      root.add(farStrip);
      goalLightStrips.push({ mat: farStripMat, baseCol: isClassic ? 0x2668ff : 0xff2a6d });
    });

    // =========================================================================
    // ICONIC TRAPEZOIDAL SCOREBOARD + STADIUM BACKDROP WALL (Image 1 & 5!)
    // =========================================================================
    const jumboGroup = new THREE.Group();
    jumboGroup.position.set(0, 2.45, cfg.halfL + 4.4);
    jumboGroup.rotation.x = 0.18;
    const jumboScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(13.2, 3.25),
      new THREE.MeshBasicMaterial({ map: jumbotron.texture, transparent: true })
    );
    jumboScreen.rotation.y = Math.PI;
    jumboGroup.add(jumboScreen);
    root.add(jumboGroup);

    // Back stadium glass gallery OR Sunset Rooftop City Skyline
    if (isRooftop) {
      const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(10, 32), new THREE.MeshBasicMaterial({ color: 0xffb347 }));
      sunDisc.position.set(-10, 12, 54); sunDisc.rotation.y = Math.PI;
      root.add(sunDisc);
      const bldgMat = new THREE.MeshStandardMaterial({ color: 0x1a132c, roughness: 0.78 });
      const winMat = new THREE.MeshBasicMaterial({ color: 0xffd47a });
      [[-28, 34, 7, 22], [-18, 38, 6.5, 30], [-7, 42, 8, 26], [5, 44, 7.5, 34], [17, 38, 7, 28], [28, 33, 8, 22]].forEach(([bx, bz, bw, bh]) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw), bldgMat);
        b.position.set(bx, bh / 2 - 4, bz);
        root.add(b);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.65, 0.3, bw + 0.14), winMat);
        strip.position.set(bx, bh - 7, bz);
        root.add(strip);
      });
    } else {
      const backWall = new THREE.Mesh(
        new THREE.BoxGeometry(cfg.halfW * 2 + 18, 6.5, 1.0),
        new THREE.MeshStandardMaterial({ color: 0x121824, roughness: 0.7, metalness: 0.4 })
      );
      backWall.position.set(0, 3.0, cfg.halfL + 6.5);
      root.add(backWall);

      const galleryMat = new THREE.MeshBasicMaterial({ color: 0x385e70 });
      for (let gx = -14; gx <= 14; gx += 3.5) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.6), galleryMat);
        win.position.set(gx, 4.1, cfg.halfL + 5.95);
        win.rotation.y = Math.PI;
        root.add(win);
      }
    }

    // 4 Heavy Corner Stadium Floodlight Pylons
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.1, 10.5, 1.1), darkMetal);
      pylon.position.set(sx * (cfg.halfW + 1.8), 5.2, sz * (cfg.halfL + 1.2));
      root.add(pylon);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.9), ledWhite);
      lamp.position.set(sx * (cfg.halfW + 1.8), 10.5, sz * (cfg.halfL + 1.2));
      root.add(lamp);
    });

    scene.add(root);
  }

  function updateJumbotron(scoreA, scoreB, pot, p1Name, p2Name, flashText = '') {
    jumbotron.render(scoreA, scoreB, pot, p1Name, p2Name, flashText);
    netCounter.render(pot);
  }

  function triggerGoalFlash() { goalFlashT = 0.85; }

  function update(dt, timeSec) {
    if (goalFlashT > 0) {
      goalFlashT = Math.max(0, goalFlashT - dt);
      const blink = Math.sin(timeSec * 32) > 0;
      for (const s of goalLightStrips) s.mat.color.setHex(blink ? 0xffffff : s.baseCol);
      if (goalFlashT <= 0) {
        for (const s of goalLightStrips) s.mat.color.setHex(s.baseCol);
      }
    }
  }

  return { buildArena, updateJumbotron, triggerGoalFlash, update };
}
