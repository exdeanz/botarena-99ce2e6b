// replayView.js — the Replay screen: open any finished duel from its seed
// and step through all 60 orders. Every step shows WHY that order was won
// or lost, with both bids, the validity of each, and the fixed Seat A tie rule.

import { playDuel } from './duelEngine.js';
import { BUILTIN_BOTS, findBuiltinBot } from './botStrategies.js';
import { orderRowsForLog, renderOrderRows, botTotalsAtStep } from './orderTable.js';

const TOTAL_STEPS = 60;

function fillBotSelect(select, selectedId) {
  select.replaceChildren();
  for (const bot of BUILTIN_BOTS) {
    const option = document.createElement('option');
    option.value = bot.id;
    option.textContent = `${bot.name} ${bot.version}`;
    if (bot.id === selectedId) option.selected = true;
    select.appendChild(option);
  }
}

export function mountReplay(ctx) {
  const $ = (id) => document.getElementById(id);
  const botASelect = $('replay-bot-a');
  const botBSelect = $('replay-bot-b');
  const seedInput = $('replay-seed');
  fillBotSelect(botASelect, 'sprint');
  fillBotSelect(botBSelect, 'marge');

  const seedbar = $('replay-seedbar');
  const progress = $('replay-progress');
  const why = $('replay-why');
  const tbody = $('replay-orders');

  function render() {
    const log = ctx.state.replayLog;
    if (!log) {
      seedbar.innerHTML = '<small>SEED · DUEL-LOG HASH</small>—';
      progress.textContent = 'No replay open.';
      why.textContent = 'Open a replay to see why each order was won or lost.';
      tbody.replaceChildren();
      return;
    }
    const rows = orderRowsForLog(log);
    const step = ctx.state.replayStep;
    seedbar.innerHTML = `<small>SEED ${log.seed} · DUEL-LOG HASH</small>SEED ${log.seed} · LOG #${log.hash}`;
    renderOrderRows(tbody, rows, TOTAL_STEPS, step);
    const totals = botTotalsAtStep(rows, step);
    if (step <= 0) {
      progress.textContent = `${log.botAName} vs ${log.botBName}, seed ${log.seed} — 60 orders, two playings. Step forward to order 1.`;
      why.textContent = 'Use “Next order” to step into the duel. Every step explains itself.';
    } else {
      const row = rows[step - 1];
      progress.textContent = `Order ${step} / ${TOTAL_STEPS} — playing ${row.playing}, order ${row.orderIndex + 1} of 30 · ${log.botAName} ${totals.scoreA} – ${totals.scoreB} ${log.botBName}`;
      const seatNote = row.playing === 1
        ? 'Seat A is Bot A here.'
        : 'Seats swapped: Seat A is Bot B here.';
      why.innerHTML = `<strong>Order ${step} — playing ${row.playing}, order ${row.orderIndex + 1}:</strong> ${row.reason} ${seatNote}`;
    }
    $('replay-back').disabled = step <= 1;
    $('replay-fwd').disabled = step >= TOTAL_STEPS;
  }

  function openReplay(log, step = 1) {
    ctx.state.replayLog = log;
    ctx.state.replayStep = Math.max(1, Math.min(TOTAL_STEPS, step));
    render();
  }

  ctx.openReplay = openReplay;
  ctx.renderReplay = render;

  $('replay-open').addEventListener('click', () => {
    const log = playDuel(
      findBuiltinBot(botASelect.value),
      findBuiltinBot(botBSelect.value),
      seedInput.value.trim() || '42',
    );
    openReplay(log, 1);
  });
  $('replay-last').addEventListener('click', () => {
    if (!ctx.state.duel) {
      progress.textContent = 'No Arena duel yet — start one first.';
      return;
    }
    openReplay(ctx.state.duel, 1);
  });
  $('replay-back').addEventListener('click', () => {
    if (!ctx.state.replayLog) return;
    ctx.state.replayStep = Math.max(1, ctx.state.replayStep - 1);
    render();
  });
  $('replay-fwd').addEventListener('click', () => {
    if (!ctx.state.replayLog) return;
    ctx.state.replayStep = Math.min(TOTAL_STEPS, ctx.state.replayStep + 1);
    render();
  });
  render();
}
