/*
 * This problem was asked by Facebook.
 *
 * Given an array of numbers representing the stock prices of a company in
 * chronological order and an integer k, return the maximum profit you can
 * make from k buys and sells. You must buy the stock before you can sell
 * it, and you must sell the stock before you can buy it again.
 *
 * For example, given k = 2 and the array [5, 2, 4, 0, 1], you should
 * return 3
 */

"use strict";

// Stands in for Java's Long.MIN_VALUE / 2 ("not reachable yet").
const NEG_INF = -Infinity;

/**
 * "At most k" transactions (fewer is allowed when extra trades would only lose money). Track, for each
 * transaction count t, the best cash balance while holding the t-th purchase (buy[t]) and the best
 * balance after completing t sales (sell[t]), updating both on every price in order.
 *
 * Shortcut: with k >= floor(n / 2) the limit can't bind (a profitable trade needs at least two
 * days), so the answer is simply the sum of every day-over-day price increase. Balances are plain Numbers
 * (exact for the 32-bit price range used here).
 *
 * Time Complexity: O(n * k), or O(n) when k >= n / 2
 * Space Complexity: O(k)
 */
function maxProfit(k, prices) {
  const n = prices.length;
  if (k <= 0 || n < 2) {
    return 0;
  }

  if (k >= Math.trunc(n / 2)) {
    let total = 0;
    for (let i = 1; i < n; i++) {
      total += Math.max(0, prices[i] - prices[i - 1]);
    }
    return total;
  }

  const buy = new Array(k + 1).fill(NEG_INF);
  const sell = new Array(k + 1).fill(0);
  for (const price of prices) {
    for (let t = 1; t <= k; t++) {
      buy[t] = Math.max(buy[t], sell[t - 1] - price);
      sell[t] = Math.max(sell[t], buy[t] + price);
    }
  }
  return sell[k];
}

/** Independent exhaustive search, used only to cross-check small inputs. */
function bruteForce(k, prices) {
  return bestFrom(prices, 0, false, k);
}

function bestFrom(prices, day, holding, left) {
  if (day === prices.length) {
    return 0;
  }
  let result = bestFrom(prices, day + 1, holding, left); // do nothing today
  if (holding) {
    result = Math.max(result, prices[day] + bestFrom(prices, day + 1, false, left)); // sell
  } else if (left > 0) {
    result = Math.max(result, -prices[day] + bestFrom(prices, day + 1, true, left - 1)); // buy
  }
  return result;
}

// --- Test Suite ---

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
class SeededRandom {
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

const listStr = (arr) => `[${arr.join(", ")}]`;

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  const MAX_VALUE = 2147483647;
  const MIN_VALUE = -2147483648;
  const ks = [2, 1, 0, 3, 100, 2, 2, 2, 3, 2];
  const pricesList = [
    [5, 2, 4, 0, 1],
    [5, 2, 4, 0, 1],
    [1, 2, 3],
    [],
    [5, 2, 4, 0, 1], // k far above what's useful
    [1, 2, 3, 4, 5], // one long climb beats splitting it
    [5, 4, 3, 2, 1], // always falling -> never trade
    [3, 2, 6, 5, 0, 3],
    [1, 5, 2, 8, 3, 9], // k >= n / 2: sum of every uptick
    [1, 5, 2, 8, 3, 9], // k binds: 1 -> 8 and 3 -> 9
  ];
  const expecteds = [3, 2, 0, 0, 3, 4, 0, 7, 16, 13];

  let testNumber = 0;
  for (let i = 0; i < ks.length; i++) {
    testNumber++;
    const result = maxProfit(ks[i], pricesList[i]);
    check(
      testNumber,
      result === expecteds[i],
      `k=${ks[i]}, prices=${listStr(pricesList[i])} | Expected: ${expecteds[i]}, Got: ${result}`
    );
  }

  // Cross-check against the exhaustive search on seeded random inputs.
  testNumber++;
  const rng = new SeededRandom(2024);
  const mismatches = [];
  for (let round = 0; round < 300; round++) {
    const prices = new Array(rng.nextInt(9)).fill(0);
    for (let i = 0; i < prices.length; i++) {
      prices[i] = rng.nextInt(10);
    }
    const k = rng.nextInt(5);
    if (maxProfit(k, prices) !== bruteForce(k, prices)) {
      mismatches.push(`k=${k} ${listStr(prices)}`);
    }
  }
  check(
    testNumber,
    mismatches.length === 0,
    `300 seeded random cases match exhaustive search | Mismatches: ${listStr(mismatches.slice(0, 3))}`
  );

  testNumber++;
  check(
    testNumber,
    maxProfit(1, [MIN_VALUE, MAX_VALUE, 0, 0]) === 0xffffffff &&
      maxProfit(5, [0, MAX_VALUE, 0, MAX_VALUE]) === 2 * MAX_VALUE,
    "profits beyond the int range are computed beyond 32 bits"
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
