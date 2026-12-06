import * as THREE from 'three';
import {
  createCourtPBRTextures,
  createNetMeshTexture,
  createNetCounterDisplay,
  createJumbotronDisplay,
  createScrollingRibbonTexture
} from './textures.js';

/**
 * PC-Quality Living 3D Stadium Arenas:
 * - Animated scrolling 3-wall LED sponsor ribbon
 * - Massive mid-court olive/steel anchor towers with top stadium beacons (exact match to Disc Jam!)
 * - Angled red/blue cage bracing & intense floor LED curb glow
 * - Rising steam/mist vents at the base of the net barrier
 * - Animated plasma arcs inside the green net coils
 * - Hovering sideline camera drone, drifting atmospheric dust motes, & crowd camera flashes
 */
export function createArenaManager(scene, cfg) {
  let activeGroup = null;
  let activeLights = [];
  let goalLightStrips = [];
  let ribbonTex = null;
  let steamPuffs = [];
  let plasmaArcs = [];
  let flashDots = [];
  let dustPoints = null;
  let camDrone = null;
  let goalFlashT = 0;

  const texCache = {};
  const netCounter = createNetCounterDisplay();
  const jumbotron = createJumbotronDisplay();

  function clearActive() {
    if (activeGroup) { scene.remove(activeGroup); activeGroup = null; }
    for (const l of activeLights) scene.remove(l);
    activeLights = [];
    goalLightStrips = [];
    steamPuffs = [];
    plasmaArcs = [];
    flashDots = [];
    dustPoints = null;
    camDrone = null;
  }

  function addLight(l) { scene.add(l); activeLights.push(l); return l; }

  function buildArena(arenaId) {
    clearActive();
    const isClassic = arenaId === 'discjam';
    const isRooftop = arenaId === 'rooftop';
    const root = new THREE.Group();
    activeGroup = root;

    scene.background = new THREE.Color(isRooftop ? 0x261336 : (isClassic ? 0x090c14 : 0x040814));
    scene.fog = new THREE.FogExp2(isRooftop ? 0x452040 : (isClassic ? 0x0c101c : 0x050b1c), 0.0095);

    // PC-Grade Multi-Point Stadium Lighting (warm key + crisp red/blue sideline LED bounce)
    addLight(new THREE.HemisphereLight(isRooftop ? 0xffbe85 : (isClassic ? 0xfff3e2 : 0x90beff), 0x16121e, isRooftop ? 1.15 : 0.92));

    const overhead = addLight(new THREE.DirectionalLight(isRooftop ? 0xffb366 : 0xfff8ee, isRooftop ? 2.1 : 1.75));
    overhead.position.set(isRooftop ? -14 : 11, isRooftop ? 19 : 26, isRooftop ? 22 : -9);
    overhead.castShadow = true;
    overhead.shadow.mapSize.set(2048, 2048);
    overhead.shadow.bias = -0.0004;
    overhead.shadow.camera.left = -16; overhead.shadow.camera.right = 16;
    overhead.shadow.camera.top = 18; overhead.shadow.camera.bottom = -18;

    // Red/Blue sideline floor spill lights (gives the rich glowing edge bounce from the screenshot!)
    const nearCol = isClassic ? 0xff2238 : (isRooftop ? 0xff9f1c : 0x00e5ff);
    const farCol  = isClassic ? 0x1e66ff : (isRooftop ? 0xff5e62 : 0xff2a6d);
    [-1, 1].forEach(s => {
      const nl = addLight(new THREE.PointLight(nearCol, 2.4, 15));
      nl.position.set(s * (cfg.halfW - 0.3), 1.4, -cfg.halfL * 0.55);
      const fl = addLight(new THREE.PointLight(farCol, 2.4, 15));
      fl.position.set(s * (cfg.halfW - 0.3), 1.4, cfg.halfL * 0.55);
    });

    // PBR Textured Court Floor
    if (!texCache[arenaId]) texCache[arenaId] = createCourtPBRTextures(arenaId);
    const pbr = texCache[arenaId];
    const sideMat = new THREE.MeshStandardMaterial({ color: 0x1e242e, roughness: 0.55, metalness: 0.45 });
    const topMat = new THREE.MeshStandardMaterial({
      map: pbr.map, roughnessMap: pbr.roughnessMap, bumpMap: pbr.bumpMap,
      bumpScale: 0.045, roughness: isClassic ? 0.62 : 0.5, metalness: isClassic ? 0.08 : 0.16,
      envMapIntensity: 0.15
    });
    const courtMesh = new THREE.Mesh(
      new THREE.BoxGeometry(cfg.halfW * 2, 0.6, cfg.halfL * 2),
      [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
    );
    courtMesh.position.y = -0.3;
    courtMesh.receiveShadow = true;
    root.add(courtMesh);

    const deck = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 110),
      new THREE.MeshStandardMaterial({
        color: isClassic ? 0x5c2017 : (isRooftop ? 0x362432 : 0x070e1d),
        roughness: 0.8, metalness: 0.12, envMapIntensity: 0.1
      })
    );
    deck.rotation.x = -Math.PI / 2;
    deck.position.y = -0.58;
    deck.receiveShadow = true;
    root.add(deck);

    // =========================================================================
    // 1. INDUSTRIAL ARMORED CENTER NET + LIVE COUNTER + STEAM VENTS + PLASMA ARCS
    // =========================================================================
    const oliveMat = new THREE.MeshStandardMaterial({ color: 0x3b6346, roughness: 0.38, metalness: 0.58 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x677785, roughness: 0.3, metalness: 0.82 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1a202a, roughness: 0.42, metalness: 0.72 });
    const mintGlow = new THREE.MeshBasicMaterial({ color: 0x7cffc8 });

    const netGroup = new THREE.Group();
    const centerBox = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.44, 0.58), oliveMat);
    centerBox.position.set(0, 0.72, 0);
    centerBox.castShadow = true;
    netGroup.add(centerBox);

    // Beveled metallic frame plates on center module
    [-2.55, 2.55].forEach(bx => {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.56, 0.66), steelMat);
      cap.position.set(bx, 0.76, 0);
      netGroup.add(cap);
    });

    // Live LED Rally Counter (front & back)
    const counterGeo = new THREE.PlaneGeometry(1.85, 1.2);
    const counterMat = new THREE.MeshBasicMaterial({ map: netCounter.texture });
    const counterFront = new THREE.Mesh(counterGeo, counterMat);
    counterFront.position.set(0, 0.72, -0.31); counterFront.rotation.y = Math.PI;
    netGroup.add(counterFront);
    const counterBack = new THREE.Mesh(counterGeo, counterMat);
    counterBack.position.set(0, 0.72, 0.31);
    netGroup.add(counterBack);

    // Animated pulsing plasma arcs inside the green energy coils!
    [-1.75, 1.75].forEach(cx => {
      for (let row = 0; row < 3; row++) {
        const arcMat = new THREE.MeshBasicMaterial({ color: 0x8cffd6, transparent: true, opacity: 0.9 });
        const coil = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.09, 0.62), arcMat);
        coil.position.set(cx, 0.36 + row * 0.34, 0);
        netGroup.add(coil);
        plasmaArcs.push({ mat: arcMat, mesh: coil, baseY: coil.position.y, phase: cx + row * 1.7 });
      }
    });

    // Rising Steam / Mist Plumes at base of center net (just like the screenshot!)
    const steamGeo = new THREE.SphereGeometry(0.42, 8, 8);
    for (let i = 0; i < 14; i++) {
      const sm = new THREE.Mesh(
        steamGeo,
        new THREE.MeshBasicMaterial({ color: 0xdff8ff, transparent: true, opacity: 0.16, depthWrite: false })
      );
      const sx = (Math.random() - 0.5) * 6.2;
      sm.position.set(sx, 0.15 + Math.random() * 0.8, (Math.random() - 0.5) * 0.9);
      netGroup.add(sm);
      steamPuffs.push({ mesh: sm, sx, life: Math.random(), spd: 0.45 + Math.random() * 0.45 });
    }

    // Left & Right Armored Truss Wings
    const netTex = createNetMeshTexture();
    const wingW = cfg.halfW - 2.7;
    [-1, 1].forEach(side => {
      const wx = side * (2.7 + wingW / 2);
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(wingW, 0.25, 0.38), oliveMat);
      topBar.position.set(wx, 1.22, 0); netGroup.add(topBar);
      const botBar = new THREE.Mesh(new THREE.BoxGeometry(wingW, 0.18, 0.38), steelMat);
      botBar.position.set(wx, 0.09, 0); netGroup.add(botBar);
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.3, 0.46), darkMetal);
      bumper.position.set(wx, 1.24, 0); netGroup.add(bumper);

      const meshPanel = new THREE.Mesh(
        new THREE.PlaneGeometry(wingW, 1.0),
        new THREE.MeshBasicMaterial({ map: netTex, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
      );
      meshPanel.position.set(wx, 0.64, 0); netGroup.add(meshPanel);

      for (let i = 0; i < 3; i++) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.28, 0.28), steelMat);
        strut.position.set(side * (3.5 + i * 1.9), 0.64, 0);
        strut.rotation.z = (i % 2 === 0 ? 0.42 : -0.42) * side;
        netGroup.add(strut);
      }

      // MASSIVE MID-COURT OLIVE & STEEL ANCHOR TOWERS (Iconic Disc Jam PC detail!)
      const towerX = side * (cfg.halfW + 0.95);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(1.45, 4.4, 2.2), oliveMat);
      tower.position.set(towerX, 2.2, 0); tower.castShadow = true;
      netGroup.add(tower);
      const towerTrim = new THREE.Mesh(new THREE.BoxGeometry(1.55, 3.6, 0.8), steelMat);
      towerTrim.position.set(towerX, 2.0, 0);
      netGroup.add(towerTrim);
      const towerGlow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.4, 0.45), mintGlow);
      towerGlow.position.set(towerX - side * 0.74, 2.1, 0);
      netGroup.add(towerGlow);
    });
    root.add(netGroup);

    // =========================================================================
    // 2. DETAILED RIBBED STEEL SIDE CAGES + RED/BLUE BRACING + FLOOR LED BLOCKS
    // =========================================================================
    const ledWhite = new THREE.MeshBasicMaterial({ color: 0xf7fcff });
    [-1, 1].forEach(side => {
      const wx = side * (cfg.halfW + 0.28);

      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.44, cfg.halfL * 2 + 0.8), darkMetal);
      curb.position.set(wx, 0.22, 0); root.add(curb);

      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, cfg.halfL * 2 + 0.8), steelMat);
      topRail.position.set(wx, 2.45, 0); root.add(topRail);

      const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, cfg.halfL * 2 + 0.6), darkMetal);
      midRail.position.set(wx, 1.38, 0); root.add(midRail);

      for (let z = -cfg.halfL; z <= cfg.halfL; z += 1.48) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.48, 0.16), darkMetal);
        rib.position.set(wx, 1.24, z); root.add(rib);

        // Angled outer red/blue bracing pipes (visible in screenshot!)
        const braceCol = z < 0 ? nearCol : farCol;
        const brace = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.055, 2.2, 6),
          new THREE.MeshStandardMaterial({ color: braceCol, metalness: 0.6, roughness: 0.3 })
        );
        brace.position.set(wx + side * 0.42, 1.1, z);
        brace.rotation.z = side * 0.28;
        root.add(brace);

        // Bright glowing white floor LED curb blocks!
        const ledBlock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.78), ledWhite);
        ledBlock.position.set(wx - side * 0.3, 0.24, z); root.add(ledBlock);
      }

      // Team neon strips along cage top
      const nearStripMat = new THREE.MeshBasicMaterial({ color: nearCol });
      const nearStrip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, cfg.halfL - 0.6), nearStripMat);
      nearStrip.position.set(wx - side * 0.18, 2.22, -cfg.halfL / 2); root.add(nearStrip);
      goalLightStrips.push({ mat: nearStripMat, baseCol: nearCol });

      const farStripMat = new THREE.MeshBasicMaterial({ color: farCol });
      const farStrip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, cfg.halfL - 0.6), farStripMat);
      farStrip.position.set(wx - side * 0.18, 2.22, cfg.halfL / 2); root.add(farStrip);
      goalLightStrips.push({ mat: farStripMat, baseCol: farCol });
    });

    // =========================================================================
    // 3. TRAPEZOIDAL SCOREBOARD + SCROLLING 3-WALL LED RIBBON + LIVING STADIUM
    // =========================================================================
    const jumboGroup = new THREE.Group();
    jumboGroup.position.set(0, 2.2, cfg.halfL + 4.0);
    jumboGroup.rotation.x = 0.14;
    const jumboScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(12.6, 3.05),
      new THREE.MeshBasicMaterial({ map: jumbotron.texture, transparent: true })
    );
    jumboScreen.rotation.y = Math.PI;
    jumboGroup.add(jumboScreen);
    root.add(jumboGroup);

    // Animated Scrolling LED Sponsor Ribbon wrapping back + left + right stadium walls!
    ribbonTex = createScrollingRibbonTexture();
    const ribbonMat = new THREE.MeshBasicMaterial({ map: ribbonTex });
    const backRibbon = new THREE.Mesh(new THREE.PlaneGeometry(36, 1.25), ribbonMat);
    backRibbon.position.set(0, 5.2, cfg.halfL + 5.7);
    backRibbon.rotation.y = Math.PI;
    root.add(backRibbon);

    [-1, 1].forEach(side => {
      const sideRib = new THREE.Mesh(new THREE.PlaneGeometry(34, 1.25), ribbonMat);
      sideRib.position.set(side * (cfg.halfW + 6.8), 5.2, 1.5);
      sideRib.rotation.y = -side * Math.PI / 2;
      root.add(sideRib);
    });

    if (isRooftop) {
      const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(10, 32), new THREE.MeshBasicMaterial({ color: 0xffb347 }));
      sunDisc.position.set(-10, 12, 54); sunDisc.rotation.y = Math.PI; root.add(sunDisc);
      const bldgMat = new THREE.MeshStandardMaterial({ color: 0x1a132c, roughness: 0.78 });
      const winMat = new THREE.MeshBasicMaterial({ color: 0xffd47a });
      [[-28, 34, 7, 22], [-18, 38, 6.5, 30], [-7, 42, 8, 26], [5, 44, 7.5, 34], [17, 38, 7, 28], [28, 33, 8, 22]].forEach(([bx, bz, bw, bh]) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw), bldgMat);
        b.position.set(bx, bh / 2 - 4, bz); root.add(b);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.65, 0.3, bw + 0.14), winMat);
        strip.position.set(bx, bh - 7, bz); root.add(strip);
      });
    } else {
      const backWall = new THREE.Mesh(
        new THREE.BoxGeometry(cfg.halfW * 2 + 22, 8.5, 1.2),
        new THREE.MeshStandardMaterial({ color: 0x0f1522, roughness: 0.65, metalness: 0.45 })
      );
      backWall.position.set(0, 3.8, cfg.halfL + 6.4); root.add(backWall);

      // Illuminated VIP glass gallery windows + animated crowd camera flashes!
      const galleryMat = new THREE.MeshBasicMaterial({ color: 0x3b6678 });
      for (let gx = -16; gx <= 16; gx += 3.2) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.2), galleryMat);
        win.position.set(gx, 3.1, cfg.halfL + 5.75); win.rotation.y = Math.PI; root.add(win);
      }

      // Crowd camera flash strobes around the upper stadium stands
      const flashGeo = new THREE.SphereGeometry(0.16, 6, 6);
      for (let i = 0; i < 18; i++) {
        const fm = new THREE.Mesh(flashGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }));
        const onSide = i >= 8;
        if (onSide) {
          const s = i % 2 === 0 ? -1 : 1;
          fm.position.set(s * (cfg.halfW + 6.2), 3.0 + Math.random() * 2.2, (Math.random() - 0.5) * 24);
        } else {
          fm.position.set((Math.random() - 0.5) * 28, 3.0 + Math.random() * 2.0, cfg.halfL + 5.4);
        }
        root.add(fm);
        flashDots.push({ mesh: fm, nextT: Math.random() * 4, life: 0 });
      }
    }

    // 4 Corner Floodlight Pylons with Glowing Lantern Heads (Image 5!)
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const px = sx * (cfg.halfW + 2.1), pz = sz * (cfg.halfL + 1.4);
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.15, 8.8, 1.15), darkMetal);
      pylon.position.set(px, 4.4, pz); root.add(pylon);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.35, 1.0), ledWhite);
      lamp.position.set(px, 8.8, pz); root.add(lamp);
    });

    // Hovering Live Broadcast Camera Drone patrolling the sideline!
    camDrone = new THREE.Group();
    const droneBody = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), darkMetal);
    const droneLens = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), new THREE.MeshBasicMaterial({ color: 0x00e5ff }));
    droneLens.position.set(-0.24, -0.05, 0);
    const droneRing = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.04, 8, 20), new THREE.MeshBasicMaterial({ color: 0xff4d6d }));
    droneRing.rotation.x = Math.PI / 2;
    camDrone.add(droneBody, droneLens, droneRing);
    camDrone.position.set(cfg.halfW + 2.4, 4.8, 0);
    root.add(camDrone);

    // Drifting Atmospheric Stadium Dust Motes
    const dustCount = 120;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3]     = (Math.random() - 0.5) * 24;
      dustPos[i * 3 + 1] = 0.8 + Math.random() * 8.5;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 28;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    dustPoints = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({ color: 0xffe6cc, size: 0.11, transparent: true, opacity: 0.35, depthWrite: false })
    );
    root.add(dustPoints);

    scene.add(root);
  }

  function updateJumbotron(scoreA, scoreB, pot, p1Name, p2Name, flashText = '') {
    jumbotron.render(scoreA, scoreB, pot, p1Name, p2Name, flashText);
    netCounter.render(pot);
  }

  function triggerGoalFlash() { goalFlashT = 1.0; }

  function update(dt, timeSec) {
    // 1. Scroll 3-wall LED sponsor ribbon continuously
    if (ribbonTex) ribbonTex.offset.x = (timeSec * 0.12) % 1;

    // 2. Animate rising steam/mist puffs at base of net
    for (const sp of steamPuffs) {
      sp.life += dt * sp.spd;
      if (sp.life >= 1) sp.life -= 1;
      sp.mesh.position.y = 0.12 + sp.life * 1.15;
      sp.mesh.position.x = sp.sx + Math.sin(timeSec * 2 + sp.sx) * 0.25;
      const sc = 0.5 + sp.life * 1.3;
      sp.mesh.scale.set(sc, sc * 0.7, sc);
      sp.mesh.material.opacity = Math.sin(sp.life * Math.PI) * 0.18;
    }

    // 3. Animate crackling green plasma arcs in net coils
    for (const a of plasmaArcs) {
      a.mat.opacity = 0.65 + Math.sin(timeSec * 24 + a.phase) * 0.35;
      a.mesh.position.y = a.baseY + Math.sin(timeSec * 30 + a.phase) * 0.015;
    }

    // 4. Hover & patrol broadcast camera drone
    if (camDrone) {
      camDrone.position.z = Math.sin(timeSec * 0.45) * 9.5;
      camDrone.position.y = 4.6 + Math.sin(timeSec * 2.1) * 0.35;
      camDrone.lookAt(0, 1.2, camDrone.position.z * 0.5);
    }

    // 5. Gently drift atmospheric stadium dust motes
    if (dustPoints) {
      dustPoints.rotation.y = timeSec * 0.025;
      dustPoints.position.y = Math.sin(timeSec * 0.5) * 0.25;
    }

    // 6. Crowd camera flashes (intensify on goal!)
    for (const f of flashDots) {
      if (f.life > 0) {
        f.life -= dt * 5;
        f.mesh.material.opacity = Math.max(0, f.life);
      } else {
        f.nextT -= dt * (goalFlashT > 0 ? 5.5 : 1.0);
        if (f.nextT <= 0) {
          f.life = 1.0;
          f.nextT = 1.2 + Math.random() * 4.5;
        }
      }
    }

    // 7. Goal celebration light strobe
    if (goalFlashT > 0) {
      goalFlashT = Math.max(0, goalFlashT - dt);
      const blink = Math.sin(timeSec * 34) > 0;
      for (const s of goalLightStrips) s.mat.color.setHex(blink ? 0xffffff : s.baseCol);
      if (goalFlashT <= 0) {
        for (const s of goalLightStrips) s.mat.color.setHex(s.baseCol);
      }
    }
  }

  return { buildArena, updateJumbotron, triggerGoalFlash, update };
}
