// Board rendering: painted terrain, range overlays that never hide the
// board, and unit tokens with a distinct silhouette per class.
import { CLASSES, COLS, ROWS } from './data.js';
import { moveRange, attackRange, key } from './board.js';

export const LAYOUT = { boardX: 16, boardY: 112, cell: 60, panelX: 752, panelW: 512 };
export const tileCenter = (x, y) => ({
  px: LAYOUT.boardX + x * LAYOUT.cell + LAYOUT.cell / 2,
  py: LAYOUT.boardY + y * LAYOUT.cell + LAYOUT.cell / 2,
});

const TILE_FILL = {
  '.': ['#c9b189', '#bfa87e'], '~': ['#2e7f9e', '#2a7592'], 'W': ['#14425e', '#123c56'],
  '#': ['#6b6f7a', '#5d616c'], '^': ['#a98f66', '#9c835c'], 'f': ['#7fae6d', '#74a262'],
  'B': ['#d9b26a', '#cda75c'], 'D': ['#8a6a4a', '#7d6042'],
};

function drawTerrain(ctx, battle, x, y, t) {
  const { boardX, boardY, cell } = LAYOUT;
  const px = boardX + x * cell, py = boardY + y * cell;
  const ch = battle.grid[y][x];
  ctx.fillStyle = TILE_FILL[ch][(x + y) % 2];
  ctx.fillRect(px, py, cell, cell);
  ctx.strokeStyle = 'rgba(10,30,45,0.35)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
  const cx = px + cell / 2, cy = py + cell / 2;
  ctx.lineCap = 'round';
  if (ch === '~' || ch === 'W') {                       // wave strokes
    ctx.strokeStyle = ch === '~' ? 'rgba(190,240,255,0.75)' : 'rgba(120,190,230,0.5)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 2; i++) {
      const wy = py + 20 + i * 20 + Math.sin(t / 600 + x + i * 2) * 2;
      ctx.beginPath();
      ctx.moveTo(px + 10, wy);
      ctx.quadraticCurveTo(px + 22, wy - 6, px + 34, wy);
      ctx.quadraticCurveTo(px + 44, wy + 5, px + 52, wy);
      ctx.stroke();
    }
    if (ch === '~' && battle.tide >= 2) {               // flooded: foam cap
      ctx.fillStyle = 'rgba(220,250,255,0.28)';
      ctx.fillRect(px, py, cell, 10);
    }
  } else if (ch === '#') {                              // reef rock
    ctx.fillStyle = '#4c505c';
    ctx.beginPath();
    ctx.moveTo(px + 8, py + 50); ctx.lineTo(px + 24, py + 16); ctx.lineTo(px + 40, py + 30);
    ctx.lineTo(px + 52, py + 50); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7c818e';
    ctx.beginPath();
    ctx.moveTo(px + 24, py + 16); ctx.lineTo(px + 40, py + 30); ctx.lineTo(px + 28, py + 34);
    ctx.closePath(); ctx.fill();
  } else if (ch === '^') {                              // high rocks + chevrons
    ctx.fillStyle = '#8a714c';
    ctx.beginPath();
    ctx.moveTo(px + 6, py + 52); ctx.lineTo(px + 30, py + 12); ctx.lineTo(px + 54, py + 52);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffe9b0'; ctx.lineWidth = 3;
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.moveTo(cx - 8, py + 30 + i * 9); ctx.lineTo(cx, py + 22 + i * 9); ctx.lineTo(cx + 8, py + 30 + i * 9);
      ctx.stroke();
    }
  } else if (ch === 'f') {                              // kelp cover
    ctx.strokeStyle = '#3f7a3a'; ctx.lineWidth = 3.4;
    for (let i = 0; i < 4; i++) {
      const kx = px + 14 + i * 11;
      ctx.beginPath(); ctx.moveTo(kx, py + 52);
      ctx.quadraticCurveTo(kx + 6, py + 34, kx - 2, py + 16 + (i % 2) * 7); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('COVER', cx, py + 12);
  } else if (ch === 'B') {                              // the beacon
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 42);
    glow.addColorStop(0, 'rgba(255,220,120,0.85)'); glow.addColorStop(1, 'rgba(255,220,120,0)');
    ctx.fillStyle = glow; ctx.fillRect(px - 14, py - 14, cell + 28, cell + 28);
    ctx.fillStyle = '#5a4632'; ctx.fillRect(cx - 7, cy - 4, 14, 26);
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(cx, cy - 12, 9, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8a6a2a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#4a3517'; ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('BEACON', cx, py + cell - 4);
  } else if (ch === 'D') {                              // dock
    ctx.strokeStyle = '#5f4630'; ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(px + 6, py + 16 + i * 15); ctx.lineTo(px + cell - 6, py + 16 + i * 15); ctx.stroke();
    }
    ctx.fillStyle = '#fff3d6'; ctx.font = 'bold 12px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('DOCK', cx, py + 14);
  } else {                                              // shore: patches, tufts, speckle
    ctx.fillStyle = (x * 3 + y * 5) % 4 === 0 ? 'rgba(120,140,80,0.35)' : 'rgba(160,120,70,0.22)';
    ctx.beginPath(); ctx.ellipse(px + 18 + (x * 13 + y * 7) % 26, py + 20 + (x * 7 + y * 11) % 24, 15, 8, 0.4, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(90,120,60,0.8)'; ctx.lineWidth = 1.8;
    for (let i = 0; i < 3; i++) {
      const gx = px + 12 + ((x * 19 + y * 3 + i * 17) % 38), gy = py + 46 - ((x + y * 5 + i * 9) % 14);
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 8);
      ctx.moveTo(gx + 3, gy); ctx.lineTo(gx + 5, gy - 7); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(90,70,40,0.35)';
    ctx.beginPath(); ctx.arc(px + 14 + ((x * 17 + y * 7) % 30), py + 16 + ((x * 5 + y * 13) % 28), 2.2, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(px + 40 - ((x * 11) % 18), py + 44 - ((y * 9) % 16), 1.8, 0, 7); ctx.fill();
  }
}

function drawOverlays(ctx, battle, selected) {
  if (!selected || selected.hp <= 0) return;
  const { boardX, boardY, cell } = LAYOUT;
  const reach = moveRange(battle, selected);
  const { now, threat } = attackRange(battle, selected);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const px = boardX + x * cell, py = boardY + y * cell, k = key(x, y);
    if (threat.has(k) && !reach.has(k)) {               // could strike after moving
      ctx.fillStyle = 'rgba(255,70,70,0.20)'; ctx.fillRect(px + 2, py + 2, cell - 4, cell - 4);
    }
    if (reach.has(k)) {                                 // movement range
      ctx.fillStyle = 'rgba(70,170,255,0.34)'; ctx.fillRect(px + 2, py + 2, cell - 4, cell - 4);
      ctx.strokeStyle = 'rgba(160,220,255,0.9)'; ctx.lineWidth = 1.6;
      ctx.strokeRect(px + 3, py + 3, cell - 6, cell - 6);
    }
    if (now.has(k)) {                                   // in range right now: red corners
      ctx.strokeStyle = '#ff4040'; ctx.lineWidth = 3.4;
      const c = 13;
      for (const [cx, cy, sx, sy] of [[px + 3, py + 3, 1, 1], [px + cell - 3, py + 3, -1, 1],
                                      [px + 3, py + cell - 3, 1, -1], [px + cell - 3, py + cell - 3, -1, -1]]) {
        ctx.beginPath(); ctx.moveTo(cx + sx * c, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * c); ctx.stroke();
      }
    }
  }
}

const ICON_DRAW = {
  lantern(ctx, cx, cy, s) { ctx.fillStyle = '#fff3b0'; ctx.fillRect(cx - 4 * s, cy - 7 * s, 8 * s, 12 * s);
    ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 1.8 * s; ctx.strokeRect(cx - 4 * s, cy - 7 * s, 8 * s, 12 * s); },
  cannon(ctx, cx, cy, s) { ctx.fillStyle = '#ffe3c2'; ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.5);
    ctx.fillRect(-2 * s, -3 * s, 15 * s, 6 * s); ctx.restore();
    ctx.beginPath(); ctx.arc(cx - 4 * s, cy + 5 * s, 4.4 * s, 0, 7); ctx.fill(); },
  harpoon(ctx, cx, cy, s) { ctx.strokeStyle = '#e8fbff'; ctx.lineWidth = 2.6 * s;
    ctx.beginPath(); ctx.moveTo(cx - 8 * s, cy + 8 * s); ctx.lineTo(cx + 7 * s, cy - 7 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 7 * s, cy - 7 * s); ctx.lineTo(cx + 1 * s, cy - 6 * s);
    ctx.moveTo(cx + 7 * s, cy - 7 * s); ctx.lineTo(cx + 6 * s, cy - 1 * s); ctx.stroke(); },
  shield(ctx, cx, cy, s) { ctx.fillStyle = '#eaffea'; ctx.beginPath();
    ctx.moveTo(cx, cy - 9 * s); ctx.lineTo(cx + 7 * s, cy - 5 * s); ctx.lineTo(cx + 7 * s, cy + 2 * s);
    ctx.quadraticCurveTo(cx + 7 * s, cy + 8 * s, cx, cy + 11 * s);
    ctx.quadraticCurveTo(cx - 7 * s, cy + 8 * s, cx - 7 * s, cy + 2 * s);
    ctx.lineTo(cx - 7 * s, cy - 5 * s); ctx.closePath(); ctx.fill(); },
  gull(ctx, cx, cy, s) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.8 * s;
    ctx.beginPath(); ctx.moveTo(cx - 10 * s, cy + 2 * s);
    ctx.quadraticCurveTo(cx - 4 * s, cy - 7 * s, cx, cy);
    ctx.quadraticCurveTo(cx + 4 * s, cy - 7 * s, cx + 10 * s, cy + 2 * s); ctx.stroke(); },
  wave(ctx, cx, cy, s) { ctx.strokeStyle = '#f3e8ff'; ctx.lineWidth = 2.8 * s;
    ctx.beginPath(); ctx.moveTo(cx - 10 * s, cy + 3 * s);
    ctx.quadraticCurveTo(cx - 5 * s, cy - 6 * s, cx, cy + 3 * s);
    ctx.quadraticCurveTo(cx + 5 * s, cy + 11 * s, cx + 10 * s, cy + 3 * s); ctx.stroke(); },
  axe(ctx, cx, cy, s) { ctx.strokeStyle = '#ffe1e1'; ctx.lineWidth = 2.6 * s;
    ctx.beginPath(); ctx.moveTo(cx - 6 * s, cy + 9 * s); ctx.lineTo(cx + 6 * s, cy - 8 * s); ctx.stroke();
    ctx.fillStyle = '#ffd6d6'; ctx.beginPath(); ctx.arc(cx + 5 * s, cy - 5 * s, 5.4 * s, -1.2, 1.6); ctx.fill(); },
  bow(ctx, cx, cy, s) { ctx.strokeStyle = '#ffe1ec'; ctx.lineWidth = 2.6 * s;
    ctx.beginPath(); ctx.arc(cx - 2 * s, cy, 9 * s, -1.25, 1.25); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 3.4 * s, cy - 8.4 * s); ctx.lineTo(cx + 3.4 * s, cy + 8.4 * s); ctx.stroke(); },
  claw(ctx, cx, cy, s) { ctx.strokeStyle = '#f0dcff'; ctx.lineWidth = 2.8 * s;
    for (let i = -1; i <= 1; i++) { ctx.beginPath();
      ctx.moveTo(cx + i * 6 * s, cy - 8 * s);
      ctx.quadraticCurveTo(cx + i * 8 * s, cy, cx + i * 5 * s, cy + 9 * s); ctx.stroke(); } },
  fog(ctx, cx, cy, s) { ctx.fillStyle = 'rgba(240,246,255,0.92)';
    for (const [dx, dy, r] of [[-5, 2, 5.4], [0, -3, 6.4], [5, 2, 5.4]]) {
      ctx.beginPath(); ctx.arc(cx + dx * s, cy + dy * s, r * s, 0, 7); ctx.fill(); } },
  crown(ctx, cx, cy, s) { ctx.fillStyle = '#ffe66d'; ctx.beginPath();
    ctx.moveTo(cx - 9 * s, cy + 6 * s); ctx.lineTo(cx - 9 * s, cy - 5 * s); ctx.lineTo(cx - 3 * s, cy);
    ctx.lineTo(cx, cy - 8 * s); ctx.lineTo(cx + 3 * s, cy); ctx.lineTo(cx + 9 * s, cy - 5 * s);
    ctx.lineTo(cx + 9 * s, cy + 6 * s); ctx.closePath(); ctx.fill(); },
  skiff(ctx, cx, cy, s) { ctx.fillStyle = '#fff3d6'; ctx.beginPath();
    ctx.moveTo(cx - 12 * s, cy + 4 * s); ctx.lineTo(cx + 12 * s, cy + 4 * s);
    ctx.lineTo(cx + 7 * s, cy + 10 * s); ctx.lineTo(cx - 7 * s, cy + 10 * s); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.moveTo(cx, cy + 4 * s); ctx.lineTo(cx, cy - 11 * s); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.beginPath();
    ctx.moveTo(cx, cy - 11 * s); ctx.lineTo(cx + 9 * s, cy - 3 * s); ctx.lineTo(cx, cy - 3 * s); ctx.closePath(); ctx.fill(); },
};
export function drawIcon(ctx, icon, cx, cy, s = 1) { (ICON_DRAW[icon] || ICON_DRAW.lantern)(ctx, cx, cy, s); }

function drawUnit(ctx, battle, unit, selected, forecastId, t) {
  const { px, py } = tileCenter(unit.x, unit.y);
  const cls = CLASSES[unit.cls];
  const color = unit.cls === 'skiff' ? '#e9c46a' : cls.color;
  const bob = Math.sin(t / 420 + unit.id * 1.7) * 1.6;
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(px, py + 21, 19, 6, 0, 0, 7); ctx.fill();
  if (selected) {
    ctx.strokeStyle = '#ffe66d'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(px, py + bob, 25 + Math.sin(t / 180) * 2, 0, 7); ctx.stroke();
  }
  if (unit.id === forecastId) {
    ctx.strokeStyle = '#ff4040'; ctx.lineWidth = 3.4;
    ctx.strokeRect(px - 26, py - 26 + bob, 52, 52);
  }
  // token body: keepers round + gold rim, raiders spiked + dark rim
  ctx.beginPath(); ctx.arc(px, py + bob, 20, 0, 7);
  ctx.fillStyle = color; ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = unit.side === 'enemy' ? '#2b0d12' : '#fff7dd'; ctx.stroke();
  if (unit.side === 'enemy') {
    ctx.fillStyle = '#2b0d12';
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + 0.4;
      ctx.beginPath();
      ctx.moveTo(px + Math.cos(a) * 19, py + bob + Math.sin(a) * 19);
      ctx.lineTo(px + Math.cos(a + 0.16) * 26, py + bob + Math.sin(a + 0.16) * 26);
      ctx.lineTo(px + Math.cos(a + 0.32) * 19, py + bob + Math.sin(a + 0.32) * 19);
      ctx.fill();
    }
  }
  drawIcon(ctx, unit.cls === 'skiff' ? 'skiff' : cls.icon, px, py + bob, 1);
  if (unit.acted && unit.side === 'player') {
    ctx.fillStyle = 'rgba(10,25,40,0.45)';
    ctx.beginPath(); ctx.arc(px, py + bob, 20, 0, 7); ctx.fill();
    ctx.fillStyle = '#cfe8ff'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('✓', px, py + bob + 5);
  }
  if (unit.marked) {
    ctx.fillStyle = '#ff2e63'; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('◎', px + 17, py - 13 + bob);
  }
  if (unit.shield > 0) {
    ctx.strokeStyle = 'rgba(140,230,255,0.95)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(px, py + bob, 23.5, -2.4, -0.7); ctx.stroke();
  }
  // name + HP bar
  ctx.font = 'bold 11.5px Georgia, serif'; ctx.textAlign = 'center';
  const label = unit.name.split(' ')[0];
  ctx.fillStyle = 'rgba(6,22,36,0.72)';
  const w = ctx.measureText(label).width + 8;
  ctx.fillRect(px - w / 2, py + 23, w, 14);
  ctx.fillStyle = unit.side === 'enemy' ? '#ffb3b3' : '#fff7dd';
  ctx.fillText(label, px, py + 34);
  const hpw = 42, frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = 'rgba(6,22,36,0.8)'; ctx.fillRect(px - hpw / 2 - 1, py - 30 + bob, hpw + 2, 7);
  ctx.fillStyle = frac > 0.5 ? '#57cc5e' : frac > 0.25 ? '#ffb703' : '#ef233c';
  ctx.fillRect(px - hpw / 2, py - 29 + bob, hpw * frac, 5);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 9.5px Georgia, serif';
  ctx.fillText(unit.hp + '', px, py - 33 + bob);
}

export function drawBoard(ctx, battle, selected, forecastId, cursor, t) {
  const { boardX, boardY, cell } = LAYOUT;
  ctx.fillStyle = '#0a2e44';
  ctx.fillRect(boardX - 6, boardY - 6, COLS * cell + 12, ROWS * cell + 12);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrain(ctx, battle, x, y, t);
  drawOverlays(ctx, battle, selected);
  if (cursor) {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6;
    ctx.strokeRect(boardX + cursor.x * cell + 2, boardY + cursor.y * cell + 2, cell - 4, cell - 4);
  }
  const units = [...battle.units].filter((u) => u.hp > 0).sort((a, b) => a.y - b.y);
  for (const u of units) drawUnit(ctx, battle, u, selected && u.id === selected.id, forecastId, t);
  // floating combat text
  for (const fx of battle.fx) {
    const { px, py } = tileCenter(fx.x, fx.y);
    const age = fx.t;
    ctx.globalAlpha = Math.max(0, 1 - age / 90);
    ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillStyle = fx.kind === 'heal' ? '#7bf1a8' : fx.kind === 'miss' ? '#cfd8dc' : '#ffe66d';
    ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 3.4;
    const yy = py - 34 - age * 0.45;
    ctx.strokeText(fx.text, px, yy); ctx.fillText(fx.text, px, yy);
    ctx.globalAlpha = 1;
  }
}
