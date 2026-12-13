// Combat: damage forecasts before you commit, attacks, counters, abilities.
// Every miss says why — cover, height, tide and marks all feed the forecast.
import { CLASSES } from './data.js';
import { dist, tileAt, unitAt, inBounds } from './board.js';

export function hitChance(battle, atk, def) {
  let hit = 85 + (atk.hitBonus || 0);
  const reasons = [];
  if (tileAt(battle, atk.x, atk.y) === '^') { hit += 10; reasons.push('high rocks +10'); }
  if (tileAt(battle, def.x, def.y) === 'f') { hit -= 20; reasons.push('kelp cover -20'); }
  if (tileAt(battle, atk.x, atk.y) === '~' && battle.tide >= 2) { hit -= 15; reasons.push('flooded footing -15'); }
  if (def.marked) { hit += 25; reasons.push('marked +25'); }
  if (dist(atk, def) > 2) { hit -= 5; reasons.push('long shot -5'); }
  return { hit: Math.max(30, Math.min(100, hit)), reasons };
}

export function forecast(battle, atk, def) {
  const { hit, reasons } = hitChance(battle, atk, def);
  let dmg = atk.dmg + (tileAt(battle, atk.x, atk.y) === '^' ? 2 : 0);
  const counter = def.hp > 0 && dist(def, atk) <= def.range
    ? { dmg: Math.max(1, Math.round(def.dmg * 0.6)), hit: hitChance(battle, def, atk).hit }
    : null;
  return { hit, dmg, crit: 10, reasons, counter, kills: dmg >= def.hp + (def.shield || 0) };
}

function hurt(battle, unit, amount, source) {
  let left = amount;
  if (unit.shield > 0) { const absorbed = Math.min(unit.shield, left); unit.shield -= absorbed; left -= absorbed; }
  unit.hp -= left;
  battle.fx.push({ kind: 'dmg', x: unit.x, y: unit.y, text: '-' + amount, t: 0 });
  if (unit.hp <= 0) {
    unit.hp = 0;
    battle.log.unshift(`${unit.name} is down!`);
    battle.fx.push({ kind: 'down', x: unit.x, y: unit.y, text: 'DOWN', t: 0 });
    if (source && source.side === 'player') { source.kills = (source.kills || 0) + 1; gainXp(battle, source, 34); }
  }
  return left;
}

export function gainXp(battle, unit, amount) {
  if (unit.side !== 'player') return;
  unit.xp += amount;
  while (unit.xp >= 100) {
    unit.xp -= 100; unit.level++;
    unit.maxHp += 4; unit.hp = Math.min(unit.maxHp, unit.hp + 8); unit.dmg += 1;
    battle.log.unshift(`${unit.name} reaches level ${unit.level}!`);
    battle.fx.push({ kind: 'level', x: unit.x, y: unit.y, text: 'LEVEL ' + unit.level, t: 0 });
  }
}

export function doAttack(battle, atk, def, rng) {
  const f = forecast(battle, atk, def);
  atk.acted = true;
  if (rng.chance(f.hit)) {
    const crit = rng.chance(f.crit);
    const dmg = crit ? Math.round(f.dmg * 1.6) : f.dmg;
    battle.log.unshift(`${atk.name} hits ${def.name} for ${dmg}${crit ? ' — CRITICAL!' : ''}`);
    battle.fx.push({ kind: 'hit', x: def.x, y: def.y, text: crit ? 'CRIT ' + dmg : '' + dmg, t: 0 });
    hurt(battle, def, dmg, atk);
    gainXp(battle, atk, 12);
  } else {
    const why = f.reasons.length ? ` (${f.reasons.join(', ')})` : '';
    battle.log.unshift(`${atk.name} misses ${def.name}${why}`);
    battle.fx.push({ kind: 'miss', x: def.x, y: def.y, text: 'MISS', t: 0 });
  }
  if (def.hp > 0 && f.counter && atk.hp > 0 && rng.chance(f.counter.hit)) {
    battle.log.unshift(`${def.name} counters for ${f.counter.dmg}`);
    hurt(battle, atk, f.counter.dmg, def);
  }
}

function pushUnit(battle, unit, from, tiles) {
  let dx = Math.sign(unit.x - from.x), dy = Math.sign(unit.y - from.y);
  if (dx && dy) { if (Math.abs(unit.x - from.x) >= Math.abs(unit.y - from.y)) dy = 0; else dx = 0; }
  for (let i = 0; i < tiles; i++) {
    const nx = unit.x + dx, ny = unit.y + dy;
    if (!inBounds(nx, ny) || unitAt(battle, nx, ny)) break;
    const ch = tileAt(battle, nx, ny);
    if (ch === '#' || ch === 'W') { hurt(battle, unit, 3, from); battle.log.unshift(`${unit.name} slams into the reef!`); break; }
    unit.x = nx; unit.y = ny;
    if (ch === '~' && battle.tide >= 2) hurt(battle, unit, 2, from);
  }
}

export function doAbility(battle, unit, ability, target, rng) {
  unit.acted = true;
  unit.cooldowns[ability.id] = ability.cd - (battle.bells && unit.side === 'player' ? 1 : 0);
  const label = `${unit.name}: ${ability.name}`;
  switch (ability.kind) {
    case 'heal':
      target.hp = Math.min(target.maxHp, target.hp + ability.power);
      battle.log.unshift(`${label} — ${target.name} +${ability.power} HP`);
      battle.fx.push({ kind: 'heal', x: target.x, y: target.y, text: '+' + ability.power, t: 0 });
      gainXp(battle, unit, 14); break;
    case 'mark':
      target.marked = true;
      battle.log.unshift(`${label} — ${target.name} is marked (+25% to be hit)`);
      battle.fx.push({ kind: 'mark', x: target.x, y: target.y, text: 'MARKED', t: 0 });
      gainXp(battle, unit, 10); break;
    case 'shield':
      target.shield = (target.shield || 0) + ability.power;
      battle.log.unshift(`${label} — ${target.name} gains ${ability.power} shield`);
      battle.fx.push({ kind: 'heal', x: target.x, y: target.y, text: 'SHIELD', t: 0 });
      gainXp(battle, unit, 10); break;
    case 'splash': {
      battle.log.unshift(`${label} on ${target.name}!`);
      battle.fx.push({ kind: 'boom', x: target.x, y: target.y, text: 'BOOM', t: 0 });
      for (const u of battle.units.filter((v) => v.hp > 0 && dist(v, target) <= 1 && v.side !== unit.side))
        hurt(battle, u, ability.power, unit);
      gainXp(battle, unit, 16); break; }
    case 'strike':
      battle.log.unshift(`${label} — ${target.name} takes ${ability.power}`);
      hurt(battle, target, ability.power, unit); gainXp(battle, unit, 14); break;
    case 'push':
      battle.log.unshift(`${label} — ${target.name} is shoved back`);
      hurt(battle, target, ability.power, unit);
      if (target.hp > 0) pushUnit(battle, target, unit, 2);
      gainXp(battle, unit, 14); break;
    case 'pull': {
      battle.log.unshift(`${label} — ${target.name} is dragged in`);
      hurt(battle, target, ability.power, unit);
      if (target.hp > 0) pushUnit(battle, target, { x: unit.x * 2 - target.x, y: unit.y * 2 - target.y }, 2);
      gainXp(battle, unit, 14); break; }
    case 'dash':
      unit.moveLeft += ability.power; unit.acted = false;
      battle.log.unshift(`${label} — ${unit.name} rides the current`);
      break;
  }
}

export function abilityReady(unit, ability) {
  return !(unit.cooldowns[ability.id] > 0);
}
export { CLASSES };
