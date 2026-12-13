// Headless verification: the autopilot plays every mission on seeds 1..10
// through the real game logic (no DOM), plus determinism of a full run.
import { makeRng } from '../game/src/rng.js';
import { newCampaign, startMission, checkEnd, endRound, settleMission } from '../game/src/campaign.js';
import { takeSideTurn } from '../game/src/ai.js';

function playMission(campaign, idx, rng) {
  const battle = startMission(campaign, idx, rng);
  let guard = 0;
  while (!checkEnd(battle) && guard++ < 60) {
    takeSideTurn(battle, 'player', rng);
    if (checkEnd(battle)) break;
    takeSideTurn(battle, 'enemy', rng);
    if (checkEnd(battle)) break;
    endRound(battle, rng);
  }
  return { battle, result: checkEnd(battle) || 'timeout' };
}

let wins = 0, total = 0;
for (let seed = 1; seed <= 10; seed++) {
  const campaign = newCampaign();
  const rng = makeRng(seed);
  const line = [];
  for (let idx = 0; idx < 8; idx++) {
    // buy a sensible refit when affordable, like a player would
    for (const id of ['lenses', 'powder', 'plating', 'boots', 'charts', 'bells']) {
      const costs = { lenses: 60, powder: 70, plating: 65, boots: 55, charts: 50, bells: 80 };
      const max = { lenses: 3, powder: 3, plating: 3, boots: 2, charts: 2, bells: 2 };
      if (campaign.salvage >= costs[id] && campaign.refits[id] < max[id]) {
        campaign.salvage -= costs[id]; campaign.refits[id]++;
      }
    }
    const { battle, result } = playMission(campaign, idx, rng);
    settleMission(campaign, battle, result);
    total++; if (result === 'win') wins++;
    line.push(`M${idx + 1}:${result[0].toUpperCase()}r${battle.round}`);
  }
  console.log(`seed ${seed}: ${line.join(' ')} salvage=${campaign.salvage} score=${campaign.score}`);
}
console.log(`autopilot: ${wins}/${total} missions won`);

// determinism: same seed twice, identical trace
function trace(seed) {
  const campaign = newCampaign(); const rng = makeRng(seed); const out = [];
  for (let idx = 0; idx < 8; idx++) {
    const { battle, result } = playMission(campaign, idx, rng);
    settleMission(campaign, battle, result);
    out.push(`${result}:${battle.round}:${battle.units.map((u) => u.hp).join(',')}`);
  }
  return out.join('|');
}
console.log('determinism:', trace(7) === trace(7) ? 'identical' : 'DIFFERS');
