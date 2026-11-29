/*
 * This problem was asked by Affirm.
 *
 * Given a array of numbers representing the stock prices of a company in
 * chronological order, write a function that calculates the maximum profit
 * you could have made from buying and selling that stock. You're also given
 * a number fee that represents a transaction fee for each buy and sell
 * transaction.
 *
 * You must buy before you can sell the stock, but you can make as many
 * transactions as you like.
 *
 * For example, given [1, 3, 2, 8, 4, 10] and fee = 2, you should return 9,
 * since you could buy the stock at 1 dollar, and sell at 8 dollars, and
 * then buy it at 4 dollars and sell it at 10 dollars. Since we did two
 * transactions, there is a 4 dollar fee, so we have 7 + 6 = 13 profit minus
 * 4 dollars of fees.
 */

"use strict";

/** Number addition that throws RangeError once the result leaves the safe-integer range (like Math.addExact). */
function addExact(a, b) {
  const r = a + b;
  if (!Number.isSafeInteger(r)) {
    throw new RangeError("integer overflow");
  }
  return r;
}

/** Number subtraction that throws RangeError once the result leaves the safe-integer range. */
function subtractExact(a, b) {
  const r = a - b;
  if (!Number.isSafeInteger(r)) {
    throw new RangeError("integer overflow");
  }
  return r;
}

/**
 * Two-state DP, one pass. `cash` is the best profit while holding no stock, `held` the best profit
 * while holding one (price already paid). The fee is charged once per buy-sell round trip (as the prompt's
 * example does: two transactions, a $4 fee), here at the moment of sale:
 *
 *     cash = max(cash, held + price - fee)    // sell today, or stay out
 *     held = max(held, cash - price)          // buy today, or keep holding
 *
 * `held` starts as "not available" (the Python uses -infinity) because nothing is owned before day 0;
 * a boolean flag plays that role so no sentinel value can overflow. The answer is `cash` after the last
 * day; because doing nothing is allowed, it is never negative. Arithmetic uses addExact/subtractExact, so values
 * beyond the safe-integer range throw RangeError rather than silently losing precision.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function maxProfitWithFee(prices, fee) {
  let cash = 0;
  let held = 0;
  let canHold = false;
  for (const price of prices) {
    if (canHold) {
      cash = Math.max(cash, subtractExact(addExact(held, price), fee));
    }
    const buy = subtractExact(cash, price);
    if (!canHold || buy > held) {
      held = buy;
      canHold = true;
    }
  }
  return cash;
}

/** Independent oracle: try every do-nothing / buy / sell choice per day (n small). */
function maxProfitWithFeeBruteForce(prices, fee) {
  const best = [0];
  explore(prices, fee, 0, false, 0, best);
  return best[0];
}

function explore(prices, fee, day, holding, profit, best) {
  if (day === prices.length) {
    if (!holding) {
      best[0] = Math.max(best[0], profit);
    }
    return;
  }
  explore(prices, fee, day + 1, holding, profit, best); // do nothing
  if (holding) {
    explore(prices, fee, day + 1, false, profit + prices[day] - fee, best); // sell, pay the fee
  } else {
    explore(prices, fee, day + 1, true, profit - prices[day], best); // buy
  }
}

// --- Test Suite ---

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }
  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }
  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

/** Equivalent of Java's Arrays.toString. */
function arrayToString(a) {
  return "[" + a.join(", ") + "]";
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  const pricesCases = [
    [1, 3, 2, 8, 4, 10],
    [],
    [5],
    [5, 4, 3, 2, 1], // prices only fall: never trade
    [1, 2, 3, 4, 5], // one long hold: 5 - 1 - 1
    [1, 3, 7, 5, 10, 3], // buy 1 sell 7, buy 5 sell 10: 6 + 5 - 3 - 3 + ... see oracle
    [1, 5], // the fee exceeds the gain
    [1, 4, 1, 4], // two trips of 3, fee 1 each
    [2, 2, 2],
  ];
  const fees = [2, 2, 1, 0, 1, 3, 10, 1, 0];
  const expecteds = [9, 0, 0, 0, 3, 6, 0, 4, 0];
  let number = 0;
  for (let i = 0; i < pricesCases.length; i++) {
    number++;
    const result = maxProfitWithFee(pricesCases[i], fees[i]);
    check(number, result === expecteds[i], `prices=${arrayToString(pricesCases[i])}, fee=${fees[i]} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  number++;
  const rng = new Random(13);
  let bad = 0;
  for (let round = 0; round < 300; round++) {
    const prices = new Array(rng.nextInt(9)).fill(0);
    for (let i = 0; i < prices.length; i++) {
      prices[i] = 1 + rng.nextInt(12);
    }
    const fee = rng.nextInt(5);
    if (maxProfitWithFee(prices, fee) !== maxProfitWithFeeBruteForce(prices, fee)) {
      bad++;
    }
  }
  check(number, bad === 0, `300 seeded random cases match the exhaustive search | Bad: ${bad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
