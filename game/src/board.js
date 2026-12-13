// The grid: terrain, tide, movement ranges (Dijkstra) and attack ranges.
import { COLS, ROWS } from './data.js';

export const TERRAIN = {
  '.': { name: 'Shore', cost: 1 },
  '~': { name: 'Tide shallows', cost: 2 },
  'W': { name: 'Deep water', cost: 99, blocked: true },
  '#': { name: 'Reef rock', cost: 99, blocked: true },
  '^': { name: 'High rocks', cost: 2, high: true },
  'f': { name: 'Kelp cover', cost: 1, cover: true },
  'B': { name: 'Beacon', cost: 1, beacon: true },
  'D': { name: 'Dock', cost: 1, dock: true },
};
export const key = (x, y) => x + ',' + y;
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const tileAt = (battle, x, y) => battle.grid[y][x];
export const unitAt = (battle, x, y) =>
  battle.units.find((u) => u.hp > 0 && u.x === x && u.y === y);

export function moveCost(battle, unit, x, y) {
  const t = TERRAIN[tileAt(battle, x, y)];
  if (!t || t.blocked) return 99;
  let c = t.cost;
  if (tileAt(battle, x, y) === '~') {
    if (unit.cls === 'diver') c = 1;                       // Sella swims free
    else if (battle.tide >= 2) c += 1;                     // high tide floods
    if (unit.side === 'player' && battle.charts) c = Math.max(1, c - 1);
  }
  return c;
}

// Every tile the unit can reach this turn, with the cheapest cost to enter.
export function moveRange(battle, unit) {
  const budget = unit.moveLeft;
  const best = new Map([[key(unit.x, unit.y), 0]]);
  const queue = [{ x: unit.x, y: unit.y, c: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.c - b.c);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBounds(x, y)) continue;
      const occ = unitAt(battle, x, y);
      if (occ && occ.side !== unit.side) continue;         // cannot pass foes
      const c = cur.c + moveCost(battle, unit, x, y);
      if (c > budget) continue;
      if (c < (best.get(key(x, y)) ?? 99)) {
        best.set(key(x, y), c);
        queue.push({ x, y, c });
      }
    }
  }
  for (const [k] of best) {                                 // cannot end on a unit
    const [x, y] = k.split(',').map(Number);
    const occ = unitAt(battle, x, y);
    if (occ && occ.id !== unit.id) best.delete(k);
  }
  return best;
}

// Tiles the unit could strike from anywhere it can still move to (threat zone),
// plus tiles in range right now. The overlay draws both, differently.
export function attackRange(battle, unit) {
  const now = new Set(), threat = new Set();
  const reach = moveRange(battle, unit);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d0 = Math.abs(x - unit.x) + Math.abs(y - unit.y);
    if (d0 >= 1 && d0 <= unit.range) now.add(key(x, y));
    for (const k of reach.keys()) {
      const [rx, ry] = k.split(',').map(Number);
      const d = Math.abs(x - rx) + Math.abs(y - ry);
      if (d >= 1 && d <= unit.range) { threat.add(key(x, y)); break; }
    }
  }
  return { now, threat };
}

export function terrainNotes(battle, unit) {
  const ch = tileAt(battle, unit.x, unit.y);
  const notes = [];
  if (ch === '^') notes.push('High rocks: +10% hit, +2 dmg');
  if (ch === 'f') notes.push('Kelp cover: foes -20% hit');
  if (ch === '~') notes.push(battle.tide >= 2 ? 'Flooded shallows: -15% hit' : 'Shallows: slow crossing');
  if (ch === 'B') notes.push('On the beacon');
  return notes;
}
