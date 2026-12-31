import * as THREE from 'three';

export function createLotusPanelTexture(panelsCount = 3) {
  const w = 512, h = 256;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d9381e'; ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#0284c7'; ctx.fillRect(0, 0, w, 24); ctx.fillRect(0, h - 24, w, 24);
  for (let x = 0; x < w; x += 24) {
    ctx.fillStyle = (x / 24) % 2 === 0 ? '#facc15' : '#22c55e';
    ctx.beginPath(); ctx.moveTo(x, 24); ctx.lineTo(x + 12, 4); ctx.lineTo(x + 24, 24); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x, h - 24); ctx.lineTo(x + 12, h - 4); ctx.lineTo(x + 24, h - 24); ctx.fill();
  }

  const pw = w / panelsCount;
  for (let i = 0; i < panelsCount; i++) {
    const px = i * pw + 10, py = 34, boxW = pw - 20, boxH = h - 68;
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 6; ctx.strokeRect(px, py, boxW, boxH);
    ctx.fillStyle = i % 2 === 0 ? '#0369a1' : '#15803d'; ctx.fillRect(px + 6, py + 6, boxW - 12, boxH - 12);

    const cx = px + boxW / 2, cy = py + boxH * 0.62;
    const r = Math.min(boxW, boxH) * 0.34;
    ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.ellipse(cx - r * 0.85, cy + r * 0.25, r * 0.5, r * 0.22, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + r * 0.85, cy + r * 0.25, r * 0.5, r * 0.22, 0.4, 0, Math.PI * 2); ctx.fill();

    [-0.75, -0.38, 0, 0.38, 0.75].forEach((ang, idx) => {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
      ctx.fillStyle = idx === 2 ? '#f472b6' : '#ec4899';
      ctx.beginPath(); ctx.ellipse(0, -r * 0.55, r * 0.28, r * 0.62, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fbcfe8'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    });
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(cx, cy - r * 0.15, r * 0.22, 0, Math.PI * 2); ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createAsphaltMaps() {
  const w = 512, h = 512;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const b = document.createElement('canvas'); b.width = w; b.height = h;
  const bctx = b.getContext('2d');
  const r = document.createElement('canvas'); r.width = w; r.height = h;
  const rctx = r.getContext('2d');

  ctx.fillStyle = '#2c2f34'; ctx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#808080'; bctx.fillRect(0, 0, w, h);
  rctx.fillStyle = '#c8c8c8'; rctx.fillRect(0, 0, w, h);

  [145, 365].forEach(cx => {
    const g = ctx.createLinearGradient(cx - 58, 0, cx + 58, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(10,12,15,0.42)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(cx - 58, 0, 116, h);
    const rg = rctx.createLinearGradient(cx - 58, 0, cx + 58, 0);
    rg.addColorStop(0, 'rgba(100,100,100,0)'); rg.addColorStop(0.5, 'rgba(70,70,70,0.75)'); rg.addColorStop(1, 'rgba(100,100,100,0)');
    rctx.fillStyle = rg; rctx.fillRect(cx - 58, 0, 116, h);
  });

  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * w, y = Math.random() * h, v = 32 + Math.random() * 44;
    ctx.fillStyle = `rgb(${v},${v},${v + 2})`; ctx.fillRect(x, y, 2, 2);
    const bv = 75 + Math.random() * 110;
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`; bctx.fillRect(x, y, 2, 2);
  }
  ctx.fillStyle = '#e5e7eb'; ctx.fillRect(16, 0, 11, h); ctx.fillRect(w - 27, 0, 11, h);
  ctx.fillStyle = '#f8fafc';
  for (let y = 18; y < h; y += 128) ctx.fillRect(w / 2 - 5, y, 10, 66);

  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(1, 145); map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping; bumpMap.repeat.set(1, 145);
  const roughnessMap = new THREE.CanvasTexture(r);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping; roughnessMap.repeat.set(1, 145);
  return { map, bumpMap, roughnessMap };
}

export function createCargoTextures() {
  // Blue Drum
  const dc = document.createElement('canvas'); dc.width = 256; dc.height = 256;
  const dctx = dc.getContext('2d');
  dctx.fillStyle = '#0369a1'; dctx.fillRect(0, 0, 256, 256);
  [44, 128, 212].forEach(y => {
    dctx.fillStyle = '#024d77'; dctx.fillRect(0, y - 8, 256, 16);
    dctx.fillStyle = '#38bdf8'; dctx.fillRect(0, y - 6, 256, 4);
  });
  const blueDrum = new THREE.CanvasTexture(dc); blueDrum.colorSpace = THREE.SRGBColorSpace;

  // Jute Sack
  const jc = document.createElement('canvas'); jc.width = 256; jc.height = 256;
  const jctx = jc.getContext('2d');
  jctx.fillStyle = '#c09c6d'; jctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) { jctx.fillStyle = y % 8 === 0 ? '#a88456' : '#d2b082'; jctx.fillRect(0, y, 256, 2); }
  for (let x = 0; x < 256; x += 4) { jctx.fillStyle = 'rgba(92,68,38,0.28)'; jctx.fillRect(x, 0, 2, 256); }
  const jute = new THREE.CanvasTexture(jc); jute.colorSpace = THREE.SRGBColorSpace;

  // Wooden Crate
  const cc = document.createElement('canvas'); cc.width = 256; cc.height = 256;
  const cctx = cc.getContext('2d');
  cctx.fillStyle = '#92592c'; cctx.fillRect(0, 0, 256, 256);
  cctx.strokeStyle = '#5c3314'; cctx.lineWidth = 10; cctx.strokeRect(5, 5, 246, 246);
  for (let y = 42; y < 256; y += 42) { cctx.beginPath(); cctx.moveTo(0, y); cctx.lineTo(256, y); cctx.stroke(); }
  const crate = new THREE.CanvasTexture(cc); crate.colorSpace = THREE.SRGBColorSpace;

  // Chevron Sign
  const sc = document.createElement('canvas'); sc.width = 128; sc.height = 128;
  const sctx = sc.getContext('2d');
  sctx.fillStyle = '#facc15'; sctx.fillRect(0, 0, 128, 128);
  sctx.strokeStyle = '#111827'; sctx.lineWidth = 18;
  sctx.beginPath(); sctx.moveTo(38, 22); sctx.lineTo(90, 64); sctx.lineTo(38, 106); sctx.stroke();
  const chevron = new THREE.CanvasTexture(sc); chevron.colorSpace = THREE.SRGBColorSpace;

  return { blueDrum, jute, crate, chevron };
}
