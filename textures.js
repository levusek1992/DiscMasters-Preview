import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function addSurfaceGrain(ctx, w, h, alpha = 0.045, count = 28000) {
  for (let i = 0; i < count; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const v = Math.random() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha * Math.random()})`;
    ctx.fillRect(x, y, 2, 2);
  }
}

function addScuffMarks(ctx, w, h, color, count = 52) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    ctx.lineWidth = 1.4 + Math.random() * 2.2;
    ctx.beginPath();
    const sx = w * (0.12 + Math.random() * 0.76);
    const sy = h * (0.1 + Math.random() * 0.8);
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(
      sx + (Math.random() - 0.5) * 44,
      sy + (Math.random() - 0.5) * 44,
      sx + (Math.random() - 0.5) * 70,
      sy + (Math.random() - 0.5) * 70
    );
    ctx.stroke();
  }
  ctx.restore();
}

function drawEndzoneChevrons(ctx, yStart, yEnd, width, color, pointDown) {
  ctx.save();
  ctx.fillStyle = color;
  const step = 64;
  for (let x = 76; x < width - 110; x += step) {
    ctx.beginPath();
    if (pointDown) {
      ctx.moveTo(x, yStart);
      ctx.lineTo(x + 28, yStart);
      ctx.lineTo(x + 44, yEnd);
      ctx.lineTo(x + 16, yEnd);
    } else {
      ctx.moveTo(x + 16, yStart);
      ctx.lineTo(x + 44, yStart);
      ctx.lineTo(x + 28, yEnd);
      ctx.lineTo(x, yEnd);
    }
    ctx.closePath();
    ctx.fill();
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
    // Vibrant Disc Jam athletic court: rich deep sapphire outer + clean teal-slate inner play zone
    const outerGrad = ctx.createLinearGradient(0, 0, 0, H);
    outerGrad.addColorStop(0, '#13274a');
    outerGrad.addColorStop(0.5, '#0c1a36');
    outerGrad.addColorStop(1, '#13274a');
    ctx.fillStyle = outerGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle sport-tile seams
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.08)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= W; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y <= H; y += 64) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Playable inner court (brighter athletic slate-blue for maximum contrast & Disc Jam polish)
    const innerGrad = ctx.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, H * 0.56);
    innerGrad.addColorStop(0, '#1a3860');
    innerGrad.addColorStop(0.65, '#122645');
    innerGrad.addColorStop(1, '#0e1e38');
    ctx.fillStyle = innerGrad;
    ctx.fillRect(62, 74, W - 124, H - 148);

    // Glowing End-Zone Goal Strips with athletic chevrons
    drawEndzoneChevrons(ctx, 18, 66, W, 'rgba(255, 42, 109, 0.42)', true);
    drawEndzoneChevrons(ctx, H - 66, H - 18, W, 'rgba(0, 229, 255, 0.42)', false);

    // Soft end-zone gradient spill
    const gTop = ctx.createLinearGradient(0, 0, 0, 140);
    gTop.addColorStop(0, 'rgba(255, 42, 109, 0.45)');
    gTop.addColorStop(1, 'rgba(255, 42, 109, 0.0)');
    ctx.fillStyle = gTop; ctx.fillRect(0, 0, W, 140);

    const gBot = ctx.createLinearGradient(0, H - 140, 0, H);
    gBot.addColorStop(0, 'rgba(0, 229, 255, 0.0)');
    gBot.addColorStop(1, 'rgba(0, 229, 255, 0.45)');
    ctx.fillStyle = gBot; ctx.fillRect(0, H - 140, W, 140);
  } else {
    // Sunset Rooftop: Crisp US-Open / street championship painted court
    const outerGrad = ctx.createLinearGradient(0, 0, 0, H);
    outerGrad.addColorStop(0, '#b54c33');
    outerGrad.addColorStop(0.5, '#c45b3d');
    outerGrad.addColorStop(1, '#b54c33');
    ctx.fillStyle = outerGrad;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(42, 18, 12, 0.2)';
    ctx.lineWidth = 3;
    for (let x = 0; x <= W; x += 128) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y <= H; y += 128) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    const innerGrad = ctx.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, H * 0.55);
    innerGrad.addColorStop(0, '#2a62a3');
    innerGrad.addColorStop(1, '#1c4272');
    ctx.fillStyle = innerGrad;
    ctx.fillRect(62, 74, W - 124, H - 148);

    drawEndzoneChevrons(ctx, 18, 66, W, 'rgba(255, 209, 102, 0.35)', true);
    drawEndzoneChevrons(ctx, H - 66, H - 18, W, 'rgba(255, 209, 102, 0.35)', false);
  }

  addSurfaceGrain(ctx, W, H, isNeon ? 0.045 : 0.075, 32000);
  addScuffMarks(ctx, W, H, isNeon ? 'rgba(200,235,255,0.06)' : 'rgba(255,245,230,0.08)', 58);

  // Crisp Court Lines
  const lineCol = isNeon ? '#e2fbff' : '#fff8eb';
  const accentCol = isNeon ? '#00e5ff' : '#ffd166';
  ctx.strokeStyle = lineCol;
  ctx.lineWidth = 11;
  ctx.strokeRect(62, 74, W - 124, H - 148);

  // Inner service lines + center T
  ctx.lineWidth = 6;
  ctx.strokeStyle = isNeon ? 'rgba(0, 229, 255, 0.78)' : 'rgba(255, 248, 235, 0.88)';
  ctx.beginPath();
  ctx.moveTo(62, H * 0.26); ctx.lineTo(W - 62, H * 0.26);
  ctx.moveTo(62, H * 0.74); ctx.lineTo(W - 62, H * 0.74);
  ctx.moveTo(W / 2, H * 0.26); ctx.lineTo(W / 2, H * 0.74);
  ctx.stroke();

  // Stylized Center Emblem
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.strokeStyle = accentCol;
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.arc(0, 0, 152, 0, Math.PI * 2); ctx.stroke();

  ctx.strokeStyle = isNeon ? 'rgba(255, 42, 109, 0.7)' : 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, 126, 0, Math.PI * 2); ctx.stroke();

  ctx.fillStyle = isNeon ? 'rgba(0, 229, 255, 0.14)' : 'rgba(255, 196, 60, 0.15)';
  ctx.beginPath(); ctx.arc(0, 0, 123, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = isNeon ? 'rgba(235, 252, 255, 0.75)' : 'rgba(255, 252, 244, 0.85)';
  ctx.font = '900 36px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DISC', 0, -22);
  ctx.fillText('MASTERS', 0, 22);
  ctx.restore();

  // --- 2. ROUGHNESS & BUMP MAP (glossy court reflections like Disc Jam!) ---
  const roughCanvas = makeCanvas(512, 768);
  const rCtx = roughCanvas.getContext('2d');
  rCtx.fillStyle = isNeon ? '#424242' : '#969696'; // Glossier synthetic surface for reflections
  rCtx.fillRect(0, 0, 512, 768);
  addSurfaceGrain(rCtx, 512, 768, 0.14, 18000);
  rCtx.strokeStyle = '#222222';
  rCtx.lineWidth = 7;
  rCtx.strokeRect(31, 37, 512 - 62, 768 - 74);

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

  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(0, 229, 255, 0.34)');
  g.addColorStop(0.5, 'rgba(0, 229, 255, 0.08)');
  g.addColorStop(1, 'rgba(0, 229, 255, 0.36)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = colorHex;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 2.2;
  const r = 20, dx = r * 1.5, dy = r * Math.sqrt(3);
  for (let row = -1; row < 10; row++) {
    for (let col = -1; col < 20; col++) {
      const cx = col * dx;
      const cy = row * dy + (col % 2 ? dy / 2 : 0);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const px = cx + r * Math.cos(a), py = cy + r * Math.sin(a);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.stroke();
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

  // Subtle vertical holographic glow
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, 'rgba(0, 229, 255, 0.35)');
  g.addColorStop(0.5, 'rgba(0, 229, 255, 0.08)');
  g.addColorStop(1, 'rgba(0, 229, 255, 0.25)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);

  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 2.6;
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

/**
 * Live-updating 3D Stadium Jumbotron CanvasTexture
 */
export function createJumbotronDisplay() {
  const c = makeCanvas(1024, 256);
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  function render(scoreA, scoreB, pot, p1Name, p2Name, flashText = '') {
    // Deep LED screen background
    const bg = ctx.createLinearGradient(0, 0, 1024, 0);
    bg.addColorStop(0, '#041c2c');
    bg.addColorStop(0.5, '#09142b');
    bg.addColorStop(1, '#2c0618');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 256);

    // Subtle LED scanlines
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let y = 0; y < 256; y += 6) ctx.fillRect(0, y, 1024, 2);

    if (flashText) {
      ctx.fillStyle = '#ffd166';
      ctx.font = '900 92px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(flashText, 512, 132);
    } else {
      // Left score (Alpha)
      ctx.textAlign = 'center';
      ctx.fillStyle = '#00e5ff';
      ctx.font = '800 32px "Segoe UI", sans-serif';
      ctx.fillText(p1Name, 210, 62);
      ctx.font = '900 116px "Segoe UI", sans-serif';
      ctx.fillText(String(scoreA).padStart(2, '0'), 210, 168);

      // Center Rally Pot
      ctx.fillStyle = '#ffd166';
      ctx.font = '800 30px "Segoe UI", sans-serif';
      ctx.fillText('DISCMASTERS', 512, 58);
      ctx.font = '900 64px "Segoe UI", sans-serif';
      ctx.fillText(`+${pot} PKT`, 512, 152);

      // Right score (Bravo)
      ctx.fillStyle = '#ff2a6d';
      ctx.font = '800 32px "Segoe UI", sans-serif';
      ctx.fillText(p2Name, 814, 62);
      ctx.font = '900 116px "Segoe UI", sans-serif';
      ctx.fillText(String(scoreB).padStart(2, '0'), 814, 168);
    }

    // Neon LED border
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 1016, 248);

    tex.needsUpdate = true;
  }

  render(0, 0, 2, 'VEX', 'KORA');
  return { texture: tex, render };
}
