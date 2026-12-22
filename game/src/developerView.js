// developerView.js — the Developer screen: export the current duel log as
// JSON (text + download), and import a duel-log JSON back in — pasted or from
// a file — validated by duelLogImport, then opened in the Replay screen.

import { exportDuelLogToJson, summarizeDuelLog } from './duelLogExport.js';
import { parseImportedDuelLog } from './duelLogImport.js';
import { playDuel } from './duelEngine.js';
import { findBuiltinBot } from './botStrategies.js';

export function mountDeveloper(ctx) {
  const $ = (id) => document.getElementById(id);
  const exportText = $('dev-export-text');
  const importText = $('dev-import-text');
  const importResult = $('dev-import-result');

  function currentLog() {
    return ctx.state.replayLog || ctx.state.duel || null;
  }

  $('dev-export').addEventListener('click', () => {
    const log = currentLog();
    if (!log) {
      exportText.value = '';
      exportText.placeholder = 'No duel yet — start one in the Arena, or open a replay, then export.';
      return;
    }
    exportText.value = exportDuelLogToJson(log);
    importResult.textContent = `Exported: ${summarizeDuelLog(log)}.`;
  });

  $('dev-download').addEventListener('click', () => {
    const log = currentLog();
    if (!log) {
      importResult.textContent = 'Nothing to download — start a duel first.';
      return;
    }
    const blob = new Blob([exportDuelLogToJson(log)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `botarena-duel-seed-${log.seed}-${log.botA}-vs-${log.botB}.json`;
    a.click();
    URL.revokeObjectURL(url);
    importResult.textContent = `Downloaded the duel log for seed ${log.seed}.`;
  });

  function importFromText(text) {
    try {
      const log = parseImportedDuelLog(text);
      const botA = findBuiltinBot(log.botA);
      const botB = findBuiltinBot(log.botB);
      // Rebuild the duel from its seed when both bots are built-ins, so the
      // Replay screen gets the engine's own log; otherwise open the log as-is.
      const rebuilt = botA && botB ? playDuel(botA, botB, log.seed) : null;
      const useLog = rebuilt && rebuilt.hash === log.hash ? rebuilt : log;
      importResult.textContent = `Imported: ${summarizeDuelLog(log)}. Opened in Replay.`;
      ctx.showScreen('replay');
      ctx.openReplay(useLog, 1);
    } catch (err) {
      importResult.textContent = `Import refused: ${err.message}`;
    }
  }

  $('dev-import').addEventListener('click', () => {
    const text = importText.value.trim();
    if (!text) {
      importResult.textContent = 'Paste a duel-log JSON first, or choose a file.';
      return;
    }
    importFromText(text);
  });

  $('dev-import-pick').addEventListener('click', () => $('dev-import-file').click());
  $('dev-import-file').addEventListener('change', (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      importText.value = String(reader.result || '');
      importFromText(importText.value);
    };
    reader.onerror = () => { importResult.textContent = 'Could not read that file.'; };
    reader.readAsText(file);
  });
}
