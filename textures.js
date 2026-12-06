import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

/**
 * Generates real procedural PBR textures (Albedo, Bump/Normal, Roughness)
 * for both arenas so the court looks crisp, tactile, and readable like Disc Jam.
 */

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function addSurfaceGrain(ctx, w, h, alpha = 0.055, count = 24000) {
  for (let i = 0; i < count; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const v = Math.random() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha * Math.random()})`;
    ctx.fillRect(x, y, 2, 2);
  }
}

function addScuffMarks(ctx, w, h, color, count = 42) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    ctx.lineWidth = 1.5 + Math.random() * 2.5;
    ctx.beginPath();
    const sx = w * (0.12 + Math.random() * 0.76);
    const sy = h * (0.1 + Math.random() * 0.8);
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(
      sx + (Math.random() - 0.5) * 45,
      sy + (Math.random() - 0.5) * 45,
      sx + (Math.random() - 0.5) * 70,
      sy + (Math.random() - 0.5) * 70
    );
    ctx.stroke();
  }
  ctx.restore();
}

export function createCourtPBRTextures(arenaId) {
  const W = 1024;
  const H = 1536;
  const isNeon = arenaId === 'neon';

  // --- 1. ALBEDO MAP ---
  const albedoCanvas = makeCanvas(W, H);
  const ctx = albedoCanvas.getContext('2d');

  if (isNeon) {
    // Deep synthetic athletic navy-slate base
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#101d38');
    grad.addColorStop(0.5, '#0b1429');
    grad.addColorStop(1, '#101d38');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle court panel seams
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.07)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= W; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y <= H; y += 64) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Inner playable court darker zone
    ctx.fillStyle = 'rgba(6, 13, 28, 0.42)';
    ctx.fillRect(68, 76, W - 136, H - 152);

    // End-zone goal bands
    const gTop = ctx.createLinearGradient(0, 0, 0, 120);
    gTop.addColorStop(0, 'rgba(255, 42, 109, 0.48)');
    gTop.addColorStop(1, 'rgba(255, 42, 109, 0.0)');
    ctx.fillStyle = gTop;
    ctx.fillRect(0, 0, W, 120);

    const gBot = ctx.createLinearGradient(0, H - 120, 0, H);
    gBot.addColorStop(0, 'rgba(0, 229, 255, 0.0)');
    gBot.addColorStop(1, 'rgba(0, 229, 255, 0.48)');
    ctx.fillStyle = gBot;
    ctx.fillRect(0, H - 120, W, 120);
  } else {
    // Sunset Rooftop: Painted concrete US-Open style (terracotta outer + deep cobalt inner court)
    ctx.fillStyle = '#a84a32';
    ctx.fillRect(0, 0, W, H);

    // Subtle concrete expansion joints
    ctx.strokeStyle = 'rgba(40, 18, 12, 0.22)';
    ctx.lineWidth = 3;
    for (let x = 0; x <= W; x += 128) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y <= H; y += 128) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Cobalt painted play area
    const innerGrad = ctx.createLinearGradient(0, 80, 0, H - 80);
    innerGrad.addColorStop(0, '#1e4270');
    innerGrad.addColorStop(0.5, '#25528a');
    innerGrad.addColorStop(1, '#1e4270');
    ctx.fillStyle = innerGrad;
    ctx.fillRect(64, 72, W - 128, H - 144);
  }

  // Tactile grain & athletic shoe scuffs
  addSurfaceGrain(ctx, W, H, isNeon ? 0.055 : 0.08, 30000);
  addScuffMarks(ctx, W, H, isNeon ? 'rgba(180,220,255,0.05)' : 'rgba(255,245,230,0.075)', 55);

  // Crisp Court Markings
  const lineCol = isNeon ? '#d8f9ff' : '#f7f3e8';
  const accentCol = isNeon ? '#00e5ff' : '#ffb703';
  ctx.strokeStyle = lineCol;
  ctx.lineWidth = 10;
  ctx.strokeRect(64, 72, W - 128, H - 144);

  // Service boxes & center T-lines
  ctx.lineWidth = 6;
  ctx.strokeStyle = isNeon ? 'rgba(0, 229, 255, 0.7)' : 'rgba(255, 245, 230, 0.85)';
  ctx.beginPath();
  // Alpha & Bravo service lines
  ctx.moveTo(64, H * 0.27); ctx.lineTo(W - 64, H * 0.27);
  ctx.moveTo(64, H * 0.73); ctx.lineTo(W - 64, H * 0.73);
  // Center vertical divider in service zones
  ctx.moveTo(W / 2, H * 0.27); ctx.lineTo(W / 2, H * 0.73);
  ctx.stroke();

  // Center court emblem (DISCMASTERS ring)
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.strokeStyle = accentCol;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(0, 0, 145, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = isNeon ? 'rgba(255,42,109,0.55)' : 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 118, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = isNeon ? 'rgba(0, 229, 255, 0.16)' : 'rgba(255, 183, 3, 0.14)';
  ctx.beginPath();
  ctx.arc(0, 0, 115, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isNeon ? 'rgba(220, 250, 255, 0.55)' : 'rgba(255, 250, 240, 0.7)';
  ctx.font = '900 34px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DISC', 0, -22);
  ctx.fillText('MASTERS', 0, 22);
  ctx.restore();

  // --- 2. ROUGHNESS & BUMP MAP ---
  const roughCanvas = makeCanvas(512, 768);
  const rCtx = roughCanvas.getContext('2d');
  rCtx.fillStyle = isNeon ? '#686868' : '#b2b2b2'; // Neon is glossier, Rooftop concrete is rougher
  rCtx.fillRect(0, 0, 512, 768);
  addSurfaceGrain(rCtx, 512, 768, 0.18, 18000);
  // Painted lines are slightly smoother/glossier
  rCtx.strokeStyle = '#383838';
  rCtx.lineWidth = 6;
  rCtx.strokeRect(32, 36, 512 - 64, 768 - 72);

  const albedoTex = new THREE.CanvasTexture(albedoCanvas);
  albedoTex.colorSpace = THREE.SRGBColorSpace;
  albedoTex.anisotropy = 8;

  const roughTex = new THREE.CanvasTexture(roughCanvas);
  roughTex.anisotropy = 4;

  return { map: albedoTex, roughnessMap: roughTex, bumpMap: roughTex };
}

export function createHexWallTexture(colorHex = '#00e5ff') {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 256);

  // Translucent energy glass base
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(0, 229, 255, 0.28)');
  g.addColorStop(0.5, 'rgba(0, 229, 255, 0.08)');
  g.addColorStop(1, 'rgba(0, 229, 255, 0.32)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  // Hexagonal energy pattern
  ctx.strokeStyle = colorHex;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2;
  const r = 20;
  const dx = r * 1.5;
  const dy = r * Math.sqrt(3);
  for (let row = -1; row < 10; row++) {
    for (let col = -1; col < 20; col++) {
      const cx = col * dx;
      const cy = row * dy + (col % 2 ? dy / 2 : 0);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const px = cx + r * Math.cos(a);
        const py = cy + r * Math.sin(a);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 1);
  return tex;
}

export function createNetMeshTexture(colorHex = '#00e5ff') {
  const c = makeCanvas(256, 128);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 128);
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 2.5;
  for (let x = 0; x <= 256; x += 16) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 128); ctx.stroke();
  }
  for (let y = 0; y <= 128; y += 16) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 1);
  return tex;
}
