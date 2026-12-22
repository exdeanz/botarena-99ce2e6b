// arenaView.js — the Arena screen: pick two bots and a seed, start the duel,
// then play, pause, and step it order by order. The duel log is computed in
// full the moment it starts (the engine is deterministic and instant);
// playback only reveals it, so stepping back is exact.

import { playDuel } from './duelEngine.js';
import { BUILTIN_BOTS, findBuiltinBot } from './botStrategies.js';
import { orderRowsForLog, renderOrderRows, botTotalsAtStep } from './orderTable.js';

const TOTAL_STEPS = 60;
const STEP_MS = 450;

function fillBotSelect(select, selectedId) {
  select.replaceChildren();
  for (const bot of BUILTIN_BOTS) {
    const option = document.createElement('option');
    option.value = bot.id;
    option.textContent = `${bot.name} ${bot.version} — ${bot.tagline}`;
    if (bot.id === selectedId) option.selected = true;
    select.appendChild(option);
  }
}

export function mountArena(ctx) {
  const $ = (id) => document.getElementById(id);
  const botASelect = $('arena-bot-a');
  const botBSelect = $('arena-bot-b');
  const seedInput = $('arena-seed');
  fillBotSelect(botASelect, 'sprint');
  fillBotSelect(botBSelect, 'marge');

  const seedbar = $('arena-seedbar');
  const progress = $('arena-progress');
  const bar = $('arena-bar');
  const tbody = $('arena-orders');

  function render() {
    const duel = ctx.state.duel;
    if (!duel) {
      seedbar.innerHTML = '<small>SEED · DUEL-LOG HASH</small>—';
      progress.textContent = 'No duel yet — press Start duel.';
      bar.style.width = '0%';
      tbody.replaceChildren();
      $('arena-score-a').textContent = '0';
      $('arena-score-b').textContent = '0';
      $('arena-cap-a').textContent = '24';
      $('arena-cap-b').textContent = '24';
      return;
    }
    const rows = orderRowsForLog(duel);
    const reveal = ctx.state.reveal;
    seedbar.innerHTML = `<small>SEED ${duel.seed} · DUEL-LOG HASH</small>SEED ${duel.seed} · LOG #${duel.hash}`;
    const totals = botTotalsAtStep(rows, reveal);
    $('arena-name-a').textContent = `${duel.botAName} — Bot A`;
    $('arena-name-b').textContent = `${duel.botBName} — Bot B`;
    $('arena-tag-a').textContent = findBuiltinBot(duel.botA).tagline;
    $('arena-tag-b').textContent = findBuiltinBot(duel.botB).tagline;
    $('arena-score-a').textContent = String(totals.scoreA);
    $('arena-score-b').textContent = String(totals.scoreB);
    $('arena-cap-a').textContent = String(totals.capA);
    $('arena-cap-b').textContent = String(totals.capB);
    renderOrderRows(tbody, rows, reveal, reveal);
    bar.style.width = `${(reveal / TOTAL_STEPS) * 100}%`;
    if (reveal === 0) {
      progress.textContent = `Duel ready: ${duel.botAName} vs ${duel.botBName}, seed ${duel.seed}. Press Play or step forward.`;
    } else if (reveal < TOTAL_STEPS) {
      const row = rows[reveal - 1];
      progress.textContent = `Order ${reveal} / ${TOTAL_STEPS} — playing ${row.playing}, order ${row.orderIndex + 1} of 30. ${duel.botAName} ${totals.scoreA} – ${totals.scoreB} ${duel.botBName}.`;
    } else {
      const result = duel.winner === 'draw'
        ? `Draw, ${duel.totalA} – ${duel.totalB}.`
        : `${duel.winner === 'A' ? duel.botAName : duel.botBName} wins the duel, ${duel.totalA} – ${duel.totalB}.`;
      progress.textContent = `Duel complete — ${result} Open it in Replay to step through every order.`;
    }
    $('arena-play').disabled = reveal >= TOTAL_STEPS;
    $('arena-fwd').disabled = reveal >= TOTAL_STEPS;
    $('arena-back').disabled = reveal <= 0;
    $('arena-pause').disabled = !ctx.state.timer;
  }

  function stopTimer() {
    if (ctx.state.timer) {
      clearInterval(ctx.state.timer);
      ctx.state.timer = null;
    }
  }

  function startDuel(botAId, botBId, seed, reveal = 0) {
    stopTimer();
    const botA = findBuiltinBot(botAId);
    const botB = findBuiltinBot(botBId);
    ctx.state.duel = playDuel(botA, botB, seed);
    ctx.state.reveal = Math.max(0, Math.min(TOTAL_STEPS, reveal));
    render();
  }

  ctx.startArenaDuel = startDuel;
  ctx.renderArena = render;

  $('arena-start').addEventListener('click', () => {
    startDuel(botASelect.value, botBSelect.value, seedInput.value.trim() || '42', 0);
  });
  $('arena-play').addEventListener('click', () => {
    if (!ctx.state.duel || ctx.state.timer) return;
    ctx.state.timer = setInterval(() => {
      if (ctx.state.reveal >= TOTAL_STEPS) { stopTimer(); render(); return; }
      ctx.state.reveal += 1;
      render();
    }, STEP_MS);
    render();
  });
  $('arena-pause').addEventListener('click', () => { stopTimer(); render(); });
  $('arena-fwd').addEventListener('click', () => {
    if (!ctx.state.duel) return;
    stopTimer();
    ctx.state.reveal = Math.min(TOTAL_STEPS, ctx.state.reveal + 1);
    render();
  });
  $('arena-back').addEventListener('click', () => {
    if (!ctx.state.duel) return;
    stopTimer();
    ctx.state.reveal = Math.max(0, ctx.state.reveal - 1);
    render();
  });
  $('arena-restart').addEventListener('click', () => {
    if (!ctx.state.duel) return;
    stopTimer();
    ctx.state.reveal = 0;
    render();
  });
  render();
}
