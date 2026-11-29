/*
 * This problem was asked by MIT.
 *
 * Blackjack is a two player card game whose rules are as follows:
 *
 * The player and then the dealer are each given two cards.
 * The player can then "hit", or ask for arbitrarily many additional cards,
 * so long as their total does not exceed 21.
 * The dealer must then hit if their total is 16 or lower, otherwise pass.
 * Finally, the two compare totals, and the one with the greatest sum not
 * exceeding 21 is the winner.
 * For this problem, cards values are counted as follows: each card between
 * 2 and 10 counts as their face value, face cards count as 10, and aces
 * count as 1.
 *
 * Given perfect knowledge of the sequence of cards in the deck, implement a
 * blackjack solver that maximizes the player's score (that is, wins minus
 * losses).
 *
 * Rules fixed by this implementation, where the prompt leaves room:
 *   - The deck is an array of card VALUES (1 for an ace, 10 for 10/J/Q/K),
 *     dealt from the front and played through round after round.
 *   - Deal order in a round: two cards to the player, two to the dealer;
 *     then the player's hits come off the top, then the dealer's.
 *   - The player may keep hitting while the total is 21 or less; going over
 *     21 is a bust, a loss that ends the round at once (the dealer draws no
 *     more cards).
 *   - The dealer hits on 16 or less and stands on 17 or more.
 *   - A round is won (+1) by a higher total not over 21, or when the dealer
 *     busts; equal totals are a push (0).
 *   - A round can only be played if the deck holds every card it needs. When
 *     no option for the next round can be completed, the game is over.
 */

export {};

/** Best total score and the number of hits to take in each successive round. */
interface Solution {
  score: number;
  plan: number[];
}

/**
 * Plays one round from `position` with the player taking exactly `hits` extra cards. Returns
 * [result, nextPosition] with result in {+1, 0, -1}, or null when the deck cannot supply the needed cards
 * (including an intermediate bust: the player cannot hit a hand that is already over 21).
 */
function playRound(deck: number[], position: number, hits: number): [number, number] | null {
  if (position + 4 > deck.length) {
    return null;
  }

  let player = deck[position] + deck[position + 1];
  let dealer = deck[position + 2] + deck[position + 3];
  let cursor = position + 4;

  for (let h = 0; h < hits; h++) {
    if (player > 21 || cursor >= deck.length) {
      return null;
    }
    player += deck[cursor];
    cursor++;
  }

  if (player > 21) {
    return [-1, cursor];
  }

  while (dealer <= 16) {
    if (cursor >= deck.length) {
      return null;
    }
    dealer += deck[cursor];
    cursor++;
  }

  if (dealer > 21 || player > dealer) {
    return [1, cursor];
  }
  if (player === dealer) {
    return [0, cursor];
  }
  return [-1, cursor];
}

/**
 * Dynamic programming over positions in the deck. best(pos) is the highest wins-minus-losses obtainable from
 * the cards at pos onward: try every number of hits for this round, add that round's result to the best of
 * what remains after it, and take the maximum (the smallest hit count wins ties). Positions repeat across
 * choices, so results are cached. Returns the score and the hits per round.
 *
 * Time Complexity: O(n^3) worst case (n positions, up to n hit counts each, and each option replays up
 * to n cards)
 * Space Complexity: O(n)
 */
function bestScore(deck: number[]): Solution {
  const cards = deck.slice();
  return solve(cards, 0, new Map<number, Solution>());
}

function solve(deck: number[], position: number, cache: Map<number, Solution>): Solution {
  const cached = cache.get(position);
  if (cached !== undefined) {
    return cached;
  }
  let best: Solution | null = null;
  for (let hits = 0; hits < deck.length; hits++) {
    const outcome = playRound(deck, position, hits);
    if (outcome === null) {
      if (hits > 0 && position + 4 + hits > deck.length) {
        break;
      }
      continue;
    }
    const later = solve(deck, outcome[1], cache);
    const total = outcome[0] + later.score;
    if (best === null || total > best.score) {
      best = { score: total, plan: [hits, ...later.plan] };
    }
  }
  if (best === null) {
    best = { score: 0, plan: [] };
  }
  cache.set(position, best);
  return best;
}

/**
 * Independent oracle: a card-by-card decision tree (hit or stand) with no caching, written without
 * `playRound`, scoring each finished round directly.
 */
function bestScoreBruteForce(deck: number[]): number {
  return go(deck, 0);
}

function go(deck: number[], pos: number): number {
  const n = deck.length;
  if (pos + 4 > n) {
    return 0;
  }
  const best: (number | null)[] = [null];
  playerTurn(deck, pos, pos + 4, deck[pos] + deck[pos + 1], best);
  return best[0] === null ? 0 : best[0];
}

function playerTurn(deck: number[], pos: number, cursor: number, player: number, best: (number | null)[]): void {
  // Option 1: stand (the player's total is final).
  const standValue = dealerTurn(deck, pos, cursor, player);
  if (standValue !== null) {
    consider(best, standValue);
  }
  // Option 2: hit, if allowed (total <= 21) and a card is left.
  if (player <= 21 && cursor < deck.length) {
    const newTotal = player + deck[cursor];
    if (newTotal > 21) {
      consider(best, -1 + go(deck, cursor + 1)); // bust: round over right away
    } else {
      playerTurn(deck, pos, cursor + 1, newTotal, best);
    }
  }
}

function dealerTurn(deck: number[], pos: number, cursorStart: number, player: number): number | null {
  if (player > 21) {
    return null;
  }
  let cursor = cursorStart;
  let dealer = deck[pos + 2] + deck[pos + 3];
  while (dealer <= 16) {
    if (cursor >= deck.length) {
      return null;
    }
    dealer += deck[cursor];
    cursor++;
  }
  let outcome: number;
  if (dealer > 21 || player > dealer) {
    outcome = 1;
  } else if (player === dealer) {
    outcome = 0;
  } else {
    outcome = -1;
  }
  return outcome + go(deck, cursor);
}

function consider(best: (number | null)[], value: number): void {
  const current = best[0];
  if (current === null || value > current) {
    best[0] = value;
  }
}

/** Seeded PRNG (stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, bound: number): number {
  return Math.floor(rng() * bound);
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function is(s: Solution, score: number, ...plan: number[]): boolean {
  return s.score === score && s.plan.length === plan.length && s.plan.every((v, i) => v === plan[i]);
}

function show(s: Solution): string {
  return `(${s.score}, [${s.plan.join(", ")}])`;
}

function repeat(cards: number[], times: number): number[] {
  const out: number[] = new Array<number>(cards.length * times).fill(0);
  for (let i = 0; i < out.length; i++) {
    out[i] = cards[i % cards.length];
  }
  return out;
}

function randomDeck(rng: () => number, minLength: number, maxLength: number): number[] {
  const values = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 10, 10];
  const deck: number[] = new Array<number>(minLength + nextInt(rng, maxLength - minLength + 1)).fill(0);
  for (let i = 0; i < deck.length; i++) {
    deck[i] = values[nextInt(rng, values.length)];
  }
  return deck;
}

function main(): void {
  // Player 20, dealer 16 who must hit a 10 and busts.
  let s = bestScore([10, 10, 10, 6, 10]);
  check(1, is(s, 1, 0), `the dealer busts | Expected: (1, [0]), Got: ${show(s)}`);

  // Player 17 against 20 and no cards left to hit with: a forced loss.
  s = bestScore([10, 7, 10, 10]);
  check(2, is(s, -1, 0), `a forced loss | Expected: (-1, [0]), Got: ${show(s)}`);

  s = bestScore([10, 8, 10, 8]);
  check(3, is(s, 0, 0), `equal totals are a push | Expected: (0, [0]), Got: ${show(s)}`);

  // Player 10, dealer 17 (stands). Hits 6 then 5 take the player to 21.
  s = bestScore([5, 5, 10, 7, 6, 5]);
  check(4, is(s, 1, 2), `hitting twice turns a loss into a win | Expected: (1, [2]), Got: ${show(s)}`);

  s = bestScore(repeat([10, 10, 10, 6, 10], 2));
  check(5, is(s, 2, 0, 0), `two rounds back to back | Expected: (2, [0, 0]), Got: ${show(s)}`);

  check(6, is(bestScore([]), 0) && is(bestScore([10, 10, 10]), 0), "too few cards for a round: score 0, no rounds");

  // Player 10, dealer 20: hitting a 10 makes 20 (a push); hitting 5 more makes 25 (a bust).
  s = bestScore([5, 5, 10, 10, 10, 5]);
  check(7, is(s, 0, 1), `the best available is a push | Expected: (0, [1]), Got: ${show(s)}`);

  const rng = mulberry32(57);
  let bad = 0;
  for (let round = 0; round < 250; round++) {
    const deck = randomDeck(rng, 0, 14);
    if (bestScore(deck).score !== bestScoreBruteForce(deck)) {
      bad++;
    }
  }
  check(8, bad === 0, `250 seeded random decks (up to 14 cards) match the card-by-card brute force | Bad: ${bad}`);

  bad = 0;
  for (let round = 0; round < 100; round++) {
    const deck = randomDeck(rng, 5, 14);
    const solution = bestScore(deck);
    let position = 0;
    let total: number | null = 0;
    for (const hits of solution.plan) {
      const outcome = playRound(deck, position, hits);
      if (outcome === null) {
        total = null;
        break;
      }
      total += outcome[0];
      position = outcome[1];
    }
    if (total === null || total !== solution.score) {
      bad++;
    }
  }
  check(9, bad === 0, `replaying each returned plan reproduces its score | Bad: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
