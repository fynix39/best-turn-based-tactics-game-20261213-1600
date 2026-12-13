// Enemy AI — and the autopilot, which plays the keepers with the same brain.
// Positioning matters: it hunts kills, uses cover and high rocks, heals,
// marks, splashes clusters, and walks objectives (beacon, skiff guard).
import { CLASSES } from './data.js';
import { moveRange, dist, tileAt } from './board.js';
import { forecast, doAttack, doAbility, abilityReady } from './combat.js';

const foesOf = (battle, unit) =>
  battle.units.filter((u) => u.hp > 0 && u.side !== unit.side && u.side !== 'escort' || (unit.side === 'enemy' && u.hp > 0 && u.side === 'escort'));
const friendsOf = (battle, unit) =>
  battle.units.filter((u) => u.hp > 0 && (u.side === unit.side || (unit.side === 'player' && u.side === 'escort')));

function goalTile(battle, unit) {
  const m = battle.mission;
  if (unit.side === 'player' && m.objective === 'capture') {
    for (let y = 0; y < 9; y++) for (let x = 0; x < 12; x++)
      if (tileAt(battle, x, y) === 'B') return { x, y };
  }
  if (unit.side === 'player' && m.objective === 'escort') {
    const skiff = battle.units.find((u) => u.side === 'escort' && u.hp > 0);
    if (skiff) return { x: Math.min(11, skiff.x + 2), y: skiff.y === 4 ? 2 : skiff.y };
  }
  const foes = foesOf(battle, unit);
  if (!foes.length) return { x: unit.x, y: unit.y };
  return foes.sort((a, b) => dist(unit, a) - dist(unit, b))[0];
}

export function takeUnitTurn(battle, unit, rng) {
  if (unit.hp <= 0 || unit.acted) return;
  const abilities = (CLASSES[unit.cls]?.abilities || []).filter((a) => abilityReady(unit, a));
  const foes = foesOf(battle, unit), friends = friendsOf(battle, unit);

  // Support first: mend a badly hurt friend in reach.
  for (const ab of abilities.filter((a) => a.kind === 'heal' || a.kind === 'shield')) {
    const hurt = friends.filter((f) => dist(unit, f) <= ab.range && f.hp < f.maxHp * 0.55)
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (hurt) { doAbility(battle, unit, ab, hurt, rng); return; }
  }
  // Splash a cluster.
  for (const ab of abilities.filter((a) => a.kind === 'splash')) {
    const target = foes.filter((f) => dist(unit, f) <= ab.range &&
      foes.filter((o) => dist(o, f) <= 1).length >= 2)[0];
    if (target) { doAbility(battle, unit, ab, target, rng); return; }
  }
  // Mark the toughest foe in reach, if nobody marked it yet.
  for (const ab of abilities.filter((a) => a.kind === 'mark')) {
    const target = foes.filter((f) => dist(unit, f) <= ab.range && !f.marked)
      .sort((a, b) => b.hp - a.hp)[0];
    if (target && rng.chance(70)) { doAbility(battle, unit, ab, target, rng); return; }
  }

  // Best attack from any reachable tile.
  const reach = moveRange(battle, unit);
  let best = null;
  for (const k of reach.keys()) {
    const [x, y] = k.split(',').map(Number);
    const ghost = { ...unit, x, y };
    for (const foe of foes) {
      const d = Math.abs(x - foe.x) + Math.abs(y - foe.y);
      if (d < 1 || d > unit.range) continue;
      const f = forecast(battle, ghost, foe);
      let score = f.dmg * f.hit / 100 + (f.kills ? 30 : 0) - (f.counter ? f.counter.dmg * 0.5 : 0);
      if (foe.side === 'escort') score += 18;              // raiders hunt the skiff
      if (tileAt(battle, x, y) === 'f') score += 2;
      if (tileAt(battle, x, y) === '^') score += 2;
      if (!best || score > best.score) best = { x, y, foe, score };
    }
  }
  if (best && best.score > 1.5) {
    unit.x = best.x; unit.y = best.y; unit.moveLeft = 0;
    doAttack(battle, unit, best.foe, rng);
    return;
  }
  // Otherwise advance on the objective / nearest foe, ending in good terrain.
  const goal = goalTile(battle, unit);
  let bestTile = { x: unit.x, y: unit.y }, bestScore = -1e9;
  for (const k of reach.keys()) {
    const [x, y] = k.split(',').map(Number);
    let score = -dist({ x, y }, goal) * 3;
    if (tileAt(battle, x, y) === 'f') score += 2;
    if (tileAt(battle, x, y) === '^') score += 2;
    if (tileAt(battle, x, y) === 'B' && unit.side === 'player') score += 12;
    if (tileAt(battle, x, y) === '~' && battle.tide >= 2) score -= 3;
    if (score > bestScore) { bestScore = score; bestTile = { x, y }; }
  }
  unit.x = bestTile.x; unit.y = bestTile.y; unit.moveLeft = 0; unit.acted = true;
  battle.log.unshift(`${unit.name} advances.`);
}

// One full side's turn, instantly (autopilot + screenshots + verification).
export function takeSideTurn(battle, side, rng) {
  const order = battle.units
    .filter((u) => u.hp > 0 && u.side === side)
    .sort((a, b) => b.speed - a.speed);
  for (const unit of order) takeUnitTurn(battle, unit, rng);
}
