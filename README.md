# BotArena — a replayable duel arena for autonomous bots

Two autonomous bot strategies duel over sealed-bid delivery orders. A duel is
exactly 30 orders, played twice with the seats swapped. Each order needs 1–5
capacity units and pays at most 8–28 points. Each bot starts with 24 capacity
units (fresh 24 at the start of each playing). On every order both bots see the
order size, the price ceiling and their own remaining capacity, then each
submits one hidden integer bid — or passes. A bid is valid only above the
bot's cost (3 points per capacity unit), not above the ceiling, and with
enough capacity left. The **lowest valid bid wins**; tied bids go to **Seat
A** (fixed priority, shown on every tied order). The winner spends the
capacity and earns its bid minus its cost. An order with no valid bid goes to
nobody. Higher total score wins the duel; equal totals are a draw.

## Open it

No build step, no network requests. Serve `game/` with any static server and
open it in desktop Chrome:

```
node serve.ts
# open http://localhost:8080
```

## Screens

1. **Arena — live duel.** Pick Bot A, Bot B and a seed. Play, pause, step
   forward and back through all 60 orders (30 orders × 2 playings), with both
   bids, the winner, capacity left and running score visible. The seed and the
   duel-log hash sit at the top in large type.
2. **Replay.** Open any finished duel from its seed and step through every
   order — each step explains **why** the order was won or lost.
3. **Leaderboard.** Round-robin of all built-in bots (each pair, both seat
   orders, seeds 7 / 42 / 99): wins, draws, losses, league points (3/win,
   1/draw), average score.
4. **Version comparison.** Bot version X vs version Y against the same three
   opponents on the same seeds; shows the score difference and lists the
   orders where the result changed.
5. **Developer.** The bot interface, how to add a bot, and JSON export/import
   of a full duel log (the import recomputes the log hash and refuses a
   tampered log).

Deep links open the app in a reproducible state, e.g.
`?screen=arena&seed=42&botA=sprint&botB=marge&reveal=14`,
`?screen=replay&seed=42&replayOrder=17`, `?screen=leaderboard&run=1`,
`?screen=compare&run=1`.

## Determinism

Same seed + same two bots = exactly the same duel log, byte for byte. The
order sequence comes from a seeded PRNG (Mulberry32 over an FNV-1a hash of
the seed); every bot is deterministic, including Zufall-fix, whose "random"
rolls come from a stream seeded by (seed, bot, playing). The replay screen
shows the seed and a short hash of the duel log.

## The bot interface

A bot is a JavaScript function that receives the visible state and returns one
whole-number bid, or null to pass:

```js
function decideBid(state) {
  // state: orderIndex, playing, orderSize, priceCeiling, capacityLeft,
  //   ordersLeft, myScore, opponentScore, random (seeded () => [0,1))
  const cost = state.orderSize * 3;
  const bid = cost + 1;                 // cheapest valid bid
  if (bid > state.priceCeiling) return null;
  if (state.orderSize > state.capacityLeft) return null;
  return bid;
}
```

A bot never sees the opponent's bid. An invalid bid counts as a pass, and so
does throwing. To add your own bot, write a `decideBid` function, register it
in `game/src/botStrategies.js` (add a `makeMyBot()` factory to `BUILTIN_BOTS`
and `BOT_VERSIONS`), and reload — the Arena, Replay, Leaderboard and
comparison screens pick it up automatically.

## Built-in bots

| Bot | Behaviour |
| --- | --- |
| **Sprint** v1 / v2 | Bids low to win volume: cost + 1 (v2: cost + 2). |
| **Marge** v1 / v2 | Bids for margin: 60% (v2: 75%) of the headroom over cost. |
| **Taktik** v1 / v2 | Adapts: margin while capacity is plentiful, cheapest bid when it runs low. |
| **Zufall-fix** v1 | Seeded pseudo-random bid in the valid range, passes ~1 order in 8. |

## Source layout (under `game/`)

| File | What it does |
| --- | --- |
| `src/duelEngine.js` | `playDuel(botA, botB, seed)` — the sealed-bid engine, order sequence, validity, tie rule, `hashDuelLog`. |
| `src/botStrategies.js` | The built-in bots: `makeSprintBot`, `makeMargeBot`, `makeTaktikBot`, `makeZufallFixBot` (+ v2 factories) and `findBot`. |
| `src/duelLogExport.js` | `exportDuelLogToJson(log)` — a duel log as JSON. |
| `src/duelLogImport.js` | `parseImportedDuelLog(json)` — validates and re-hashes an imported log. |
| `src/leaderboard.js` | `runRoundRobinLeague(bots, seeds)` — the league table. |
| `src/versionCompare.js` | `compareBotVersions(...)` — X vs Y on identical opponents and seeds. |
| `src/orderTable.js` | `orderRowsForLog` / `renderOrderRows` — bot-centric order rows (seats swap in playing 2). |
| `src/arenaView.js`, `src/replayView.js`, `src/leaderboardView.js`, `src/compareView.js`, `src/developerView.js` | The five screens. |
| `src/main.js` | Entry point: tab nav, screen wiring, deep links. |

`main.ts` (repo root, Node 22, standard library only) copies `game/` +
`screenshots/` to `MAKEFUN_OUTPUT_DIR` and writes `dossier.json` with
`buildDossier` from `vendor/makefun-game.ts` (the kit's library, unchanged).

## Credits

Original work, written for the make.fun BotArena bounty. No third-party
libraries; the only vendored file is the kit's own `vendor/makefun-game.ts`.
No money, tokens, wallets, payments, sign-in, tracking or network requests
anywhere in the app.
