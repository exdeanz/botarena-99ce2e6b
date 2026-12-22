// duelEngine.js — the sealed-bid duel engine. Pure logic, no DOM: given two bots
// and a seed it plays the whole duel and returns the full log. Same seed + same
// two bots always produce the byte-identical log (see hashDuelLog).

export const ORDERS_PER_DUEL = 30;
export const START_CAPACITY = 24;
export const COST_PER_UNIT = 3;
export const SEAT_PRIORITY = 'A'; // FIXED tie rule: on equal bids, Seat A wins.

// FNV-1a 32-bit hash of a string, returned as an unsigned integer.
export function hashSeedString(text) {
  let h = 0x811c9dc5;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

// Mulberry32: small deterministic PRNG. One stream per (seed, bot, playing).
export function mulberry32(seedInt) {
  let a = seedInt >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The 30-order sequence for a seed: size 1-5 units, ceiling 8-28 points.
// Cost is 3 points per unit, so a size-5 order costs 15 and a low ceiling can
// leave no valid bid at all — that order goes to nobody, by design.
export function buildOrderSequence(seed) {
  const rng = mulberry32(hashSeedString(seed));
  const orders = [];
  for (let i = 0; i < ORDERS_PER_DUEL; i++) {
    const size = 1 + Math.floor(rng() * 5);
    const ceiling = 8 + Math.floor(rng() * 21);
    orders.push({ index: i, size, ceiling, cost: COST_PER_UNIT * size });
  }
  return orders;
}

// A bid is valid only when it is above the bot's cost, not above the ceiling,
// and the bot still has enough capacity for the order. Anything else is a pass.
export function isValidBid(bid, order, capacityLeft) {
  if (bid === null || bid === undefined) return false;
  if (!Number.isInteger(bid)) return false;
  if (bid <= order.cost) return false;
  if (bid > order.ceiling) return false;
  if (order.size > capacityLeft) return false;
  return true;
}

function bidProblem(bid, order, capacityLeft) {
  if (bid === null || bid === undefined) return 'passed';
  if (!Number.isInteger(bid)) return `bid ${bid} is not a whole number`;
  if (bid <= order.cost) return `bid ${bid} is not above cost ${order.cost}`;
  if (bid > order.ceiling) return `bid ${bid} is above ceiling ${order.ceiling}`;
  if (order.size > capacityLeft) return `needs ${order.size} capacity, has ${capacityLeft}`;
  return 'valid';
}

// Why a bot passed (returned null) instead of bidding at all.
function passReason(order, capacityLeft) {
  if (order.ceiling <= order.cost) return `passed: ceiling ${order.ceiling} leaves no bid above cost ${order.cost}`;
  if (order.size > capacityLeft) return `passed: needs ${order.size} capacity, has ${capacityLeft}`;
  return 'passed';
}

// The reason a bid (or a pass) was not valid, for the WHY panel.
function invalidReason(bid, order, capacityLeft) {
  if (bid === null || bid === undefined) return passReason(order, capacityLeft);
  return bidProblem(bid, order, capacityLeft);
}

// Plain-language reason why an order was won, lost, or went to nobody.
// capA/capB are the capacities BEFORE this order was played.
export function explainOrder(order, bidA, bidB, validA, validB, winner, capA, capB) {
  const a = bidA === null || bidA === undefined ? 'pass' : String(bidA);
  const b = bidB === null || bidB === undefined ? 'pass' : String(bidB);
  if (!validA && !validB) {
    const pa = bidA === null || bidA === undefined ? passReason(order, capA) : `bid ${bidA} — ${bidProblem(bidA, order, capA)}`;
    const pb = bidB === null || bidB === undefined ? passReason(order, capB) : `bid ${bidB} — ${bidProblem(bidB, order, capB)}`;
    return `Nobody: A ${pa}; B ${pb}.`;
  }
  if (winner === 'A' && validA && validB) {
    if (bidA === bidB) return `Tie at ${bidA} — Seat A priority gives it to A (B also bid ${bidB}).`;
    return `A wins: lowest valid bid ${bidA} beats B's ${bidB}.`;
  }
  if (winner === 'B' && validA && validB) {
    if (bidA === bidB) return `Tie at ${bidA} — but Seat A priority belongs to B this playing, so B takes it.`;
    return `B wins: lowest valid bid ${bidB} beats A's ${bidA}.`;
  }
  if (winner === 'A') return `A wins unopposed with ${bidA} (B ${invalidReason(bidB, order, capB)}).`;
  if (winner === 'B') return `B wins unopposed with ${bidB} (A ${invalidReason(bidA, order, capA)}).`;
  return `Nobody: A bid ${a}, B bid ${b}, neither valid.`;
}

// Play one 30-order playing. seatA/seatB are bot objects with decideBid(state).
// Returns every order with both (hidden, then revealed) bids, the winner, the
// capacity left and the running score after each order.
export function playOnePlaying(seatA, seatB, orders, seed, playingNumber) {
  const cap = { A: START_CAPACITY, B: START_CAPACITY };
  const score = { A: 0, B: 0 };
  const rngA = mulberry32(hashSeedString(`${seed}:${seatA.id}:${playingNumber}`));
  const rngB = mulberry32(hashSeedString(`${seed}:${seatB.id}:${playingNumber}`));
  const played = [];

  for (const order of orders) {
    const stateA = {
      orderIndex: order.index, playing: playingNumber,
      orderSize: order.size, priceCeiling: order.ceiling,
      capacityLeft: cap.A, ordersLeft: ORDERS_PER_DUEL - order.index,
      myScore: score.A, opponentScore: score.B, random: rngA,
    };
    const stateB = {
      orderIndex: order.index, playing: playingNumber,
      orderSize: order.size, priceCeiling: order.ceiling,
      capacityLeft: cap.B, ordersLeft: ORDERS_PER_DUEL - order.index,
      myScore: score.B, opponentScore: score.A, random: rngB,
    };
    let bidA = null;
    let bidB = null;
    try { bidA = seatA.decideBid(stateA); } catch { bidA = null; }
    try { bidB = seatB.decideBid(stateB); } catch { bidB = null; }
    const validA = isValidBid(bidA, order, cap.A);
    const validB = isValidBid(bidB, order, cap.B);
    const capBeforeA = cap.A;
    const capBeforeB = cap.B;
    let winner = null;
    if (validA && validB) winner = bidA <= bidB ? 'A' : 'B'; // tie: Seat A
    else if (validA) winner = 'A';
    else if (validB) winner = 'B';
    if (winner === 'A') {
      cap.A -= order.size;
      score.A += bidA - order.cost;
    } else if (winner === 'B') {
      cap.B -= order.size;
      score.B += bidB - order.cost;
    }
    played.push({
      playing: playingNumber, orderIndex: order.index,
      size: order.size, ceiling: order.ceiling, cost: order.cost,
      bidA, bidB, validA, validB, winner,
      reason: explainOrder(order, bidA, bidB, validA, validB, winner, capBeforeA, capBeforeB),
      capacityA: cap.A, capacityB: cap.B,
      scoreA: score.A, scoreB: score.B,
    });
  }
  return { seatA: seatA.id, seatB: seatB.id, orders: played, totalA: score.A, totalB: score.B };
}

// Play the full duel: the same 30 orders twice, seats swapped, each bot
// starting again with a fresh 24 capacity. Higher total wins; equal is a draw.
export function playDuel(botA, botB, seed) {
  const orders = buildOrderSequence(seed);
  const first = playOnePlaying(botA, botB, orders, seed, 1);
  const second = playOnePlaying(botB, botA, orders, seed, 2);
  const totalA = first.totalA + second.totalB;
  const totalB = first.totalB + second.totalA;
  const winner = totalA > totalB ? 'A' : totalB > totalA ? 'B' : 'draw';
  const log = {
    seed: String(seed), botA: botA.id, botB: botB.id,
    botAName: botA.name, botBName: botB.name,
    seatPriority: 'A (Seat A wins tied bids)',
    orders,
    playings: [first, second],
    totalA, totalB, winner,
  };
  log.hash = hashDuelLog(log);
  return log;
}

// Short hash of a duel log: FNV-1a over its JSON, 8 hex chars. Identical logs
// (same seed + same bots) always hash the same; any changed bid changes it.
export function hashDuelLog(log) {
  const { hash, ...rest } = log;
  const text = JSON.stringify(rest);
  return hashSeedString(text).toString(16).padStart(8, '0');
}

// All 60 order results of a duel in play order, for step-through playback.
export function flattenDuelLog(log) {
  return [...log.playings[0].orders, ...log.playings[1].orders];
}
