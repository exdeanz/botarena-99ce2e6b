// duelLogExport.js — turns a finished duel log into the JSON a developer
// can save, share, or hand to the Replay screen. The export is the whole log:
// seed, both bots, both playings with every bid and reason, totals and hash.

export function exportDuelLogToJson(log) {
  return JSON.stringify(log, null, 2);
}

// A short, human-readable one-line summary of a duel log, for lists and titles.
export function summarizeDuelLog(log) {
  const winnerName = log.winner === 'draw'
    ? 'Draw'
    : log.winner === 'A' ? log.botAName : log.botBName;
  return `${log.botAName} ${log.totalA} – ${log.totalB} ${log.botBName} · ${winnerName} · seed ${log.seed} · log #${log.hash}`;
}
