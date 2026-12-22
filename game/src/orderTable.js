// orderTable.js — turns a duel log into bot-centric rows for the Arena and
// Replay tables. Seats swap in playing 2, so a row's "Bid A" is always Seat
// A's bid, but the winner is named by bot, and the running score and capacity
// always belong to Bot A and Bot B (capacity resets at the playing boundary).

import { flattenDuelLog } from './duelEngine.js';

// One row per order, in play order, with running bot totals after that order.
export function orderRowsForLog(log) {
  const flat = flattenDuelLog(log);
  let scoreA = 0;
  let scoreB = 0;
  let capA = 24;
  let capB = 24;
  return flat.map((order, n) => {
    if (order.playing === 2 && n > 0 && flat[n - 1].playing === 1) {
      capA = 24;
      capB = 24;
    }
    let winnerBot = null;
    let earned = 0;
    if (order.winner === 'A') {
      earned = order.bidA - order.cost;
      if (order.playing === 1) { scoreA += earned; winnerBot = log.botAName; }
      else { scoreB += earned; winnerBot = log.botBName; }
    } else if (order.winner === 'B') {
      earned = order.bidB - order.cost;
      if (order.playing === 1) { scoreB += earned; winnerBot = log.botBName; }
      else { scoreA += earned; winnerBot = log.botAName; }
    }
    // Capacities after this order, per bot (seat A is Bot A in playing 1,
    // Bot B in playing 2).
    if (order.playing === 1) { capA = order.capacityA; capB = order.capacityB; }
    else { capB = order.capacityA; capA = order.capacityB; }
    return {
      n: n + 1, playing: order.playing, orderIndex: order.orderIndex,
      size: order.size, ceiling: order.ceiling, cost: order.cost,
      bidA: order.bidA, bidB: order.bidB, validA: order.validA, validB: order.validB,
      winnerSeat: order.winner, winnerBot, earned,
      capA, capB, scoreA, scoreB, reason: order.reason,
    };
  });
}

// Bot totals after the first `count` rows (0 rows = fresh 24/24, 0-0).
export function botTotalsAtStep(rows, count) {
  if (count <= 0) return { scoreA: 0, scoreB: 0, capA: 24, capB: 24 };
  const row = rows[Math.min(count, rows.length) - 1];
  return { scoreA: row.scoreA, scoreB: row.scoreB, capA: row.capA, capB: row.capB };
}

function bidCell(bid, valid) {
  if (bid === null || bid === undefined) return 'pass';
  return valid ? String(bid) : `${bid} ✗`;
}

// Render the first `revealed` rows into tbody; highlight row `current` (1-based).
export function renderOrderRows(tbody, rows, revealed, current) {
  tbody.replaceChildren();
  const shown = rows.slice(0, revealed);
  for (const row of shown) {
    const tr = document.createElement('tr');
    if (row.n === current) tr.classList.add('current');
    if (row.playing === 2) tr.classList.add('playing2');
    const winnerText = row.winnerBot === null ? '—' : row.winnerBot;
    const winnerClass = row.winnerBot === null
      ? 'nobody'
      : (row.winnerSeat === 'A' ? 'win-a' : 'win-b');
    const cells = [
      String(row.n), String(row.playing), String(row.size), String(row.ceiling),
      String(row.cost), bidCell(row.bidA, row.validA), bidCell(row.bidB, row.validB),
      winnerText, row.earned === 0 ? '—' : `+${row.earned}`,
      String(row.capA), String(row.capB), `${row.scoreA} – ${row.scoreB}`,
    ];
    for (let i = 0; i < cells.length; i++) {
      const td = document.createElement('td');
      td.textContent = cells[i];
      if (i === 7) td.className = winnerClass;
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
}
