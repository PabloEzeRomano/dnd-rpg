import * as THREE from 'three/webgpu';

const TILE_PX = 32;

function seededRand(seed) {
  let s = (seed * 1664525 + 1013904223) & 0x7fffffff;
  return function () {
    s = (s * 1664525 + 1013904223) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function toTexture(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

// ── Tile drawing ──────────────────────────────────────────────────────────────

function drawGrass(ctx, x, y, s, seed) {
  const r = seededRand(seed);
  ctx.fillStyle = '#4a7c3f';
  ctx.fillRect(x, y, s, s);
  ctx.fillStyle = '#3d6634';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(x + r() * s * 0.85, y + r() * s * 0.85, 2, 3);
  }
  ctx.fillStyle = '#56913a';
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(x + r() * s * 0.85, y + r() * s * 0.85, 1, 2);
  }
}

function drawPath(ctx, x, y, s) {
  ctx.fillStyle = '#c8a96e';
  ctx.fillRect(x, y, s, s);
  ctx.strokeStyle = '#a07848';
  ctx.lineWidth = 0.8;
  // cobblestone grid
  ctx.beginPath();
  ctx.moveTo(x, y + s / 2);
  ctx.lineTo(x + s, y + s / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + s / 3, y);
  ctx.lineTo(x + s / 3, y + s / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + (2 * s) / 3, y + s / 2);
  ctx.lineTo(x + (2 * s) / 3, y + s);
  ctx.stroke();
  // subtle highlight
  ctx.fillStyle = 'rgba(255,240,200,0.15)';
  ctx.fillRect(x, y, s / 3, s / 2);
}

function drawTree(ctx, x, y, s) {
  ctx.fillStyle = '#2a4a25';
  ctx.fillRect(x, y, s, s);
  const cx = x + s / 2,
    cy = y + s / 2 - 2;
  // trunk
  ctx.fillStyle = '#6b4423';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 8, 3, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // canopy outer
  ctx.fillStyle = '#2d5a27';
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.42, 0, Math.PI * 2);
  ctx.fill();
  // canopy inner highlight
  ctx.fillStyle = '#3d7033';
  ctx.beginPath();
  ctx.arc(cx - 2, cy - 3, s * 0.22, 0, Math.PI * 2);
  ctx.fill();
  // outline
  ctx.strokeStyle = '#1e3d1a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.42, 0, Math.PI * 2);
  ctx.stroke();
}

function drawWater(ctx, x, y, s) {
  ctx.fillStyle = '#1a5e8a';
  ctx.fillRect(x, y, s, s);
  // subtle gradient overlay
  ctx.fillStyle = '#2277aa';
  ctx.fillRect(x, y, s, s * 0.6);
  // wave lines
  ctx.strokeStyle = '#55bbee';
  ctx.lineWidth = 1;
  const y1 = y + s * 0.32;
  ctx.beginPath();
  ctx.moveTo(x + 2, y1);
  ctx.bezierCurveTo(x + s * 0.3, y1 - 3, x + s * 0.7, y1 + 3, x + s - 2, y1);
  ctx.stroke();
  const y2 = y + s * 0.65;
  ctx.beginPath();
  ctx.moveTo(x + 2, y2);
  ctx.bezierCurveTo(x + s * 0.3, y2 + 3, x + s * 0.7, y2 - 3, x + s - 2, y2);
  ctx.stroke();
  // top shimmer
  ctx.fillStyle = 'rgba(140,210,255,0.08)';
  ctx.fillRect(x, y, s, s / 3);
}

function drawFlower(ctx, x, y, s, seed) {
  drawGrass(ctx, x, y, s, seed);
  const r = seededRand(seed + 999);
  const colors = ['#ff77aa', '#ffdd00', '#ff99cc', '#aaddff', '#ffbb55'];
  for (let i = 0; i < 4; i++) {
    const fx = x + r() * (s - 8) + 4;
    const fy = y + r() * (s - 8) + 4;
    const color = colors[Math.floor(r() * colors.length)];
    // petals
    ctx.fillStyle = color;
    for (let p = 0; p < 4; p++) {
      const angle = (p * Math.PI) / 2;
      ctx.beginPath();
      ctx.ellipse(
        fx + Math.cos(angle) * 2.5,
        fy + Math.sin(angle) * 2.5,
        2,
        1.5,
        angle,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    // center
    ctx.fillStyle = '#ffff88';
    ctx.beginPath();
    ctx.arc(fx, fy, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Map canvas texture ────────────────────────────────────────────────────────

export function createMapTexture(mapData, mapW, mapH) {
  const canvas = makeCanvas(mapW * TILE_PX, mapH * TILE_PX);
  const ctx = canvas.getContext('2d');

  for (let j = 0; j < mapH; j++) {
    for (let i = 0; i < mapW; i++) {
      const tile = mapData[j][i];
      const x = i * TILE_PX,
        y = j * TILE_PX;
      const seed = j * 1000 + i;
      switch (tile) {
        case 0:
          drawGrass(ctx, x, y, TILE_PX, seed);
          break;
        case 1:
          drawPath(ctx, x, y, TILE_PX);
          break;
        case 2:
          drawTree(ctx, x, y, TILE_PX);
          break;
        case 3:
          drawWater(ctx, x, y, TILE_PX);
          break;
        case 5:
          drawFlower(ctx, x, y, TILE_PX, seed);
          break;
        default:
          drawGrass(ctx, x, y, TILE_PX, seed);
      }
    }
  }

  // grid overlay for depth
  ctx.strokeStyle = 'rgba(0,0,0,0.04)';
  ctx.lineWidth = 0.5;
  for (let i = 0; i <= mapW; i++) {
    ctx.beginPath();
    ctx.moveTo(i * TILE_PX, 0);
    ctx.lineTo(i * TILE_PX, mapH * TILE_PX);
    ctx.stroke();
  }
  for (let j = 0; j <= mapH; j++) {
    ctx.beginPath();
    ctx.moveTo(0, j * TILE_PX);
    ctx.lineTo(mapW * TILE_PX, j * TILE_PX);
    ctx.stroke();
  }

  return toTexture(canvas);
}

// ── Character sprites ─────────────────────────────────────────────────────────

export function createPlayerSprite() {
  const canvas = makeCanvas(64, 64);
  const ctx = canvas.getContext('2d');

  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(32, 54, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // cloak / body
  ctx.fillStyle = '#2244aa';
  ctx.beginPath();
  ctx.ellipse(32, 38, 17, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // cloak shading
  ctx.fillStyle = '#1a3388';
  ctx.beginPath();
  ctx.ellipse(36, 42, 10, 12, 0.3, 0, Math.PI * 2);
  ctx.fill();

  // armor highlight
  ctx.fillStyle = '#4466cc';
  ctx.beginPath();
  ctx.ellipse(28, 33, 7, 8, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // body outline
  ctx.strokeStyle = '#112266';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(32, 38, 17, 18, 0, 0, Math.PI * 2);
  ctx.stroke();

  // head
  ctx.fillStyle = '#ffcc99';
  ctx.beginPath();
  ctx.ellipse(32, 21, 11, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // hair
  ctx.fillStyle = '#884422';
  ctx.beginPath();
  ctx.ellipse(32, 16, 11, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(22, 21, 4, 7, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(42, 21, 4, 7, 0.3, 0, Math.PI * 2);
  ctx.fill();

  // eyes (facing south)
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(28, 22, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(36, 22, 2, 0, Math.PI * 2);
  ctx.fill();

  // eye highlights
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(29, 21, 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(37, 21, 0.8, 0, Math.PI * 2);
  ctx.fill();

  // sword hilt visible on side
  ctx.fillStyle = '#ddaa22';
  ctx.fillRect(44, 34, 4, 10);
  ctx.fillStyle = '#bbbb55';
  ctx.fillRect(42, 34, 8, 3);
  ctx.fillStyle = '#bbbb55';
  ctx.fillRect(44, 16, 4, 18);

  return toTexture(canvas);
}

export function createGoblinSprite() {
  const canvas = makeCanvas(64, 64);
  const ctx = canvas.getContext('2d');

  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(32, 54, 12, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // body
  ctx.fillStyle = '#5a7a35';
  ctx.beginPath();
  ctx.ellipse(32, 40, 13, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // dirty rags
  ctx.fillStyle = '#8a6530';
  ctx.beginPath();
  ctx.ellipse(32, 43, 10, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // head (big)
  ctx.fillStyle = '#6a9a3d';
  ctx.beginPath();
  ctx.ellipse(32, 23, 14, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // ears (pointy)
  ctx.fillStyle = '#5a7a35';
  ctx.beginPath();
  ctx.moveTo(18, 22);
  ctx.lineTo(10, 11);
  ctx.lineTo(22, 19);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(46, 22);
  ctx.lineTo(54, 11);
  ctx.lineTo(42, 19);
  ctx.closePath();
  ctx.fill();

  // ear outlines
  ctx.strokeStyle = '#3d5520';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(18, 22);
  ctx.lineTo(10, 11);
  ctx.lineTo(22, 19);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(46, 22);
  ctx.lineTo(54, 11);
  ctx.lineTo(42, 19);
  ctx.closePath();
  ctx.stroke();

  // nose
  ctx.fillStyle = '#4a6a2a';
  ctx.beginPath();
  ctx.ellipse(32, 26, 3, 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // eyes
  ctx.fillStyle = '#dd2200';
  ctx.beginPath();
  ctx.ellipse(26, 20, 3.5, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(38, 20, 3.5, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(26, 20, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(38, 20, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff4444';
  ctx.beginPath();
  ctx.arc(25, 19, 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(37, 19, 0.8, 0, Math.PI * 2);
  ctx.fill();

  // crude weapon (dagger)
  ctx.fillStyle = '#888';
  ctx.fillRect(45, 36, 3, 14);
  ctx.fillStyle = '#ddaa22';
  ctx.fillRect(43, 36, 7, 3);

  // head outline
  ctx.strokeStyle = '#3d5520';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(32, 23, 14, 13, 0, 0, Math.PI * 2);
  ctx.stroke();

  return toTexture(canvas);
}

export function createNPCSprite() {
  const canvas = makeCanvas(64, 64);
  const ctx = canvas.getContext('2d');

  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(32, 54, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // robe
  ctx.fillStyle = '#6633aa';
  ctx.beginPath();
  ctx.ellipse(32, 39, 16, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  // gold trim
  ctx.strokeStyle = '#ddaa22';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(32, 39, 16, 17, 0, 0, Math.PI * 2);
  ctx.stroke();

  // robe highlight
  ctx.fillStyle = '#7744cc';
  ctx.beginPath();
  ctx.ellipse(27, 34, 8, 10, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // star emblem
  ctx.fillStyle = '#ffdd33';
  const cx = 32,
    cy = 42;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
    const x2 = cx + 6 * Math.cos(a);
    const y2 = cy + 6 * Math.sin(a);
    i === 0 ? ctx.moveTo(x2, y2) : ctx.lineTo(x2, y2);
  }
  ctx.closePath();
  ctx.fill();

  // head
  ctx.fillStyle = '#ffddbb';
  ctx.beginPath();
  ctx.ellipse(32, 21, 11, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // hair (blonde)
  ctx.fillStyle = '#ddaa44';
  ctx.beginPath();
  ctx.ellipse(32, 15, 11, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(21, 22, 4, 8, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(43, 22, 4, 8, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // eyes
  ctx.fillStyle = '#335599';
  ctx.beginPath();
  ctx.arc(28, 22, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(36, 22, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(29, 21, 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(37, 21, 0.8, 0, Math.PI * 2);
  ctx.fill();

  // smile
  ctx.strokeStyle = '#994422';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(32, 25, 4, 0.2, Math.PI - 0.2);
  ctx.stroke();

  return toTexture(canvas);
}

// Selection indicator (pulsing ring under player)
export function createSelectorSprite() {
  const canvas = makeCanvas(64, 64);
  const ctx = canvas.getContext('2d');
  ctx.strokeStyle = '#ffff00';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(32, 52, 14, 5, 0, 0, Math.PI * 2);
  ctx.stroke();
  return toTexture(canvas);
}
