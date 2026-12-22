// versionCompare.js — bot version X vs version Y on identical ground: the
// same three opponents, the same seeds, the same order sequences. Because the
// orders are identical, any order whose result changed is the version's own
// doing, and the list names it.

import { playDuel, flattenDuelLog } from './duelEngine.js';

export const COMPARE_SEEDS = ['7', '42'];

// One order's outcome from the versioned bot's point of view: 'won', 'lost',
// or 'nobody' (nobody took the order).
function orderOutcomeForVersionedBot(order, versionedIsSeatA) {
  if (order.winner === null) return 'nobody';
  const versionedSeat = versionedIsSeatA ? 'A' : 'B';
  return order.winner === versionedSeat ? 'won' : 'lost';
}

export function compareBotVersions(botId, versionX, versionY, opponents, seeds = COMPARE_SEEDS) {
  const rows = [];
  let totalX = 0;
  let totalY = 0;
  let changedCount = 0;
  for (const opponent of opponents) {
    for (const seed of seeds) {
      // Both versions play as Seat A against the same opponent on the same
      // seed, so the order sequences — and the opponent's bids — are identical.
      const logX = playDuel(versionX, opponent, seed);
      const logY = playDuel(versionY, opponent, seed);
      const flatX = flattenDuelLog(logX);
      const flatY = flattenDuelLog(logY);
      const changedOrders = [];
      for (let k = 0; k < flatX.length; k++) {
        const ox = flatX[k];
        const oy = flatY[k];
        // In playing 1 the versioned bot is Seat A; in playing 2 it is Seat B.
        const versionedIsSeatA = ox.playing === 1;
        const outX = orderOutcomeForVersionedBot(ox, versionedIsSeatA);
        const outY = orderOutcomeForVersionedBot(oy, versionedIsSeatA);
        if (outX !== outY) {
          changedOrders.push({
            playing: ox.playing, orderIndex: ox.orderIndex,
            size: ox.size, ceiling: ox.ceiling, cost: ox.cost,
            outcomeX: outX, outcomeY: outY,
            bidX: versionedIsSeatA ? ox.bidA : ox.bidB,
            bidY: versionedIsSeatA ? oy.bidA : oy.bidB,
            opponentBid: versionedIsSeatA ? ox.bidB : ox.bidA,
          });
        }
      }
      changedCount += changedOrders.length;
      totalX += logX.totalA;
      totalY += logY.totalA;
      rows.push({
        opponent: opponent.name, opponentId: opponent.id, seed,
        scoreX: logX.totalA, scoreY: logY.totalA,
        winnerX: logX.winner === 'A' ? versionX.name : logX.winner === 'B' ? opponent.name : 'draw',
        winnerY: logY.winner === 'A' ? versionY.name : logY.winner === 'B' ? opponent.name : 'draw',
        changedOrders,
      });
    }
  }
  return {
    botId, versionX: versionX.version, versionY: versionY.version,
    botName: versionX.name, seeds: [...seeds],
    totalX, totalY, difference: totalY - totalX, changedCount, rows,
  };
}
