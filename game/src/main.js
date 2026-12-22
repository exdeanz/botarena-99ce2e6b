// main.js — BotArena entry point. Wires the five screens, the tab nav, and
// deep links (?screen=arena&seed=42&botA=sprint&botB=marge&reveal=14,
// ?screen=replay&seed=42&replayOrder=17, ?screen=leaderboard&run=1,
// ?screen=compare&run=1) so a duel, a replay, a league or a comparison can
// be opened — and screenshotted — in exactly one state.

import { mountArena } from './arenaView.js';
import { mountReplay } from './replayView.js';
import { mountLeaderboard } from './leaderboardView.js';
import { mountCompare } from './compareView.js';
import { mountDeveloper } from './developerView.js';
import { playDuel } from './duelEngine.js';
import { findBuiltinBot } from './botStrategies.js';

const ctx = {
  state: {
    duel: null,
    reveal: 0,
    timer: null,
    replayLog: null,
    replayStep: 0,
    league: null,
    compare: null,
  },
  showScreen(name) {
    for (const button of document.querySelectorAll('nav.tabs button')) {
      button.setAttribute('aria-selected', button.dataset.screen === name ? 'true' : 'false');
    }
    for (const section of document.querySelectorAll('section.screen')) {
      section.classList.toggle('active', section.id === `screen-${name}`);
    }
  },
};

for (const button of document.querySelectorAll('nav.tabs button')) {
  button.addEventListener('click', () => ctx.showScreen(button.dataset.screen));
}

mountArena(ctx);
mountReplay(ctx);
mountLeaderboard(ctx);
mountCompare(ctx);
mountDeveloper(ctx);

// Deep links: open the app straight into a reproducible state.
const params = new URLSearchParams(window.location.search);
const screen = params.get('screen') || 'arena';
const seed = params.get('seed') || '42';
const botA = params.get('botA') || 'sprint';
const botB = params.get('botB') || 'marge';

if (screen === 'arena') {
  const reveal = Math.max(0, Math.min(60, Number.parseInt(params.get('reveal') || '0', 10) || 0));
  ctx.startArenaDuel(botA, botB, seed, reveal);
} else if (screen === 'replay') {
  const step = Math.max(1, Math.min(60, Number.parseInt(params.get('replayOrder') || '1', 10) || 1));
  ctx.openReplay(playDuel(findBuiltinBot(botA), findBuiltinBot(botB), seed), step);
} else if (screen === 'leaderboard' && params.get('run') === '1') {
  ctx.runLeague();
} else if (screen === 'compare' && params.get('run') === '1') {
  ctx.runComparison();
}
ctx.showScreen(screen);
