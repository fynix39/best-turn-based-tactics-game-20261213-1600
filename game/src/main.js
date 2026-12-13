// Salt & Signal: Lighthouse Tactics — game wiring: screens, turns, the
// animated raider phase, autopilot, and deterministic screenshot scenes.
// ?seed=N picks the RNG seed. ?shot=1..4 stages the dossier screenshots by
// really playing the game with the autopilot. ?auto=1 lets it play itself.
import { CLASSES, MISSIONS, REFITS } from './data.js';
import { makeRng, seedFromUrl } from './rng.js';
import { moveRange, dist, unitAt } from './board.js';
import { doAttack, doAbility, abilityReady } from './combat.js';
import { newCampaign, startMission as buildBattle, checkEnd, endRound, settleMission } from './campaign.js';
import { takeUnitTurn, takeSideTurn } from './ai.js';
import { drawBoard } from './render.js';
import { drawTopBar, drawTurnOrder, drawSidePanel, drawBottomBar, drawCampaign, drawRefit, drawOver } from './hud.js';
import { attachInput } from './input.js';
import { sfx, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = seedFromUrl();

const G = {
  screen: 'campaign', campaign: newCampaign(), battle: null, seed,
  rng: makeRng(seed), mouse: { x: 0, y: 0 }, buttons: [], cursor: { x: 1, y: 4 },
  enemyQueue: [], enemyTimer: 0, settled: false,
  toggleMute: () => toggleMute(),
  newGame() { G.campaign = newCampaign(); G.rng = makeRng(seed); G.screen = 'campaign'; },
  startMission(idx) {
    G.battle = buildBattle(G.campaign, idx, G.rng);
    G.screen = 'battle'; G.settled = false; G.enemyQueue = [];
    const first = G.battle.units.find((u) => u.side === 'player');
    if (first) { G.battle.selectedId = first.id; G.cursor = { x: first.x, y: first.y }; }
    sfx.turn();
  },
  restartMission() { if (G.battle) G.startMission(G.battle.missionIdx); },
  buyRefit(id) {
    const r = REFITS.find((v) => v.id === id);
    if (G.campaign.salvage >= r.cost && G.campaign.refits[id] < r.max) {
      G.campaign.salvage -= r.cost; G.campaign.refits[id]++; sfx.heal();
    }
  },
  selected() { return G.battle?.units.find((u) => u.id === G.battle.selectedId && u.hp > 0); },
  armAbility(id) {
    const sel = G.selected(); if (!sel) return;
    const ab = CLASSES[sel.cls].abilities.find((a) => a.id === id);
    if (!ab || !abilityReady(sel, ab)) return;
    if (ab.kind === 'dash') { doAbility(G.battle, sel, ab, sel, G.rng); sfx.move(); return; }
    G.battle.abilityId = G.battle.abilityId === id ? null : id;
    sfx.select();
  },
  armAbilityByIndex(i) {
    const sel = G.selected(); if (!sel) return;
    const ab = CLASSES[sel.cls].abilities[i];
    if (ab) G.armAbility(ab.id);
  },
  cycleKeeper() {
    const keepers = G.battle.units.filter((u) => u.side === 'player' && u.hp > 0 && !u.acted);
    if (!keepers.length) return;
    const idx = keepers.findIndex((u) => u.id === G.battle.selectedId);
    const next = keepers[(idx + 1) % keepers.length];
    G.battle.selectedId = next.id; G.battle.forecastId = null; G.battle.abilityId = null;
    G.cursor = { x: next.x, y: next.y }; sfx.select();
  },
  clickTile(x, y) {
    const b = G.battle;
    if (!b || b.over || b.phase !== 'player') return;
    const clicked = unitAt(b, x, y);
    const sel = G.selected();
    // Ability targeting
    if (sel && b.abilityId && clicked) {
      const ab = CLASSES[sel.cls].abilities.find((a) => a.id === b.abilityId);
      const wantsFriend = ab.kind === 'heal' || ab.kind === 'shield';
      if (dist(sel, clicked) <= ab.range && (wantsFriend ? clicked.side === 'player' : clicked.side === 'enemy')) {
        doAbility(b, sel, ab, clicked, G.rng);
        b.abilityId = null; sfx[ab.kind === 'splash' ? 'boom' : ab.kind === 'heal' ? 'heal' : 'hit']();
        afterAction(); return;
      }
    }
    if (clicked && clicked.side === 'player') {
      b.selectedId = clicked.id; b.forecastId = null; b.abilityId = null; sfx.select(); return;
    }
    if (clicked && clicked.side === 'enemy') {
      if (sel && sel.side === 'player' && !sel.acted && dist(sel, clicked) <= sel.range) {
        if (b.forecastId === clicked.id) { G.confirmAttack(); return; }
        b.forecastId = clicked.id; sfx.select(); return;
      }
      b.selectedId = clicked.id; b.forecastId = null; return;   // inspect the raider
    }
    if (sel && sel.side === 'player' && !sel.acted && sel.moveLeft > 0) {
      const reach = moveRange(b, sel);
      const cost = reach.get(x + ',' + y);
      if (cost !== undefined && cost > 0) {
        sel.x = x; sel.y = y; sel.moveLeft -= cost;
        b.log.unshift(`${sel.name} moves to ${'ABCDEFGHIJKL'[x]}${y + 1}.`);
        sfx.move(); afterAction();
      }
    }
  },
  confirmAttack() {
    const b = G.battle, sel = G.selected();
    const target = b.units.find((u) => u.id === b.forecastId && u.hp > 0);
    if (!sel || !target || sel.acted) return;
    doAttack(b, sel, target, G.rng);
    b.forecastId = null;
    sfx.hit();
    afterAction();
  },
  endPlayerTurn() {
    const b = G.battle;
    if (!b || b.over || b.phase !== 'player') return;
    b.phase = 'enemy'; b.abilityId = null; b.forecastId = null;
    G.enemyQueue = b.units.filter((u) => u.side === 'enemy' && u.hp > 0)
      .sort((a, c) => c.speed - a.speed);
    G.enemyTimer = 0;
    b.event = 'RAIDER TURN — hold the light!';
    sfx.turn();
  },
};
window.__game = G;

function afterAction() {
  const b = G.battle;
  const end = checkEnd(b);
  if (end && !b.over) {
    b.over = end;
    if (!G.settled) { settleMission(G.campaign, b, end); G.settled = true; }
    sfx[end === 'win' ? 'win' : 'lose']();
  }
}

// --- deterministic screenshot scenes: the autopilot really plays ---
function progressCampaign(doneCount) {
  const c = G.campaign;
  c.done = Array.from({ length: doneCount }, (_, i) => i);
  c.missionIdx = doneCount;
  c.salvage = 145; c.score = 2840;
  c.refits = { lenses: 2, powder: 1, boots: 1, plating: 1, charts: 1, bells: 0 };
  const levels = [4, 3, 4, 3, 3, 4];
  c.roster.forEach((m, i) => {
    m.level = levels[i]; m.xp = 35 + i * 9;
    m.feats = i % 2 ? ['deadeye'] : ['sturdy'];
  });
}
function playRounds(rounds, partialKeepers = 0) {
  const b = G.battle;
  for (let r = 0; r < rounds; r++) {
    takeSideTurn(b, 'player', G.rng);
    if (checkEnd(b)) return;
    takeSideTurn(b, 'enemy', G.rng);
    if (checkEnd(b)) return;
    endRound(b, G.rng);
  }
  const keepers = b.units.filter((u) => u.side === 'player' && u.hp > 0)
    .sort((a, c) => c.speed - a.speed);
  for (let i = 0; i < Math.min(partialKeepers, keepers.length); i++)
    takeUnitTurn(b, keepers[i], G.rng);
}
// Select a keeper who can strike a raider right now (moving legally if
// needed) so the cover shows movement range, attack range AND forecast.
function stageForecast() {
  const b = G.battle;
  const keepers = b.units.filter((u) => u.side === 'player' && u.hp > 0 && !u.acted);
  const foes = b.units.filter((u) => u.side === 'enemy' && u.hp > 0);
  let best = null;
  for (const k of keepers) for (const f of foes) {
    const d = dist(k, f);
    if (d <= k.range && (!best || d < best.d)) best = { k, f, d, move: null };
  }
  if (!best) {
    for (const k of keepers) {
      const reach = moveRange(b, k);
      for (const [keyStr, cost] of reach) {
        const [x, y] = keyStr.split(',').map(Number);
        for (const f of foes) {
          const d = Math.abs(x - f.x) + Math.abs(y - f.y);
          if (d >= 1 && d <= k.range && (!best || cost < best.d))
            best = { k, f, d: cost, move: { x, y, cost } };
        }
      }
    }
    if (best?.move) {
      best.k.x = best.move.x; best.k.y = best.move.y;
      best.k.moveLeft -= best.move.cost;
    }
  }
  if (best) {
    b.selectedId = best.k.id; b.forecastId = best.f.id;
    G.cursor = { x: best.f.x, y: best.f.y };
  }
  b.fx = [];
}
function setupShot(n) {
  if (n === 1) {           // cover: mission 5, round 3, reinforcements landing
    progressCampaign(4); G.startMission(4);
    playRounds(2, 2); stageForecast();
  } else if (n === 2) {    // coast map, four lights lit
    progressCampaign(4); G.screen = 'campaign';
  } else if (n === 3) {    // mission 6 beacon hold, mid-battle
    progressCampaign(5); G.startMission(5);
    playRounds(2, 1); stageForecast();
  } else if (n === 4) {    // refit yard mid-campaign
    progressCampaign(4); G.screen = 'refit';
  }
}

const shot = parseInt(params.get('shot') || '0', 10);
if (shot >= 1 && shot <= 4) setupShot(shot);
if (params.get('auto') === '1') {
  G.startMission(G.campaign.missionIdx);
  setInterval(() => {
    if (G.screen !== 'battle') return;
    if (G.battle.over === 'win') { G.screen = 'refit'; setTimeout(() => G.startMission(G.campaign.missionIdx), 900); return; }
    if (G.battle.over === 'lose') { G.restartMission(); return; }
    if (G.battle.phase === 'player') { takeSideTurn(G.battle, 'player', G.rng); afterAction(); if (!G.battle.over) G.endPlayerTurn(); }
  }, 1400);
}
attachInput(canvas, G);
document.title = 'Salt & Signal: Lighthouse Tactics';

let last = performance.now();
function frame(now) {
  const dt = Math.min(100, now - last); last = now;
  G.buttons = [];
  // animated raider phase, one unit at a time
  if (G.screen === 'battle' && G.battle && G.battle.phase === 'enemy' && !G.battle.over) {
    G.enemyTimer += dt;
    if (G.enemyTimer > 520) {
      G.enemyTimer = 0;
      const unit = G.enemyQueue.shift();
      if (unit && unit.hp > 0) { takeUnitTurn(G.battle, unit, G.rng); sfx.hit(); afterAction(); }
      if (!G.enemyQueue.length && !G.battle.over) {
        endRound(G.battle, G.rng); sfx.tide(); afterAction();
        const first = G.battle.units.find((u) => u.side === 'player' && u.hp > 0);
        if (first) G.battle.selectedId = first.id;
      }
    }
  }
  if (G.battle) {
    for (const fx of G.battle.fx) fx.t += dt / 16.7;
    G.battle.fx = G.battle.fx.filter((fx) => fx.t < 95);
  }
  ctx.fillStyle = '#081c2c'; ctx.fillRect(0, 0, 1280, 720);
  if (G.screen === 'campaign') drawCampaign(ctx, G);
  else if (G.screen === 'refit') drawRefit(ctx, G);
  else if (G.battle) {
    drawTopBar(ctx, G);
    drawTurnOrder(ctx, G);
    drawBoard(ctx, G.battle, G.selected(), G.battle.forecastId, G.cursor, now);
    drawSidePanel(ctx, G);
    drawBottomBar(ctx, G);
    if (G.battle.over) drawOver(ctx, G);
  }
  const status = document.getElementById('status');
  if (status && G.battle) status.textContent =
    `${G.battle.mission.name}, round ${G.battle.round}. ${G.battle.event}`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
