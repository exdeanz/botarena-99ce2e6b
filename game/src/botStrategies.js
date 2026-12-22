// botStrategies.js — the built-in deterministic bots. A bot is a plain object:
// { id, name, version, tagline, decideBid(state) }. decideBid receives only
// what the rules allow a bot to see — order size, price ceiling, its own
// remaining capacity, orders left, the scores, and a seeded random() stream —
// and returns one whole-number bid, or null to pass. No bot ever sees the
// opponent's bid, so every duel is a genuine sealed bid.

function headroom(state) {
  return state.priceCeiling - state.orderSize * 3;
}

function canAfford(state, bid) {
  return bid !== null && bid > state.orderSize * 3 && bid <= state.priceCeiling
    && state.orderSize <= state.capacityLeft;
}

// Sprint v1 — bids low to win volume: the cheapest valid bid on every order
// it can afford. Wins many orders, earns thin margins.
function sprintDecideBid(state) {
  const bid = state.orderSize * 3 + 1;
  return canAfford(state, bid) ? bid : null;
}

// Sprint v2 — same hunger, one point dearer: cost + 2. The version-comparison
// screen measures exactly what that one point costs across identical duels.
function sprintV2DecideBid(state) {
  const bid = state.orderSize * 3 + 2;
  return canAfford(state, bid) ? bid : null;
}

// Marge v1 — bids for margin: takes 60% of the headroom between cost and
// ceiling, so it wins fewer orders but earns more on each one it takes.
function margeDecideBid(state) {
  const room = headroom(state);
  if (room < 1) return null;
  const bid = state.orderSize * 3 + Math.max(1, Math.floor(room * 0.6));
  return canAfford(state, bid) ? bid : null;
}

// Marge v2 — greedier: takes 75% of the headroom instead of 60%.
function margeV2DecideBid(state) {
  const room = headroom(state);
  if (room < 1) return null;
  const bid = state.orderSize * 3 + Math.max(1, Math.floor(room * 0.75));
  return canAfford(state, bid) ? bid : null;
}

// Taktik v1 — adapts to the duel's shape. While capacity is plentiful it
// bids for margin; once capacity left drops near the orders left it switches
// to the cheapest valid bid so no capacity strands unused at the end.
function taktikDecideBid(state) {
  const room = headroom(state);
  if (room < 1) return null;
  const scarce = state.capacityLeft <= state.ordersLeft * 1.5;
  const bid = scarce
    ? state.orderSize * 3 + 1
    : state.orderSize * 3 + Math.max(1, Math.floor(room * 0.45));
  return canAfford(state, bid) ? bid : null;
}

// Taktik v2 — switches to burn mode earlier (capacity <= 2x orders left)
// and takes a smaller margin while it still can.
function taktikV2DecideBid(state) {
  const room = headroom(state);
  if (room < 1) return null;
  const scarce = state.capacityLeft <= state.ordersLeft * 2;
  const bid = scarce
    ? state.orderSize * 3 + 1
    : state.orderSize * 3 + Math.max(1, Math.floor(room * 0.35));
  return canAfford(state, bid) ? bid : null;
}

// Zufall-fix v1 — seeded pseudo-random: rolls a bid anywhere between the
// cheapest valid bid and the ceiling, and passes about one order in eight.
// The roll comes from state.random, a stream seeded by (seed, bot, playing),
// so the "random" bot is exactly reproducible from the duel seed.
function zufallFixDecideBid(state) {
  const room = headroom(state);
  if (room < 1) return null;
  if (state.random() < 0.12) return null;
  const bid = state.orderSize * 3 + 1 + Math.floor(state.random() * room);
  return canAfford(state, bid) ? bid : null;
}

export function makeSprintBot() {
  return {
    id: 'sprint', name: 'Sprint', version: 'v1',
    tagline: 'Bids low to win volume: cost + 1 on every order it can afford.',
    decideBid: sprintDecideBid,
  };
}

export function makeSprintBotV2() {
  return {
    id: 'sprint', name: 'Sprint', version: 'v2',
    tagline: 'Same hunger as v1, one point dearer: cost + 2.',
    decideBid: sprintV2DecideBid,
  };
}

export function makeMargeBot() {
  return {
    id: 'marge', name: 'Marge', version: 'v1',
    tagline: 'Bids for margin: takes 60% of the headroom over cost.',
    decideBid: margeDecideBid,
  };
}

export function makeMargeBotV2() {
  return {
    id: 'marge', name: 'Marge', version: 'v2',
    tagline: 'Greedier than v1: takes 75% of the headroom over cost.',
    decideBid: margeV2DecideBid,
  };
}

export function makeTaktikBot() {
  return {
    id: 'taktik', name: 'Taktik', version: 'v1',
    tagline: 'Adapts: margin while capacity is plentiful, cheapest bid when it runs low.',
    decideBid: taktikDecideBid,
  };
}

export function makeTaktikBotV2() {
  return {
    id: 'taktik', name: 'Taktik', version: 'v2',
    tagline: 'Switches to burn mode earlier and takes a smaller margin.',
    decideBid: taktikV2DecideBid,
  };
}

export function makeZufallFixBot() {
  return {
    id: 'zufall-fix', name: 'Zufall-fix', version: 'v1',
    tagline: 'Seeded pseudo-random: rolls a bid in the valid range, passes ~1 in 8.',
    decideBid: zufallFixDecideBid,
  };
}

// The four built-in bots the Arena, Replay and Leaderboard ship with.
export const BUILTIN_BOTS = [
  makeSprintBot(),
  makeMargeBot(),
  makeTaktikBot(),
  makeZufallFixBot(),
];

// Every version of every bot, for the version-comparison screen.
export const BOT_VERSIONS = {
  sprint: [makeSprintBot(), makeSprintBotV2()],
  marge: [makeMargeBot(), makeMargeBotV2()],
  taktik: [makeTaktikBot(), makeTaktikBotV2()],
  'zufall-fix': [makeZufallFixBot()],
};

export function findBot(botId, version) {
  const versions = BOT_VERSIONS[botId] || [];
  return versions.find((b) => b.version === version) || versions[0] || null;
}

export function findBuiltinBot(botId) {
  return BUILTIN_BOTS.find((b) => b.id === botId) || BUILTIN_BOTS[0];
}
