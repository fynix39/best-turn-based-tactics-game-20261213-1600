// Mouse + keyboard: click tiles and buttons, or drive the cursor with
// arrows/WASD, Enter to select/confirm, Tab to cycle keepers, E to end turn.
import { LAYOUT } from './render.js';
import { COLS, ROWS } from './data.js';

export function attachInput(canvas, G) {
  const toGame = (ev) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - r.left) * (1280 / r.width),
      y: (ev.clientY - r.top) * (720 / r.height),
    };
  };
  canvas.addEventListener('mousemove', (ev) => { G.mouse = toGame(ev); });
  canvas.addEventListener('click', (ev) => {
    const p = toGame(ev); G.mouse = p;
    for (const b of [...G.buttons].reverse()) {
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.action(); return; }
    }
    if (G.screen !== 'battle' || !G.battle || G.battle.over) return;
    const tx = Math.floor((p.x - LAYOUT.boardX) / LAYOUT.cell);
    const ty = Math.floor((p.y - LAYOUT.boardY) / LAYOUT.cell);
    if (tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS) {
      G.cursor = { x: tx, y: ty };
      G.clickTile(tx, ty);
    }
  });
  window.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) ev.preventDefault();
    if (k === 'm') { G.toggleMute(); return; }
    if (G.screen !== 'battle' || !G.battle) {
      if (k === 'enter' && G.screen === 'campaign') G.startMission(G.campaign.missionIdx);
      return;
    }
    const cur = G.cursor || { x: 1, y: 4 };
    if (k === 'arrowleft' || k === 'a') cur.x = Math.max(0, cur.x - 1);
    else if (k === 'arrowright' || k === 'd') cur.x = Math.min(COLS - 1, cur.x + 1);
    else if (k === 'arrowup' || k === 'w') cur.y = Math.max(0, cur.y - 1);
    else if (k === 'arrowdown' || k === 's') cur.y = Math.min(ROWS - 1, cur.y + 1);
    else if (k === 'enter' || k === ' ') { G.clickTile(cur.x, cur.y); return; }
    else if (k === 'tab') { ev.preventDefault(); G.cycleKeeper(); return; }
    else if (k === 'e') { G.endPlayerTurn(); return; }
    else if (k === 'escape') { G.battle.abilityId = null; G.battle.forecastId = null; return; }
    else if (k === '1' || k === '2') { G.armAbilityByIndex(Number(k) - 1); return; }
    else if (k === 'r') { G.restartMission(); return; }
    else return;
    G.cursor = cur;
  });
}
