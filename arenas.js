import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { createCourtPBRTextures, createHexWallTexture, createNetMeshTexture } from './textures.js';

/**
 * Builds and hot-swaps between two full 3D arenas:
 *  - 'neon': Neon Cyber-Stadium (Disc Jam futuristic arena with hex glass, floodlights, stands)
 *  - 'rooftop': Sunset Rooftop (US-Open concrete court, golden hour sun, city skyscraper skyline)
 */
export function createArenaManager(scene, cfg) {
  let activeGroup = null;
  let activeLights = [];
  const texCache = {};

  function clearActive() {
    if (activeGroup) {
      scene.remove(activeGroup);
      activeGroup = null;
    }
    for (const l of activeLights) scene.remove(l);
    activeLights = [];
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

    // Sky & Fog
    if (isNeon) {
      scene.background = new THREE.Color(0x050914);
      scene.fog = new THREE.FogExp2(0x050914, 0.013);
    } else {
      scene.background = new THREE.Color(0x2d1b3d);
      scene.fog = new THREE.FogExp2(0x4a2444, 0.011);
    }

    // Lighting tailored per arena
    if (isNeon) {
      addLight(new THREE.AmbientLight(0x7292ff, 0.72));
      const sun = addLight(new THREE.DirectionalLight(0xeef6ff, 1.45));
      sun.position.set(12, 26, -10);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);

      const rimA = addLight(new THREE.PointLight(0x00e5ff, 3.0, 34));
      rimA.position.set(0, 7, -13);
      const rimB = addLight(new THREE.PointLight(0xff2a6d, 3.0, 34));
      rimB.position.set(0, 7, 13);
    } else {
      addLight(new THREE.AmbientLight(0xffb085, 0.85));
      const sunsetSun = addLight(new THREE.DirectionalLight(0xffb56b, 2.0));
      sunsetSun.position.set(-18, 16, 26);
      sunsetSun.castShadow = true;
      sunsetSun.shadow.mapSize.set(1024, 1024);

      const fill = addLight(new THREE.DirectionalLight(0x7c8dff, 0.65));
      fill.position.set(16, 12, -16);
    }

    // Court floor with real PBR textures
    if (!texCache[arenaId]) texCache[arenaId] = createCourtPBRTextures(arenaId);
    const pbr = texCache[arenaId];
    const courtGeo = new THREE.BoxGeometry(cfg.halfW * 2, 0.6, cfg.halfL * 2);
    const sideMat = new THREE.MeshStandardMaterial({
      color: isNeon ? 0x101c34 : 0x5c362e,
      roughness: 0.6,
      metalness: 0.25
    });
    const topMat = new THREE.MeshStandardMaterial({
      map: pbr.map,
      roughnessMap: pbr.roughnessMap,
      bumpMap: pbr.bumpMap,
      bumpScale: isNeon ? 0.03 : 0.06,
      roughness: isNeon ? 0.42 : 0.78,
      metalness: isNeon ? 0.22 : 0.05
    });
    const courtMesh = new THREE.Mesh(courtGeo, [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
    courtMesh.position.y = -0.3;
    courtMesh.receiveShadow = true;
    root.add(courtMesh);

    // Outer apron / deck surrounding court
    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(90, 90),
      new THREE.MeshStandardMaterial({
        color: isNeon ? 0x070d1c : 0x3b2c35,
        roughness: 0.85,
        metalness: 0.1
      })
    );
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = -0.58;
    apron.receiveShadow = true;
    root.add(apron);

    // Center Net (textured mesh + glowing top tape + posts)
    const netColor = isNeon ? '#00e5ff' : '#ffffff';
    const netTex = createNetMeshTexture(netColor);
    const netMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(cfg.halfW * 2, 1.15),
      new THREE.MeshBasicMaterial({
        map: netTex,
        transparent: true,
        opacity: isNeon ? 0.75 : 0.88,
        side: THREE.DoubleSide
      })
    );
    netMesh.position.set(0, 0.58, 0);
    root.add(netMesh);

    const netTop = new THREE.Mesh(
      new THREE.BoxGeometry(cfg.halfW * 2 + 0.5, 0.14, 0.18),
      new THREE.MeshBasicMaterial({ color: isNeon ? 0x7df5ff : 0xffd166 })
    );
    netTop.position.set(0, 1.18, 0);
    root.add(netTop);

    // Side Energy / Glass Walls + Structural Pillars
    const hexTex = createHexWallTexture(isNeon ? '#00e5ff' : '#ffb703');
    [-1, 1].forEach(side => {
      const wx = side * (cfg.halfW + 0.18);

      // Lower solid bumper base
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.55, cfg.halfL * 2 + 0.4),
        new THREE.MeshStandardMaterial({
          color: isNeon ? 0x162442 : 0x4b3b47,
          roughness: 0.35,
          metalness: 0.65
        })
      );
      base.position.set(wx, 0.275, 0);
      root.add(base);

      // Upper translucent hex energy glass
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 1.25, cfg.halfL * 2),
        new THREE.MeshBasicMaterial({
          map: hexTex,
          transparent: true,
          opacity: isNeon ? 0.72 : 0.45,
          side: THREE.DoubleSide
        })
      );
      glass.position.set(wx, 1.15, 0);
      root.add(glass);

      // Top neon rail
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.1, cfg.halfL * 2 + 0.4),
        new THREE.MeshBasicMaterial({ color: isNeon ? 0x00e5ff : 0xff9f1c })
      );
      rail.position.set(wx, 1.8, 0);
      root.add(rail);

      // Vertical metal posts along side wall
      for (let z = -cfg.halfL; z <= cfg.halfL; z += cfg.halfL / 2) {
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.38, 1.95, 0.38),
          new THREE.MeshStandardMaterial({ color: 0x26344d, metalness: 0.7, roughness: 0.3 })
        );
        post.position.set(wx, 0.97, z);
        root.add(post);
      }
    });

    // Arena-specific stadium environment
    if (isNeon) {
      buildNeonStadiumDecor(root, cfg);
    } else {
      buildSunsetRooftopDecor(root, cfg);
    }

    scene.add(root);
  }

  function buildNeonStadiumDecor(root, cfg) {
    // 4 Corner Floodlight Towers
    const towerMat = new THREE.MeshStandardMaterial({ color: 0x1a2640, metalness: 0.75, roughness: 0.3 });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xdffbff });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const tx = sx * (cfg.halfW + 4.5);
      const tz = sz * (cfg.halfL + 3.2);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 13, 8), towerMat);
      pole.position.set(tx, 6.5, tz);
      root.add(pole);

      const head = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 0.6), lampMat);
      head.position.set(tx, 12.8, tz);
      head.lookAt(0, 0, 0);
      root.add(head);
    });

    // Tiered Stadium Bleachers on Left, Right, and Far Back
    const standMat = new THREE.MeshStandardMaterial({ color: 0x0d162a, roughness: 0.65, metalness: 0.2 });
    const stripA = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
    const stripB = new THREE.MeshBasicMaterial({ color: 0xff2a6d });

    [-1, 1].forEach(side => {
      for (let tier = 0; tier < 3; tier++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, cfg.halfL * 2 + 4), standMat);
        step.position.set(side * (cfg.halfW + 4.8 + tier * 2.3), 0.55 + tier * 1.15, 0);
        root.add(step);

        const led = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, cfg.halfL * 2 + 3.6), tier % 2 === 0 ? stripA : stripB);
        led.position.set(side * (cfg.halfW + 3.65 + tier * 2.3), 1.05 + tier * 1.15, 0);
        root.add(led);
      }
    });

    // Far Jumbotron Archway
    const arch = new THREE.Mesh(new THREE.BoxGeometry(16, 3.2, 0.9), standMat);
    arch.position.set(0, 8.2, cfg.halfL + 6.5);
    root.add(arch);
    const screenGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(14.5, 2.2),
      new THREE.MeshBasicMaterial({ color: 0x10294d })
    );
    screenGlow.position.set(0, 8.2, cfg.halfL + 6.0);
    screenGlow.rotation.y = Math.PI;
    root.add(screenGlow);
    const archBorder = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.18, 0.25), stripB);
    archBorder.position.set(0, 6.7, cfg.halfL + 6.0);
    root.add(archBorder);
  }

  function buildSunsetRooftopDecor(root, cfg) {
    // Glowing Setting Sun Disk on Far Horizon
    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(9.5, 32),
      new THREE.MeshBasicMaterial({ color: 0xff9e44 })
    );
    sunDisc.position.set(-10, 12, 54);
    sunDisc.rotation.y = Math.PI;
    root.add(sunDisc);

    // City Skyscraper Skyline Silhouette with Lit Windows
    const bldgMat = new THREE.MeshStandardMaterial({ color: 0x1d1630, roughness: 0.85, metalness: 0.15 });
    const winMat = new THREE.MeshBasicMaterial({ color: 0xffd27d });
    const buildings = [
      [-30, 34, 7, 22], [-21, 38, 6, 30], [-12, 42, 8, 26],
      [-2, 45, 7, 36], [8, 40, 8, 28], [18, 37, 6, 32], [28, 33, 8, 24],
      [-26, 12, 6, 18], [26, 10, 6, 20], [-25, -8, 6, 14], [25, -8, 6, 16]
    ];
    for (const [bx, bz, bw, bh] of buildings) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw), bldgMat);
      b.position.set(bx, bh / 2 - 4, bz);
      root.add(b);

      // Accent warm window strip
      const strip = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.65, 0.28, bw + 0.15), winMat);
      strip.position.set(bx, bh - 6.5, bz);
      root.add(strip);
    }

    // Rooftop Concrete Parapet Wall
    const parapetMat = new THREE.MeshStandardMaterial({ color: 0x52404c, roughness: 0.9 });
    const backParapet = new THREE.Mesh(new THREE.BoxGeometry(cfg.halfW * 2 + 10, 1.4, 0.8), parapetMat);
    backParapet.position.set(0, 0.2, cfg.halfL + 4.5);
    root.add(backParapet);
  }

  return { buildArena };
}
