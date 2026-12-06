import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function addSurfaceGrain(ctx, w, h, alpha = 0.055, count = 30000) {
  for (let i = 0; i < count; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const v = Math.random() > 0.45 ? 255 : 20;
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha * Math.random()})`;
    ctx.fillRect(x, y, 2, 2);
  }
}

function addScuffMarks(ctx, w, h, color, count = 65) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    ctx.lineWidth = 1.4 + Math.random() * 2.4;
    ctx.beginPath();
    const sx = w * (0.1 + Math.random() * 0.8);
    const sy = h * (0.12 + Math.random() * 0.76);
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + (Math.random() - 0.5) * 40, sy + (Math.random() - 0.5) * 40, sx + (Math.random() - 0.5) * 65, sy + (Math.random() - 0.5) * 65);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDiagonalStripes(ctx, x, y, w, h, color) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = color;
  for (let sx = x - h; sx < x + w + h; sx += 44) {
    ctx.beginPath();
    ctx.moveTo(sx, y + h);
    ctx.lineTo(sx + 20, y + h);
    ctx.lineTo(sx + 20 + h * 0.8, y);
    ctx.lineTo(sx + h * 0.8, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawBullseye(ctx, cx, cy, teamColor) {
  ctx.save();
  // Outer white ring
  ctx.fillStyle = '#f5f7fa';
  ctx.beginPath(); ctx.arc(cx, cy, 86, 0, Math.PI * 2); ctx.fill();
  // Team ring
  ctx.fillStyle = teamColor;
  ctx.beginPath(); ctx.arc(cx, cy, 74, 0, Math.PI * 2); ctx.fill();
  // Inner dark ring
  ctx.fillStyle = 'rgba(10,14,22,0.45)';
  ctx.beginPath(); ctx.arc(cx, cy, 52, 0, Math.PI * 2); ctx.fill();
  // Center white disc
  ctx.fillStyle = '#f5f7fa';
  ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.fill();
  // Cardinal ticks
  ctx.fillStyle = '#f5f7fa';
  ctx.fillRect(cx - 96, cy - 4, 16, 8);
  ctx.fillRect(cx + 80, cy - 4, 16, 8);
  ctx.restore();
}

function drawDiscJamCourt(ctx, W, H, baseImg = null) {
  // 1. Vibrant Terracotta / Clay-Orange athletic base (from reference screenshots!)
  if (baseImg) {
    const pat = ctx.createPattern(baseImg, 'repeat');
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, W, H);
    // Warm clay tint unify pass
    ctx.fillStyle = 'rgba(206, 94, 46, 0.28)';
    ctx.fillRect(0, 0, W, H);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#c25128');
    grad.addColorStop(0.5, '#d36234');
    grad.addColorStop(1, '#c25128');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    addSurfaceGrain(ctx, W, H, 0.08, 40000);
  }
  addScuffMarks(ctx, W, H, 'rgba(35, 16, 8, 0.14)', 75);

  const marginX = 56;
  const endH = 124;

  // 2. FAR END-ZONE (ROYAL BLUE - Team Bravo)
  ctx.fillStyle = '#183f8c';
  ctx.fillRect(marginX, 0, W - marginX * 2, endH);
  drawDiagonalStripes(ctx, marginX, endH, W - marginX * 2, 24, 'rgba(255,255,255,0.88)');

  // 3. NEAR END-ZONE (CRIMSON RED - Team Alpha)
  ctx.fillStyle = '#a81c28';
  ctx.fillRect(marginX, H - endH, W - marginX * 2, endH);
  drawDiagonalStripes(ctx, marginX, H - endH - 24, W - marginX * 2, 24, 'rgba(255,255,255,0.88)');

  // End-zone "DISC MASTERS" typography
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = 'italic 900 54px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DISC MASTERS', W / 2, endH * 0.52);
  ctx.translate(W / 2, H - endH * 0.52);
  ctx.rotate(Math.PI);
  ctx.fillText('DISC MASTERS', 0, 0);
  ctx.restore();

  // 4. Center Semi-Circles (Blue top half, Red bottom half — iconic Disc Jam!)
  ctx.save();
  // Blue far semi-circle
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 215, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = '#183f8c';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#f5f7fa';
  ctx.stroke();

  // Red near semi-circle
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 215, 0, Math.PI);
  ctx.closePath();
  ctx.fillStyle = '#a81c28';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#f5f7fa';
  ctx.stroke();
  ctx.restore();

  // 5. Crisp White Court Markings
  ctx.strokeStyle = '#f4f6fa';
  ctx.lineWidth = 10;
  ctx.strokeRect(marginX, endH, W - marginX * 2, H - endH * 2);

  // Mid-court service lines & center dividers
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(marginX, H * 0.29); ctx.lineTo(W - marginX, H * 0.29);
  ctx.moveTo(marginX, H * 0.71); ctx.lineTo(W - marginX, H * 0.71);
  ctx.moveTo(W / 2, endH); ctx.lineTo(W / 2, H - endH);
  ctx.stroke();

  // 6. Serve Bullseyes (Blue far, Red near — exact match to Image 1 & 5!)
  drawBullseye(ctx, W / 2, H * 0.21, '#183f8c');
  drawBullseye(ctx, W / 2, H * 0.79, '#a81c28');

  // 7. Crisp White Sideline Decals (like ICON / High Horse in screenshots)
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.font = 'italic 900 32px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  [[104, H * 0.36, -Math.PI / 2], [W - 104, H * 0.36, Math.PI / 2],
   [104, H * 0.64, -Math.PI / 2], [W - 104, H * 0.64, Math.PI / 2]].forEach(([x, y, rot], idx) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillText(idx % 2 === 0 ? 'DISC PRO' : 'MASTERS', 0, 0);
    ctx.restore();
  });
  ctx.restore();
}

export function createCourtPBRTextures(arenaId) {
  const W = 1024, H = 1536;
  const albedoCanvas = makeCanvas(W, H);
  const ctx = albedoCanvas.getContext('2d');

  const albedoTex = new THREE.CanvasTexture(albedoCanvas);
  albedoTex.colorSpace = THREE.SRGBColorSpace;
  albedoTex.anisotropy = 8;

  if (arenaId === 'discjam') {
    drawDiscJamCourt(ctx, W, H, null);
    albedoTex.needsUpdate = true;

    const img = new Image();
    img.onload = () => {
      drawDiscJamCourt(ctx, W, H, img);
      albedoTex.needsUpdate = true;
    };
    img.src = './assets/terracotta_court.jpg';
  } else if (arenaId === 'rooftop') {
    // Sunset Rooftop: Painted concrete US-Open style (cobalt inner + warm terracotta outer)
    ctx.fillStyle = '#a8442a';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#1f4d87';
    ctx.fillRect(58, 92, W - 116, H - 184);
    addSurfaceGrain(ctx, W, H, 0.075, 28000);
    addScuffMarks(ctx, W, H, 'rgba(255,245,230,0.08)', 50);
    ctx.strokeStyle = '#fff8ea'; ctx.lineWidth = 10;
    ctx.strokeRect(58, 92, W - 116, H - 184);
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(58, H * 0.29); ctx.lineTo(W - 58, H * 0.29);
    ctx.moveTo(58, H * 0.71); ctx.lineTo(W - 58, H * 0.71);
    ctx.moveTo(W / 2, 92); ctx.lineTo(W / 2, H - 92);
    ctx.stroke();
    drawBullseye(ctx, W / 2, H * 0.21, '#ffb703');
    drawBullseye(ctx, W / 2, H * 0.79, '#fb8500');
    albedoTex.needsUpdate = true;
  } else {
    // Secondary Arena: Neon Cyber-Arena
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#0e1f3d'); grad.addColorStop(0.5, '#152d52'); grad.addColorStop(1, '#0e1f3d');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    addSurfaceGrain(ctx, W, H, 0.05, 26000);
    ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 10;
    ctx.strokeRect(58, 90, W - 116, H - 180);
    drawBullseye(ctx, W / 2, H * 0.21, '#ff2a6d');
    drawBullseye(ctx, W / 2, H * 0.79, '#00b4d8');
    albedoTex.needsUpdate = true;
  }

  // Roughness & Bump map (tactile rubber-clay feel)
  const roughCanvas = makeCanvas(512, 768);
  const rCtx = roughCanvas.getContext('2d');
  rCtx.fillStyle = arenaId === 'discjam' ? '#a6a6a6' : '#585858';
  rCtx.fillRect(0, 0, 512, 768);
  addSurfaceGrain(rCtx, 512, 768, 0.2, 22000);
  const roughTex = new THREE.CanvasTexture(roughCanvas);
  roughTex.anisotropy = 4;

  return { map: albedoTex, roughnessMap: roughTex, bumpMap: roughTex };
}

export function createNetMeshTexture() {
  const c = makeCanvas(256, 128);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 128);
  ctx.fillStyle = 'rgba(20, 35, 40, 0.25)';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = 'rgba(180, 225, 235, 0.58)';
  ctx.lineWidth = 2;
  const r = 12, dx = r * 1.5, dy = r * Math.sqrt(3);
  for (let row = -1; row < 9; row++) {
    for (let col = -1; col < 16; col++) {
      const cx = col * dx, cy = row * dy + (col % 2 ? dy / 2 : 0);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        if (i === 0) ctx.moveTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
        else ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
      }
      ctx.closePath(); ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

/**
 * Center-Net Digital Rally Counter LED Display (like the big glowing "5" / "24" in Disc Jam!)
 */
export function createNetCounterDisplay() {
  const c = makeCanvas(256, 192);
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  function render(pot) {
    ctx.fillStyle = '#0d1512';
    ctx.fillRect(0, 0, 256, 192);

    // LED matrix grid dots
    ctx.fillStyle = '#1b2b24';
    for (let x = 10; x < 248; x += 18) {
      for (let y = 10; y < 184; y += 18) {
        ctx.fillRect(x, y, 12, 12);
      }
    }

    // Glowing yellow-white rally number
    ctx.fillStyle = '#fff5b8';
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 18;
    ctx.font = '900 132px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(pot), 128, 102);
    ctx.shadowBlur = 0;

    ctx.strokeStyle = '#5c7a66';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 184);
    tex.needsUpdate = true;
  }
  render(2);
  return { texture: tex, render };
}

/**
 * Scrolling 3-Wall Stadium LED Sponsor Ribbon Banner (like UNREAL / ICON / High Horse in Disc Jam!)
 */
export function createScrollingRibbonTexture() {
  const c = makeCanvas(2048, 96);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#071019';
  ctx.fillRect(0, 0, 2048, 96);

  // Subtle green/cyan LED border rails
  ctx.fillStyle = '#00e5ff';
  ctx.fillRect(0, 0, 2048, 6);
  ctx.fillStyle = '#38ff9c';
  ctx.fillRect(0, 90, 2048, 6);

  const items = [
    { text: 'DISC MASTERS', col: '#ffffff' },
    { text: 'PRO LEAGUE',   col: '#38ff9c' },
    { text: 'LIVE ARENA',   col: '#00e5ff' },
    { text: 'HYPER DISC',   col: '#ffd166' },
    { text: 'CHAMPIONSHIP', col: '#ff4d6d' },
    { text: 'DISC MASTERS', col: '#ffffff' },
    { text: 'PRO LEAGUE',   col: '#38ff9c' },
    { text: 'LIVE ARENA',   col: '#00e5ff' }
  ];

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  items.forEach((it, idx) => {
    const cx = idx * 256 + 128;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(idx * 256 + 8, 14, 240, 68);
    ctx.fillStyle = it.col;
    ctx.font = 'italic 900 28px "Segoe UI", sans-serif';
    ctx.fillText(it.text, cx, 48);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2.5, 1);
  return tex;
}

/**
 * Iconic Trapezoidal Far Scoreboard (Red left wing / White diagonal chevron / Blue right wing)
 */
export function createJumbotronDisplay() {
  const c = makeCanvas(1024, 256);
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  function render(scoreA, scoreB, pot, p1Name, p2Name, flashText = '') {
    ctx.clearRect(0, 0, 1024, 256);

    // Left Crimson Red Wing
    const gL = ctx.createLinearGradient(0, 0, 512, 0);
    gL.addColorStop(0, '#9e1324');
    gL.addColorStop(1, '#d62839');
    ctx.fillStyle = gL;
    ctx.beginPath();
    ctx.moveTo(0, 256); ctx.lineTo(70, 0); ctx.lineTo(540, 0); ctx.lineTo(484, 256);
    ctx.closePath(); ctx.fill();

    // Right Royal Blue Wing
    const gR = ctx.createLinearGradient(512, 0, 1024, 0);
    gR.addColorStop(0, '#2258c9');
    gR.addColorStop(1, '#12327d');
    ctx.fillStyle = gR;
    ctx.beginPath();
    ctx.moveTo(484, 256); ctx.lineTo(540, 0); ctx.lineTo(954, 0); ctx.lineTo(1024, 256);
    ctx.closePath(); ctx.fill();

    // Iconic white glowing chevron dividers in center (Image 1 & 5)
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(395, 245); ctx.lineTo(455, 12);
    ctx.moveTo(569, 12);  ctx.lineTo(629, 245);
    ctx.moveTo(426, 128); ctx.lineTo(598, 128);
    ctx.stroke();

    if (flashText) {
      ctx.fillStyle = 'rgba(8, 12, 22, 0.72)';
      ctx.fillRect(140, 48, 744, 160);
      ctx.fillStyle = '#ffd166';
      ctx.font = '900 84px "Segoe UI", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(flashText, 512, 130);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '900 132px "Segoe UI", sans-serif';
      ctx.fillText(String(scoreA), 235, 134);
      ctx.fillText(String(scoreB), 789, 134);
    }

    // Thick metallic white trapezoidal outer bezel
    ctx.strokeStyle = '#e8eef7';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(10, 248); ctx.lineTo(74, 8); ctx.lineTo(950, 8); ctx.lineTo(1014, 248);
    ctx.closePath(); ctx.stroke();

    tex.needsUpdate = true;
  }

  render(0, 0, 2, 'VEX', 'KORA');
  return { texture: tex, render };
}
