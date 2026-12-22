// compareView.js — the Version comparison screen: version X vs version Y of
// one bot against the same three opponents on the same seeds, with the total
// difference and the list of orders where the result changed.

import { BUILTIN_BOTS, BOT_VERSIONS, findBot } from './botStrategies.js';
import { compareBotVersions } from './versionCompare.js';

function fillSelect(select, options, selectedValue) {
  select.replaceChildren();
  for (const { value, label } of options) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    if (value === selectedValue) option.selected = true;
    select.appendChild(option);
  }
}

export function mountCompare(ctx) {
  const $ = (id) => document.getElementById(id);
  const botSelect = $('compare-bot');
  const xSelect = $('compare-x');
  const ySelect = $('compare-y');

  fillSelect(botSelect, BUILTIN_BOTS.filter((b) => BOT_VERSIONS[b.id].length > 1)
    .map((b) => ({ value: b.id, label: `${b.name} (${BOT_VERSIONS[b.id].map((v) => v.version).join(' vs ')})` })), 'sprint');

  function refillVersions() {
    const versions = BOT_VERSIONS[botSelect.value] || [];
    const options = versions.map((v) => ({ value: v.version, label: `${v.name} ${v.version} — ${v.tagline}` }));
    fillSelect(xSelect, options, versions[0] ? versions[0].version : '');
    fillSelect(ySelect, options, versions[1] ? versions[1].version : versions[0]?.version);
  }
  botSelect.addEventListener('change', refillVersions);
  refillVersions();

  function render() {
    const result = ctx.state.compare;
    const summary = $('compare-summary');
    const rowsBody = $('compare-rows');
    const changedBody = $('compare-changed');
    if (!result) {
      summary.textContent = 'Not run yet.';
      rowsBody.replaceChildren();
      changedBody.replaceChildren();
      return;
    }
    const verdict = result.difference > 0
      ? `${result.botName} ${result.versionY} beats ${result.versionX} by ${result.difference} points`
      : result.difference < 0
        ? `${result.botName} ${result.versionX} beats ${result.versionY} by ${-result.difference} points`
        : `${result.botName} ${result.versionX} and ${result.versionY} tie on total score`;
    summary.innerHTML = `${verdict} — ${result.totalX} vs ${result.totalY} across ${result.rows.length} duels, `
      + `<span class="changed">${result.changedCount} order${result.changedCount === 1 ? '' : 's'} changed result</span>.`;
    rowsBody.replaceChildren();
    for (const row of result.rows) {
      const tr = document.createElement('tr');
      for (const text of [row.opponent, row.seed, String(row.scoreX), String(row.scoreY), row.winnerX, row.winnerY, String(row.changedOrders.length)]) {
        const td = document.createElement('td');
        td.textContent = text;
        tr.appendChild(td);
      }
      rowsBody.appendChild(tr);
    }
    changedBody.replaceChildren();
    for (const row of result.rows) {
      for (const changed of row.changedOrders) {
        const tr = document.createElement('tr');
        const bidX = changed.bidX === null || changed.bidX === undefined ? 'pass' : String(changed.bidX);
        const bidY = changed.bidY === null || changed.bidY === undefined ? 'pass' : String(changed.bidY);
        for (const text of [
          row.opponent, row.seed, String(changed.playing), String(changed.orderIndex + 1),
          String(changed.size), String(changed.ceiling), bidX, bidY,
          changed.outcomeX, changed.outcomeY,
        ]) {
          const td = document.createElement('td');
          td.textContent = text;
          tr.appendChild(td);
        }
        changedBody.appendChild(tr);
      }
    }
    if (result.changedCount === 0) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 10;
      td.textContent = 'No order changed result — the two versions played identically on these seeds.';
      tr.appendChild(td);
      changedBody.appendChild(tr);
    }
  }

  function runComparison() {
    const botId = botSelect.value;
    const versionX = findBot(botId, xSelect.value);
    const versionY = findBot(botId, ySelect.value);
    const opponents = BUILTIN_BOTS.filter((b) => b.id !== botId);
    ctx.state.compare = compareBotVersions(botId, versionX, versionY, opponents);
    render();
  }

  ctx.runComparison = runComparison;
  ctx.renderCompare = render;

  $('compare-run').addEventListener('click', runComparison);
  render();
}
