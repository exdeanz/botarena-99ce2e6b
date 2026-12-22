// leaderboardView.js — the Leaderboard screen: runs the round-robin league
// over all built-in bots and renders the table (wins, draws, losses, league
// points, average score). The league itself lives in leaderboard.js.

import { BUILTIN_BOTS } from './botStrategies.js';
import { runRoundRobinLeague } from './leaderboard.js';

export function mountLeaderboard(ctx) {
  const $ = (id) => document.getElementById(id);
  const tbody = $('league-rows');
  const status = $('league-status');

  function render() {
    const league = ctx.state.league;
    if (!league) {
      status.textContent = 'Not run yet.';
      tbody.replaceChildren();
      return;
    }
    status.textContent = `${league.duels.length} duels played on seeds ${league.seeds.join(', ')} — 3 points per win, 1 per draw.`;
    tbody.replaceChildren();
    league.rows.forEach((row, i) => {
      const tr = document.createElement('tr');
      const cells = [
        String(i + 1), row.name, row.version,
        String(row.wins), String(row.draws), String(row.losses),
        String(row.points), row.avgScore.toFixed(2), String(row.played),
      ];
      for (const text of cells) {
        const td = document.createElement('td');
        td.textContent = text;
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    });
  }

  function runLeague() {
    ctx.state.league = runRoundRobinLeague(BUILTIN_BOTS);
    render();
  }

  ctx.runLeague = runLeague;
  ctx.renderLeaderboard = render;

  $('league-run').addEventListener('click', runLeague);
  render();
}
