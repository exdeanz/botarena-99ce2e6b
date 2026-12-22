// duelLogImport.js — reads a duel-log JSON back in (pasted text or a file)
// and validates it before the Replay screen trusts it. A log that fails any
// check is rejected with a plain reason, never half-loaded.

import { hashDuelLog, ORDERS_PER_DUEL } from './duelEngine.js';

function fail(message) {
  throw new Error(message);
}

export function parseImportedDuelLog(jsonText) {
  let log;
  try {
    log = JSON.parse(jsonText);
  } catch {
    fail('Not valid JSON — paste the JSON exported from a finished duel.');
  }
  if (!log || typeof log !== 'object') fail('The JSON is not a duel log object.');
  if (typeof log.seed !== 'string' || log.seed.length === 0) fail('Log has no seed.');
  if (typeof log.botA !== 'string' || typeof log.botB !== 'string') fail('Log names no bots.');
  if (!Array.isArray(log.playings) || log.playings.length !== 2) fail('Log must hold exactly two playings.');
  for (const playing of log.playings) {
    if (!Array.isArray(playing.orders) || playing.orders.length !== ORDERS_PER_DUEL) {
      fail(`Each playing must hold exactly ${ORDERS_PER_DUEL} orders.`);
    }
    for (const order of playing.orders) {
      if (typeof order.orderIndex !== 'number' || typeof order.size !== 'number'
        || typeof order.ceiling !== 'number' || typeof order.cost !== 'number') {
        fail('An order is missing size, ceiling or cost.');
      }
      if (order.winner !== 'A' && order.winner !== 'B' && order.winner !== null) {
        fail('An order names an impossible winner.');
      }
    }
  }
  if (typeof log.totalA !== 'number' || typeof log.totalB !== 'number') {
    fail('Log has no totals.');
  }
  const recomputed = hashDuelLog(log);
  if (log.hash && log.hash !== recomputed) {
    fail(`Log hash mismatch: file says #${log.hash}, recomputed #${recomputed}. The log was edited.`);
  }
  log.hash = recomputed;
  return log;
}
