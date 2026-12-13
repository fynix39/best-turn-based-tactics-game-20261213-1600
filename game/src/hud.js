// HUD and screens: top bar, living turn-order strip, objective card,
// selected-keeper card, damage forecast, ability buttons, campaign map
// of the eight lights, and the refit yard between missions.
import { CLASSES, MISSIONS, REFITS, FEATS } from './data.js';
import { LAYOUT, drawIcon } from './render.js';
import { forecast, abilityReady } from './combat.js';
import { terrainNotes } from './board.js';

export const INK = '#f4ecd8', DIM = '#b8c9d4', GOLD = '#ffd166', PANEL = '#10283c', EDGE = '#2e5a7c';
export function panel(ctx, x, y, w, h, fill = PANEL) {
  ctx.fillStyle = fill; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = EDGE; ctx.lineWidth = 1.6; ctx.strokeRect(x + 0.8, y + 0.8, w - 1.6, h - 1.6);
}
export function text(ctx, str, x, y, size = 15, color = INK, align = 'left', bold = false) {
  ctx.fillStyle = color; ctx.textAlign = align;
  ctx.font = `${bold ? 'bold ' : ''}${size}px Georgia, 'Times New Roman', serif`;
  ctx.fillText(str, x, y);
}
export function wrap(ctx, str, x, y, maxW, size = 14, color = INK, lh = 18) {
  ctx.font = `${size}px Georgia, serif`; ctx.fillStyle = color; ctx.textAlign = 'left';
  let line = '', yy = y;
  for (const word of str.split(' ')) {
    if (ctx.measureText(line + word).width > maxW && line) { ctx.fillText(line, x, yy); yy += lh; line = ''; }
    line += word + ' ';
  }
  if (line) ctx.fillText(line, x, yy);
  return yy + lh;
}
export function button(ctx, G, x, y, w, h, label, action, opts = {}) {
  const hover = G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  ctx.fillStyle = opts.disabled ? '#33424f' : opts.primary ? (hover ? '#ffb703' : '#e89b0c') : hover ? '#1d425f' : '#16324a';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = opts.primary ? '#ffe9b0' : EDGE; ctx.lineWidth = 1.6;
  ctx.strokeRect(x + 0.8, y + 0.8, w - 1.6, h - 1.6);
  text(ctx, label, x + w / 2, y + h / 2 + (opts.size || 16) * 0.36, opts.size || 16,
    opts.disabled ? '#7d8b96' : opts.primary ? '#2b1d05' : INK, 'center', true);
  if (!opts.disabled) G.buttons.push({ x, y, w, h, action });
}

export function drawTopBar(ctx, G) {
  const b = G.battle, m = b.mission;
  panel(ctx, 0, 0, 1280, 62, '#0b2236');
  text(ctx, 'SALT & SIGNAL', 16, 27, 24, GOLD, 'left', true);
  text(ctx, 'Lighthouse Tactics', 16, 50, 14, DIM);
  text(ctx, `Mission ${m.id}/8 · ${m.name}`, 330, 27, 20, INK, 'left', true);
  text(ctx, m.place + ' — ' + m.objText, 330, 50, 14.5, DIM);
  const tideLabel = ['LOW TIDE', 'RISING TIDE', 'HIGH TIDE!'][b.tide];
  text(ctx, `ROUND ${b.round}`, 920, 27, 20, INK, 'right', true);
  text(ctx, tideLabel, 920, 50, 14.5, b.tide >= 2 ? '#7bf1a8' : DIM, 'right', true);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i <= b.tide ? '#4cc9f0' : '#274b63';
    ctx.fillRect(936 + i * 22, 34, 17, 12);
  }
  text(ctx, `⚓ Salvage ${G.campaign.salvage}`, 1264, 27, 18, GOLD, 'right', true);
  text(ctx, `Score ${G.campaign.score}`, 1264, 50, 14.5, DIM, 'right');
}

// Living turn order: every unit by speed, acted units dimmed, next highlighted.
export function drawTurnOrder(ctx, G) {
  const b = G.battle;
  panel(ctx, 10, 66, 1260, 42, '#0d2a42');
  text(ctx, 'TURN ORDER', 20, 92, 13.5, GOLD, 'left', true);
  const order = b.units.filter((u) => u.hp > 0 && u.side !== 'escort')
    .sort((a, c) => c.speed - a.speed || a.id - c.id);
  let x = 122;
  for (const u of order) {
    const w = 86;
    const isNext = b.phase === 'player' && u.side === 'player' && !u.acted &&
      order.find((v) => v.side === 'player' && !v.acted) === u;
    ctx.fillStyle = u.acted ? '#1a2c3a' : u.side === 'enemy' ? '#4a1620' : '#17452e';
    ctx.fillRect(x, 71, w, 32);
    ctx.strokeStyle = isNext ? GOLD : u.side === 'enemy' ? '#8a3049' : '#2e7d52';
    ctx.lineWidth = isNext ? 2.6 : 1.3; ctx.strokeRect(x + 0.7, 71.7, w - 1.4, 30.6);
    const cls = CLASSES[u.cls];
    ctx.beginPath(); ctx.arc(x + 15, 87, 11, 0, 7);
    ctx.fillStyle = u.acted ? '#5a6a76' : cls.color; ctx.fill();
    drawIcon(ctx, cls.icon, x + 15, 87, 0.55);
    text(ctx, u.name.split(' ')[0], x + 30, 84, 12.5, u.acted ? '#7d8b96' : INK, 'left', true);
    text(ctx, `${u.hp} HP`, x + 30, 98, 11, DIM);
    x += w + 5;
    if (x > 1180) break;
  }
  text(ctx, b.phase === 'player' ? 'YOUR TURN' : 'RAIDER TURN', 1260, 93, 15,
    b.phase === 'player' ? '#7bf1a8' : '#ff8fa3', 'right', true);
}

export function drawSidePanel(ctx, G) {
  const b = G.battle, m = b.mission;
  const x = LAYOUT.panelX, w = LAYOUT.panelW;
  panel(ctx, x, 112, w, 540);
  let y = 140;
  // Objective card
  text(ctx, '⚑ OBJECTIVE', x + 16, y, 15, GOLD, 'left', true);
  const foesLeft = b.units.filter((u) => u.hp > 0 && u.side === 'enemy').length;
  const prog = m.objective === 'capture' ? `Beacon held ${b.beaconHold}/${m.beaconRounds || 2} rounds`
    : m.objective === 'survive' ? `Round ${b.round}/${m.surviveRounds} — hold on`
    : m.objective === 'escort' ? 'Skiff sails east each round — guard it'
    : `${foesLeft} raiders remain`;
  text(ctx, m.objText, x + 16, y + 24, 18, INK, 'left', true);
  text(ctx, prog, x + w - 16, y + 24, 15, '#7bf1a8', 'right', true);
  y += 40;
  ctx.fillStyle = '#1d425f'; ctx.fillRect(x + 16, y, w - 32, 26);
  text(ctx, '⚠ ' + b.event, x + 26, y + 18, 14.5, '#ffe9b0', 'left', true);
  y += 42;

  const sel = b.units.find((u) => u.id === b.selectedId && u.hp > 0);
  const target = b.units.find((u) => u.id === b.forecastId && u.hp > 0);
  if (sel) {
    const cls = CLASSES[sel.cls];
    ctx.beginPath(); ctx.arc(x + 40, y + 22, 24, 0, 7);
    ctx.fillStyle = cls.color; ctx.fill();
    ctx.strokeStyle = '#fff7dd'; ctx.lineWidth = 2.6; ctx.stroke();
    drawIcon(ctx, cls.icon, x + 40, y + 22, 1.15);
    text(ctx, `${sel.name} · Lv ${sel.level}`, x + 76, y + 16, 20, INK, 'left', true);
    text(ctx, cls.label + (sel.side === 'enemy' ? ' (raider)' : ''), x + 76, y + 38, 14.5, DIM);
    text(ctx, `HP ${sel.hp}/${sel.maxHp}${sel.shield ? ' +' + sel.shield + ' shield' : ''}`, x + w - 16, y + 16, 16, '#7bf1a8', 'right', true);
    const frac = sel.hp / sel.maxHp;
    ctx.fillStyle = '#26313a'; ctx.fillRect(x + w - 196, y + 24, 180, 10);
    ctx.fillStyle = frac > 0.5 ? '#57cc5e' : frac > 0.25 ? '#ffb703' : '#ef233c';
    ctx.fillRect(x + w - 196, y + 24, 180 * frac, 10);
    y += 56;
    text(ctx, `Move ${sel.moveLeft}/${sel.move}   Range ${sel.range}   Damage ${sel.dmg}   Speed ${sel.speed}`, x + 16, y, 15.5, INK, 'left', true);
    const notes = terrainNotes(b, sel);
    text(ctx, notes.length ? notes.join(' · ') : cls.blurb, x + 16, y + 21, 13.5, DIM);
    y += 36;
    if (sel.side === 'player' && !sel.acted && b.phase === 'player') {
      const abilities = cls.abilities;
      abilities.forEach((ab, i) => {
        const ready = abilityReady(sel, ab);
        const armed = b.abilityId === ab.id;
        button(ctx, G, x + 16 + i * 246, y, 234, 44,
          `${i + 1} ${ab.name}${ready ? '' : ' (' + sel.cooldowns[ab.id] + ')'}`,
          () => G.armAbility(ab.id), { disabled: !ready, primary: armed, size: 15.5 });
        text(ctx, ab.desc, x + 16 + i * 246 + 117, y + 60, 12.5, DIM, 'center');
      });
      y += 74;
      if (b.abilityId) {
        const ab = abilities.find((a) => a.id === b.abilityId);
        text(ctx, `Choose a target for ${ab.name} (range ${ab.range}) — Esc cancels`, x + 16, y, 14.5, GOLD, 'left', true);
        y += 24;
      }
    }
  } else {
    text(ctx, 'Select a keeper — blue tiles are movement,', x + 16, y + 18, 16, INK);
    text(ctx, 'red corners are in weapon range right now.', x + 16, y + 42, 16, INK);
    text(ctx, 'Click a raider to preview the damage forecast.', x + 16, y + 66, 14.5, DIM);
    y += 92;
  }

  if (sel && target && sel.side === 'player' && target.side === 'enemy') {
    const f = forecast(b, sel, target);
    panel(ctx, x + 16, y, w - 32, 118, '#2a1420');
    text(ctx, `FORECAST — ${sel.name.split(' ')[0]} → ${target.name}`, x + 30, y + 26, 16, '#ff8fa3', 'left', true);
    text(ctx, `${f.hit}% to hit · ${f.dmg} damage · ${f.crit}% crit${f.kills ? ' · LETHAL' : ''}`,
      x + 30, y + 52, 18, INK, 'left', true);
    text(ctx, f.reasons.length ? f.reasons.join(' · ') : 'Clear shot, no modifiers', x + 30, y + 76, 13.5, DIM);
    text(ctx, f.counter ? `Counter: ${target.name.split(' ')[0]} strikes back ${f.counter.dmg} (${f.counter.hit}%)`
      : 'No counter — out of their range', x + 30, y + 98, 14, f.counter ? '#ffb703' : '#7bf1a8', 'left', true);
    button(ctx, G, x + w - 176, y + 58, 146, 44, '⚔ FIRE', () => G.confirmAttack(), { primary: true, size: 18 });
    y += 132;
  }

  // Battle log
  text(ctx, 'BATTLE LOG', x + 16, y + 6, 13.5, GOLD, 'left', true);
  y += 24;
  for (const line of b.log.slice(0, 5)) {
    y = wrap(ctx, '· ' + line, x + 16, y, w - 32, 13.5, DIM, 17);
    if (y > 580) break;
  }
  button(ctx, G, x + 16, 592, 300, 48, 'END TURN  (E)', () => G.endPlayerTurn(),
    { primary: b.phase === 'player', disabled: b.phase !== 'player' || !!b.over, size: 18 });
  button(ctx, G, x + 328, 592, 168, 48, '⟲ RESTART', () => G.restartMission(), { size: 15 });
}

export function drawBottomBar(ctx, G) {
  panel(ctx, 10, 660, 1260, 52, '#0b2236');
  text(ctx, 'Click keeper → blue tile moves · click raider = forecast, FIRE commits · 1/2 abilities · Tab next keeper · Arrows+Enter keyboard · E end turn · M mute',
    24, 692, 15, DIM);
  text(ctx, 'seed ' + G.seed, 1256, 692, 13, DIM, 'right');
}

export function drawCampaign(ctx, G) {
  const c = G.campaign;
  ctx.fillStyle = '#0a2438'; ctx.fillRect(0, 0, 1280, 720);
  // sea + coast
  ctx.fillStyle = '#0e3a56'; ctx.fillRect(0, 0, 1280, 470);
  ctx.strokeStyle = 'rgba(140,210,240,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const wx = (i * 173) % 1240 + 20, wy = 90 + (i * 67) % 340;
    ctx.beginPath(); ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + 16, wy - 7, wx + 34, wy); ctx.stroke();
  }
  text(ctx, 'SALT & SIGNAL', 40, 58, 40, GOLD, 'left', true);
  text(ctx, 'Lighthouse Tactics — relight the coast, one beacon at a time', 42, 88, 17, DIM);
  text(ctx, `⚓ Salvage ${c.salvage}   Score ${c.score}   Lights lit ${c.done.length}/8`, 1240, 58, 19, GOLD, 'right', true);
  // islets, wreck markers and a compass rose fill the chart
  for (const [ix, iy, r, label] of [[250, 180, 46, 'Gull Rocks'], [560, 150, 58, 'The Marrows'],
      [880, 185, 44, 'Choir Shoals'], [1120, 300, 52, 'Widow\'s Reef'], [420, 420, 40, 'Salt Pans'],
      [760, 425, 48, 'Raider Anchorage']]) {
    ctx.fillStyle = '#15506e';
    ctx.beginPath(); ctx.ellipse(ix, iy, r, r * 0.42, 0.2, 0, 7); ctx.fill();
    ctx.fillStyle = '#c9b189';
    ctx.beginPath(); ctx.ellipse(ix, iy - 3, r * 0.72, r * 0.3, 0.2, 0, 7); ctx.fill();
    text(ctx, label, ix, iy + r * 0.42 + 16, 12.5, DIM, 'center', true);
  }
  ctx.strokeStyle = 'rgba(255,209,102,0.8)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(1185, 165, 34, 0, 7); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    ctx.beginPath(); ctx.moveTo(1185, 165);
    ctx.lineTo(1185 + Math.cos(a) * (i % 2 ? 20 : 32), 165 + Math.sin(a) * (i % 2 ? 20 : 32)); ctx.stroke();
  }
  text(ctx, 'N', 1185, 122, 15, GOLD, 'center', true);
  text(ctx, '☠ raiders hold the dark lights', 640, 140, 14, '#ff8fa3', 'center', true);
  // eight lighthouse nodes along the coast
  const nodes = MISSIONS.map((m, i) => ({ m, x: 110 + i * 152, y: 300 + Math.sin(i * 1.15) * 95 }));
  ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 3; ctx.setLineDash([8, 7]);
  ctx.beginPath();
  nodes.forEach((n, i) => i ? ctx.lineTo(n.x, n.y) : ctx.moveTo(n.x, n.y));
  ctx.stroke(); ctx.setLineDash([]);
  for (const [i, n] of nodes.entries()) {
    const done = c.done.includes(i), current = i === c.missionIdx && !done;
    const locked = i > c.missionIdx && !done;
    const glow = ctx.createRadialGradient(n.x, n.y - 34, 4, n.x, n.y - 34, done || current ? 58 : 26);
    glow.addColorStop(0, done || current ? 'rgba(255,220,120,0.8)' : 'rgba(160,180,200,0.25)');
    glow.addColorStop(1, 'rgba(255,220,120,0)');
    ctx.fillStyle = glow; ctx.fillRect(n.x - 60, n.y - 94, 120, 120);
    ctx.fillStyle = locked ? '#54626e' : '#e8e0cc';
    ctx.beginPath();
    ctx.moveTo(n.x - 13, n.y + 26); ctx.lineTo(n.x - 8, n.y - 26); ctx.lineTo(n.x + 8, n.y - 26);
    ctx.lineTo(n.x + 13, n.y + 26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = locked ? '#3d4a55' : '#c94f4f';
    ctx.fillRect(n.x - 10.5, n.y - 8, 21, 9); ctx.fillRect(n.x - 12, n.y + 12, 24, 9);
    ctx.fillStyle = done ? '#ffd166' : current ? '#ffe9b0' : '#8fa5b5';
    ctx.beginPath(); ctx.arc(n.x, n.y - 34, 9, 0, 7); ctx.fill();
    text(ctx, done ? '✓ LIT' : current ? '▶ NEXT' : 'Mission ' + n.m.id, n.x, n.y + 48, 13.5,
      done ? '#7bf1a8' : current ? GOLD : DIM, 'center', true);
    text(ctx, n.m.place, n.x, n.y + 68, 13, INK, 'center', true);
    if (!locked) G.buttons.push({ x: n.x - 62, y: n.y - 60, w: 124, h: 140, action: () => G.startMission(i) });
  }
  const m = MISSIONS[c.missionIdx];
  panel(ctx, 40, 478, 1200, 96);
  text(ctx, `Mission ${m.id}/8 — ${m.name}`, 64, 512, 22, INK, 'left', true);
  text(ctx, m.objText + `  ·  reward ${m.salvage} salvage`, 64, 538, 15.5, '#7bf1a8', 'left', true);
  wrap(ctx, m.story, 64, 562, 760, 14.5, DIM, 18);
  button(ctx, G, 940, 498, 276, 58, '⚔ SAIL TO MISSION ' + m.id, () => G.startMission(c.missionIdx), { primary: true, size: 18 });
  // roster strip
  c.roster.forEach((member, i) => {
    const x = 40 + i * 202, cls = CLASSES[member.cls];
    panel(ctx, x, 588, 190, 112, '#0d2a42');
    ctx.beginPath(); ctx.arc(x + 30, 622, 20, 0, 7);
    ctx.fillStyle = cls.color; ctx.fill(); drawIcon(ctx, cls.icon, x + 30, 622, 1);
    text(ctx, member.name, x + 58, 618, 15.5, INK, 'left', true);
    text(ctx, `${cls.label} · Lv ${member.level}`, x + 58, 638, 12.5, DIM);
    text(ctx, `XP ${member.xp}/100${member.feats.length ? ' · ' + member.feats.map((f) => FEATS.find((v) => v.id === f)?.name).join(', ') : ''}`,
      x + 14, 664, 12.5, GOLD);
    wrap(ctx, member.story, x + 14, 682, 164, 11, DIM, 13.5);
  });
}

export function drawRefit(ctx, G) {
  const c = G.campaign;
  ctx.fillStyle = '#0a2438'; ctx.fillRect(0, 0, 1280, 720);
  text(ctx, 'THE REFIT YARD', 40, 58, 36, GOLD, 'left', true);
  text(ctx, 'Spend salvage between missions — every refit helps the whole crew, all campaign long.', 42, 88, 16.5, DIM);
  text(ctx, `⚓ Salvage ${c.salvage}`, 1240, 58, 22, GOLD, 'right', true);
  text(ctx, `Lights lit ${c.done.length}/8 · Score ${c.score}`, 1240, 88, 15, DIM, 'right');
  REFITS.forEach((r, i) => {
    const x = 40 + (i % 3) * 408, y = 118 + Math.floor(i / 3) * 178;
    const owned = c.refits[r.id];
    panel(ctx, x, y, 392, 162);
    ctx.beginPath(); ctx.arc(x + 42, y + 44, 26, 0, 7);
    ctx.fillStyle = '#1d425f'; ctx.fill(); drawIcon(ctx, r.icon, x + 42, y + 44, 1.3);
    text(ctx, r.name, x + 82, y + 38, 20, INK, 'left', true);
    text(ctx, r.desc, x + 82, y + 62, 14.5, DIM);
    for (let p = 0; p < r.max; p++) {
      ctx.fillStyle = p < owned ? GOLD : '#33424f';
      ctx.fillRect(x + 82 + p * 30, y + 78, 24, 12);
    }
    text(ctx, owned >= r.max ? 'FULLY FITTED' : `⚓ ${r.cost} salvage`, x + 82, y + 116, 15, GOLD, 'left', true);
    button(ctx, G, x + 232, y + 92, 140, 48, owned >= r.max ? 'MAXED' : 'FIT IT',
      () => G.buyRefit(r.id), { disabled: owned >= r.max || c.salvage < r.cost, primary: owned < r.max && c.salvage >= r.cost });
  });
  // crew + feats
  text(ctx, 'THE KEEPERS', 40, 510, 17, GOLD, 'left', true);
  c.roster.forEach((member, i) => {
    const x = 40 + i * 202, cls = CLASSES[member.cls];
    panel(ctx, x, 526, 190, 96, '#0d2a42');
    ctx.beginPath(); ctx.arc(x + 28, 556, 18, 0, 7);
    ctx.fillStyle = cls.color; ctx.fill(); drawIcon(ctx, cls.icon, x + 28, 556, 0.9);
    text(ctx, member.name, x + 54, 552, 14.5, INK, 'left', true);
    text(ctx, `Lv ${member.level} · XP ${member.xp}`, x + 54, 572, 12.5, DIM);
    text(ctx, member.feats.length ? member.feats.map((f) => FEATS.find((v) => v.id === f)?.name).join(' · ') : 'No feat yet — reach Lv 3',
      x + 14, 602, 12, GOLD);
  });
  const m = MISSIONS[c.missionIdx];
  button(ctx, G, 880, 640, 360, 56, `⚔ SAIL TO MISSION ${m.id} — ${m.place.toUpperCase()}`,
    () => G.startMission(c.missionIdx), { primary: true, size: 16.5 });
  button(ctx, G, 40, 640, 300, 56, '← COAST MAP', () => { G.screen = 'campaign'; }, { size: 16 });
}

export function drawOver(ctx, G) {
  const b = G.battle, win = b.over === 'win';
  ctx.fillStyle = 'rgba(4,18,30,0.62)'; ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 340, 190, 600, 320, win ? '#123524' : '#38141c');
  text(ctx, win ? '🔆 THE LIGHT BURNS' : '🌫 THE FOG TAKES IT', 640, 262, 36, win ? GOLD : '#ff8fa3', 'center', true);
  text(ctx, win ? `${b.mission.place} is lit again — round ${b.round}, ${b.units.filter((u) => u.side === 'player' && u.hp > 0).length}/6 keepers standing.`
    : `${b.mission.place} goes dark. The keepers row home and try again.`, 640, 300, 16.5, INK, 'center');
  text(ctx, win ? `+${b.mission.salvage} salvage · Score ${G.campaign.score}` : 'No salvage lost. Levels and XP are kept.',
    640, 332, 16, DIM, 'center');
  if (win && G.campaign.done.length >= 8) {
    text(ctx, 'ALL EIGHT LIGHTS BURN — the coast is safe. 🏆', 640, 368, 19, GOLD, 'center', true);
    button(ctx, G, 490, 396, 300, 54, 'NEW CAMPAIGN', () => G.newGame(), { primary: true });
  } else if (win) {
    button(ctx, G, 390, 396, 240, 54, '⚓ REFIT YARD', () => { G.screen = 'refit'; }, { primary: true });
    button(ctx, G, 650, 396, 240, 54, 'COAST MAP', () => { G.screen = 'campaign'; });
  } else {
    button(ctx, G, 390, 396, 240, 54, '⟲ RETRY MISSION', () => G.restartMission(), { primary: true });
    button(ctx, G, 650, 396, 240, 54, 'COAST MAP', () => { G.screen = 'campaign'; });
  }
}
