// leaderboard.js — the round-robin league. Every built-in bot meets every
// other bot on the same seeds, in both seat orders (a duel already plays each
// order sequence twice with swapped seats, so one duel per seat order covers
// both). League points: 3 per win, 1 per draw. Ranked by points, then by
// average score per duel.

import { playDuel } from './duelEngine.js';

export const LEAGUE_SEEDS = ['7', '42', '99'];

export function runRoundRobinLeague(bots, seeds = LEAGUE_SEEDS) {
  const table = new Map();
  for (const bot of bots) {
    table.set(bot.id, {
      botId: bot.id, name: bot.name, version: bot.version,
      wins: 0, draws: 0, losses: 0, points: 0, scored: 0, played: 0,
    });
  }
  const duels = [];
  for (let i = 0; i < bots.length; i++) {
    for (let j = i + 1; j < bots.length; j++) {
      for (const seed of seeds) {
        for (const [home, away] of [[bots[i], bots[j]], [bots[j], bots[i]]]) {
          const log = playDuel(home, away, seed);
          duels.push(log);
          const homeRow = table.get(home.id);
          const awayRow = table.get(away.id);
          homeRow.played += 1;
          awayRow.played += 1;
          homeRow.scored += log.totalA;
          awayRow.scored += log.totalB;
          if (log.winner === 'A') {
            homeRow.wins += 1;
            awayRow.losses += 1;
            homeRow.points += 3;
          } else if (log.winner === 'B') {
            awayRow.wins += 1;
            homeRow.losses += 1;
            awayRow.points += 3;
          } else {
            homeRow.draws += 1;
            awayRow.draws += 1;
            homeRow.points += 1;
            awayRow.points += 1;
          }
        }
      }
    }
  }
  const rows = [...table.values()].map((row) => ({
    ...row,
    avgScore: row.played === 0 ? 0 : row.scored / row.played,
  }));
  rows.sort((a, b) => b.points - a.points || b.avgScore - a.avgScore || a.name.localeCompare(b.name));
  return { rows, duels, seeds: [...seeds] };
}
