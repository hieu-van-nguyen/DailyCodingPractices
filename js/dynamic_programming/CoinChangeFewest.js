/*
 * This problem was asked by WeWork.
 *
 * You are given an array of integers representing coin denominations and a total amount of money.
 *
 * Write a function to compute the fewest number of coins needed to make up that amount. If it is not possible to make that amount, return null.
 *
 * For example, given an array of [1, 5, 10] and an amount 56, return 7 since we can use 5 dimes, 1 nickel, and 1 penny.
 *
 * Given an array of [5, 8] and an amount 15, return 3 since we can use 5 5-cent coins
 */

"use strict";

/**
 * Classic unbounded-coin DP. best[a] is the fewest coins that sum to a: best[0] = 0 and
 * best[a] = 1 + min(best[a - c]) over coins c <= a with best[a - c] defined. Amounts that no combination
 * reaches stay unreachable (-1 internally). A greedy "largest coin first" is NOT enough in general (coins
 * [1, 3, 4] and amount 6 needs 3 + 3, not 4 + 1 + 1), so the table is used. Returns null when the amount
 * cannot be made (for [5, 8] and 12, say).
 *
 * coins must be positive integers (duplicates are harmless); the amount a non-negative integer, otherwise
 * RangeError. Amount 0 needs 0 coins. Non-integer values (floats, strings, booleans) are rejected with
 * RangeError as well.
 *
 * Time Complexity: O(amount * number of coins)
 * Space Complexity: O(amount)
 */
function fewestCoins(coins, amount) {
  if (!Number.isInteger(amount) || amount < 0) {
    throw new RangeError("amount must be a non-negative integer");
  }
  for (const c of coins) {
    if (!Number.isInteger(c) || c <= 0) {
      throw new RangeError("coin denominations must be positive integers");
    }
  }
  const denominations = [...new Set(coins)].sort((a, b) => a - b);
  const best = new Array(amount + 1).fill(-1);
  best[0] = 0;
  for (let target = 1; target <= amount; target++) {
    for (const coin of denominations) {
      if (coin > target) {
        break;
      }
      const previous = best[target - coin];
      if (previous !== -1 && (best[target] === -1 || previous + 1 < best[target])) {
        best[target] = previous + 1;
      }
    }
  }
  return best[amount] === -1 ? null : best[amount];
}

/** Independent oracle: breadth-first search over running totals; the first time the amount is reached is the fewest coins. */
function fewestCoinsByBfs(coins, amount) {
  const seen = new Set([0]);
  const queue = [[0, 0]];
  let head = 0;
  while (head < queue.length) {
    const [total, used] = queue[head++];
    if (total === amount) {
      return used;
    }
    for (const coin of coins) {
      if (total + coin <= amount && !seen.has(total + coin)) {
        seen.add(total + coin);
        queue.push([total + coin, used + 1]);
      }
    }
  }
  return null;
}

// --- Test Suite ---

/** Small seeded PRNG (mulberry32); Java's Random streams cannot be reproduced. */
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

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  const MAX_INT = 2147483647;

  let result = fewestCoins([1, 5, 10], 56);
  check(1, result === 7, `prompt example 1: 56 with [1, 5, 10] | Expected: 7, Got: ${result}`);

  result = fewestCoins([5, 8], 15);
  check(2, result === 3, `prompt example 2: 15 with [5, 8] | Expected: 3, Got: ${result}`);

  const coinSets = [
    [1, 5, 10], [5, 8], [5, 8], [2], [2], [1], [1, 3, 4], [3, 4, 1], [186, 419, 83, 408], [5, 8], [7, 7, 7], [], [],
  ];
  const amounts = [0, 12, 16, 3, 4, 7, 6, 6, 6249, 1, 21, 0, 5];
  const expecteds = [0, null, 2, null, 2, 7, 2, 2, 20, null, 3, 0, null];
  let testNumber = 2;
  for (let i = 0; i < coinSets.length; i++) {
    testNumber++;
    const got = fewestCoins(coinSets[i], amounts[i]);
    check(
      testNumber,
      got === expecteds[i] && got === fewestCoinsByBfs(coinSets[i], amounts[i]),
      `coins [${coinSets[i].join(", ")}], amount ${amounts[i]} | Expected: ${expecteds[i]}, Got: ${got}`
    );
  }

  testNumber++;
  // Python also feeds floats, strings and booleans here; JS can express them, so they are included.
  const invalid = [
    [[1, 2], -1],
    [[0, 1], 3],
    [[-2, 1], 3],
    [[1, 2], 2.5],
    [[1.5, 2], 3],
    [[1, "2"], 3],
    [[1, 2], "3"],
  ];
  const accepted = [];
  for (const [coins, amount] of invalid) {
    try {
      fewestCoins(coins, amount);
      accepted.push(`[${coins.join(", ")}]/${amount}`);
    } catch (e) {
      if (!(e instanceof RangeError)) {
        accepted.push(`wrong error for [${coins.join(", ")}]/${amount}`);
      }
    }
  }
  check(testNumber, accepted.length === 0, `negative amounts and non-positive coins raise RangeError | Accepted: [${accepted.join(", ")}]`);

  testNumber++;
  const rng = new SeededRandom(188);
  let bad = 0;
  let impossible = 0;
  for (let round = 0; round < 1500; round++) {
    const coins = new Array(rng.nextInt(5)).fill(0);
    for (let i = 0; i < coins.length; i++) {
      coins[i] = 1 + rng.nextInt(12);
    }
    const amount = rng.nextInt(61);
    const got = fewestCoins(coins, amount);
    if (got === null) {
      impossible++;
    }
    if (got !== fewestCoinsByBfs(coins, amount)) {
      bad++;
    }
  }
  check(
    testNumber,
    bad === 0 && impossible > 100,
    `1500 seeded random cases (${impossible} impossible) match breadth-first search | Bad: ${bad}`
  );

  testNumber++;
  check(
    testNumber,
    fewestCoins([1, 5, 10, 25, 50, 100], 100000) === 1000 && fewestCoins([2, 4], 99999) === null,
    "amounts of 100000 run in O(amount * coins)"
  );

  testNumber++;
  // Java-only: a coin as large as Integer.MAX_VALUE must neither overflow nor be wrongly used.
  check(
    testNumber,
    fewestCoins([MAX_INT], 10) === null &&
      fewestCoins([MAX_INT, 3], 9) === 3 &&
      fewestCoinsByBfs([MAX_INT, 3], 9) === 3,
    "extreme coin values (Integer.MAX_VALUE) are handled without overflow"
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
