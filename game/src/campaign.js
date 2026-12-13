// Campaign state: the six keepers persist across all eight lighthouse
// missions — levels, feats, refits and salvage carry over.
import { CLASSES, ROSTER, MISSIONS, REFITS, FOE_NAMES } from './data.js';
import { tileAt } from './board.js';

export function newCampaign() {
  return {
    missionIdx: 0, done: [], salvage: 90, score: 0,
    roster: ROSTER.map((r) => ({ ...r, level: 1, xp: 0, feats: [] })),
    refits: Object.fromEntries(REFITS.map((r) => [r.id, 0])),
  };
}

function keeperStats(campaign, member) {
  const base = CLASSES[member.cls], rf = campaign.refits, lv = member.level - 1;
  const feat = (id) => member.feats.includes(id);
  return {
    hp: base.hp + lv * 4 + rf.plating * 4 + (feat('sturdy') ? 6 : 0),
    move: base.move + rf.boots + (feat('swift') ? 1 : 0),
    range: base.range,
    dmg: base.dmg + lv + rf.powder + (feat('heavy') ? 2 : 0),
    hitBonus: rf.lenses * 5 + (feat('deadeye') ? 10 : 0),
    speed: base.speed,
  };
}

let nextId = 1;
export function startMission(campaign, missionIdx, rng) {
  const mission = MISSIONS[missionIdx];
  const battle = {
    mission, missionIdx, grid: mission.rows.map((r) => r.split('')),
    units: [], round: 1, phase: 'player', tide: 0, log: [], fx: [],
    selectedId: null, forecastId: null, abilityId: null, beaconHold: 0,
    charts: campaign.refits.charts > 0, bells: campaign.refits.bells > 0,
    event: '', over: null, kills: 0,
  };
  const spawns = [[1, 4], [1, 3], [1, 5], [2, 4], [1, 2], [2, 6]];
  campaign.roster.forEach((member, i) => {
    const st = keeperStats(campaign, member);
    battle.units.push({
      id: nextId++, name: member.name, cls: member.cls, side: 'player',
      x: spawns[i][0], y: spawns[i][1], hp: st.hp, maxHp: st.hp, shield: 0,
      move: st.move, moveLeft: st.move, range: st.range, dmg: st.dmg,
      hitBonus: st.hitBonus, speed: st.speed, level: member.level, xp: member.xp,
      acted: false, marked: false, cooldowns: {}, kills: 0, rosterIdx: i,
    });
  });
  spawnFoes(battle, mission.foes, rng);
  if (mission.objective === 'escort') {
    battle.units.push({
      id: nextId++, name: mission.id === 7 ? 'Bell Barge' : 'Oil Skiff', cls: 'skiff', side: 'escort',
      x: 1, y: 4, hp: 46, maxHp: 46, shield: 0, move: 2, moveLeft: 2, range: 0, dmg: 0,
      hitBonus: 0, speed: 1, level: 1, xp: 0, acted: true, marked: false, cooldowns: {}, kills: 0,
    });
    // keepers shuffle aside so the skiff has its lane
    for (const u of battle.units) if (u.side === 'player' && u.x === 1 && u.y === 4) u.y = 6;
  }
  battle.log.unshift(mission.story);
  battle.event = `Mission ${mission.id}/8 — ${mission.objText}`;
  return battle;
}

export function spawnFoes(battle, foes, rng) {
  for (const [cls, x, y] of foes) {
    const base = CLASSES[cls];
    const scale = 1 + (battle.missionIdx) * 0.06;
    battle.units.push({
      id: nextId++, name: cls === 'captain' ? 'Captain Vesskar'
        : FOE_NAMES.find((n) => !battle.units.some((u) => u.name === n)) || 'Raider',
      cls, side: 'enemy', x, y, hp: Math.round(base.hp * scale), maxHp: Math.round(base.hp * scale),
      shield: 0, move: base.move, moveLeft: base.move, range: base.range,
      dmg: base.dmg + Math.floor(battle.missionIdx / 3), hitBonus: 0, speed: base.speed,
      level: 1 + Math.floor(battle.missionIdx / 2), xp: 0, acted: false, marked: false,
      cooldowns: {}, kills: 0,
    });
  }
}

export const alive = (battle, side) => battle.units.filter((u) => u.hp > 0 && u.side === side);

// Returns 'win' | 'lose' | null. Objectives end the map, one way or another.
export function checkEnd(battle) {
  const m = battle.mission;
  if (alive(battle, 'player').length === 0) return 'lose';
  if (m.objective === 'escort') {
    const skiff = battle.units.find((u) => u.side === 'escort');
    if (!skiff || skiff.hp <= 0) return 'lose';
    if (tileAt(battle, skiff.x, skiff.y) === 'D' || skiff.x >= 11) return 'win';
  }
  if (m.objective === 'defeat' && alive(battle, 'enemy').length === 0) return 'win';
  if (m.objective === 'capture' && battle.beaconHold >= (m.beaconRounds || 2)) return 'win';
  if (m.objective === 'survive' && battle.round > (m.surviveRounds || 5)) return 'win';
  return null;
}

// End of a full round: tide turns, reinforcements land, the skiff sails,
// beacon holding is counted, cooldowns tick.
export function endRound(battle, rng) {
  const m = battle.mission;
  battle.round++;
  battle.tide = (battle.round - 1) % 3;
  const tideNames = ['LOW TIDE — shallows are open', 'RISING TIDE — mind the shallows', 'HIGH TIDE — the shallows flood!'];
  battle.event = tideNames[battle.tide];
  battle.log.unshift(`— Round ${battle.round}: ${tideNames[battle.tide].toLowerCase()} —`);
  for (const r of m.reinforcements || []) {
    if (r.round === battle.round) {
      spawnFoes(battle, r.foes, rng);
      battle.event = 'REINFORCEMENTS — raiders land from the fog!';
      battle.log.unshift('Reinforcements! More raiders climb from the water.');
    }
  }
  if (m.objective === 'capture') {
    const onBeacon = battle.units.some((u) => u.hp > 0 && u.side === 'player' && tileAt(battle, u.x, u.y) === 'B');
    battle.beaconHold = onBeacon ? battle.beaconHold + 1 : 0;
    if (onBeacon) battle.log.unshift(`Beacon held ${battle.beaconHold}/${m.beaconRounds || 2} rounds.`);
  }
  if (m.objective === 'escort') {
    const skiff = battle.units.find((u) => u.side === 'escort' && u.hp > 0);
    if (skiff) {
      for (let step = 0; step < 2; step++) {
        // sail east, veering around anyone in the lane
        let moved = false;
        for (const [dx, dy] of [[1, 0], [1, -1], [1, 1], [0, -1], [0, 1]]) {
          const nx = skiff.x + dx, ny = skiff.y + dy;
          if (nx < 0 || nx >= 12 || ny < 0 || ny >= 9) continue;
          const ch = tileAt(battle, nx, ny);
          if (ch === '#' || ch === 'W') continue;
          if (battle.units.some((u) => u.hp > 0 && u.x === nx && u.y === ny)) continue;
          skiff.x = nx; skiff.y = ny; moved = true; break;
        }
        if (!moved) break;
      }
      battle.log.unshift(`The ${skiff.name.toLowerCase()} sails east.`);
    }
  }
  for (const u of battle.units) {
    u.moveLeft = u.move; u.acted = u.side === 'escort'; u.marked = false;
    for (const k of Object.keys(u.cooldowns)) if (u.cooldowns[k] > 0) u.cooldowns[k]--;
  }
  battle.phase = 'player';
  battle.selectedId = null; battle.forecastId = null; battle.abilityId = null;
}

// Fold a finished battle back into the campaign: XP, levels, salvage, score.
export function settleMission(campaign, battle, result) {
  for (const u of battle.units) {
    if (u.side !== 'player') continue;
    const member = campaign.roster[u.rosterIdx];
    member.level = u.level; member.xp = u.xp;
  }
  if (result === 'win') {
    if (!campaign.done.includes(battle.missionIdx)) campaign.done.push(battle.missionIdx);
    campaign.salvage += battle.mission.salvage;
    campaign.score += battle.mission.salvage * 10 + Math.max(0, 400 - battle.round * 25);
    campaign.missionIdx = Math.min(MISSIONS.length - 1, battle.missionIdx + 1);
  }
}
