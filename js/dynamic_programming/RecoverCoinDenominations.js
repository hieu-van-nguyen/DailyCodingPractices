/*
 * This problem was asked by Snapchat.
 *
 * You are given an array of length N, where each element i represents the
 * number of ways we can produce i units of change. For example, [1, 0, 1, 1,
 * 2] would indicate that there is only one way to make 0, 2, or 3 units, and
 * two ways of making 4 units.
 *
 * Given such an array, determine the denominations that must be in use. In
 * the case above, for example, there must be coins with value 2, 3, and 4
 */

"use strict";

/** Stand-in for Java's ArithmeticException (a RangeError subclass so it is still a RangeError). */
class ArithmeticError extends RangeError {}

/** Number addition that throws ArithmeticError once the result leaves the safe-integer range (like Math.addExact). */
function addExact(a, b) {
  const r = a + b;
  if (!Number.isSafeInteger(r)) {
    throw new ArithmeticError("integer overflow");
  }
  return r;
}

/**
 * The forward direction: ways[i] = number of combinations of the coins (each usable any number of times,
 * order not mattering) that sum to i, for i = 0..n-1. Classic unbounded coin-change counting. For n below 1
 * the result is still [1] (the Python `[1] + [0] * (n - 1)` behaves the same way). Coins must be
 * positive; counts that leave the safe-integer range throw ArithmeticError (a RangeError).
 *
 * Time Complexity: O(coins * n)
 * Space Complexity: O(n)
 */
function waysFromCoins(coins, n) {
  const ways = new Array(Math.max(n, 1)).fill(0);
  ways[0] = 1;
  for (const coin of coins) {
    if (coin < 1) {
      throw new RangeError("coins must be positive");
    }
    for (let amount = coin; amount < n; amount++) {
      ways[amount] = addExact(ways[amount], ways[amount - coin]);
    }
  }
  return ways;
}

/**
 * Runs the coin-change DP in reverse. Keep `current`, the ways array produced by the coins found so far
 * (starting with only 'one way to make 0'). Sweep amounts upwards; at amount i:
 *  - if current[i] == ways[i], no coin of value i is needed;
 *  - if current[i] < ways[i], the shortfall can only be explained by a coin worth exactly i (it adds one
 *    way to make i: the coin by itself), so i is a denomination: add it to `current` with the usual
 *    unbounded update;
 *  - if current[i] > ways[i], no set of coins fits: RangeError.
 * Smaller coins are always settled before larger amounts are examined, so each decision is forced. At the end
 * `current` must equal `ways` exactly (e.g. a shortfall of 2 at one amount is impossible: a single
 * new coin only adds 1), otherwise RangeError.
 *
 * The denominations of a valid array are unique. For [1, 0, 1, 1, 2] the answer is [2, 3, 4]. ways[0] must
 * be 1 (one way, using no coins), and the array must not be empty (or null). A count that would overflow
 * can never equal the target, so it is reported as an invalid array as well.
 *
 * Time Complexity: O(N * D), D = number of denominations found (at most N)
 * Space Complexity: O(N)
 */
function recoverDenominations(ways) {
  if (ways === null || ways === undefined || ways.length === 0 || ways[0] !== 1) {
    throw new RangeError("ways[0] must be 1: there is exactly one way to make 0");
  }
  for (const w of ways) {
    if (!Number.isInteger(w) || w < 0) {
      throw new RangeError("counts must be non-negative integers");
    }
  }
  const n = ways.length;
  const current = new Array(n).fill(0);
  current[0] = 1;
  const coins = [];
  try {
    for (let amount = 1; amount < n; amount++) {
      if (current[amount] > ways[amount]) {
        throw new RangeError(`no coin set gives ${ways[amount]} ways to make ${amount}`);
      }
      if (current[amount] < ways[amount]) {
        coins.push(amount);
        for (let total = amount; total < n; total++) {
          current[total] = addExact(current[total], current[total - amount]);
        }
      }
    }
  } catch (overflow) {
    if (overflow instanceof ArithmeticError) {
      throw new RangeError("the array is not the ways-to-make-change of any set of coins");
    }
    throw overflow;
  }
  if (!arraysEqual(current, ways)) {
    throw new RangeError("the array is not the ways-to-make-change of any set of coins");
  }
  return coins;
}

/**
 * Independent oracle for small arrays: try every subset of the values 1..N-1 as a coin set, compute its ways
 * array going forward, and return the subsets that match (there is at most one).
 */
function denominationsBySubsets(ways) {
  const n = ways.length;
  const matches = [];
  const values = Math.max(n - 1, 0);
  for (let mask = 0; mask < 1 << values; mask++) {
    const coins = [];
    for (let bit = 0; bit < values; bit++) {
      if ((mask & (1 << bit)) !== 0) {
        coins.push(bit + 1);
      }
    }
    if (arraysEqual(waysFromCoins(coins, n), ways)) {
      matches.push(coins);
    }
  }
  return matches;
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

/** Equivalent of Java's Arrays.equals / List.equals (null-safe). */
function arraysEqual(a, b) {
  if (a === null || b === null || a === undefined || b === undefined) {
    return a === b;
  }
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      return false;
    }
  }
  return true;
}

/** Equivalent of Java's Arrays.toString / List.toString. */
function arrayToString(a) {
  return a === null ? "null" : "[" + a.join(", ") + "]";
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

/** In-place Fisher-Yates shuffle driven by the seeded PRNG (Collections.shuffle stand-in). */
function shuffle(list, rng) {
  for (let i = list.length; i > 1; i--) {
    const j = rng.nextInt(i);
    const tmp = list[i - 1];
    list[i - 1] = list[j];
    list[j] = tmp;
  }
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  const prompt = recoverDenominations([1, 0, 1, 1, 2]);
  check(1, arraysEqual(prompt, [2, 3, 4]), `prompt example | Expected: [2, 3, 4], Got: ${arrayToString(prompt)}`);
  check(2, arraysEqual(waysFromCoins([2, 3, 4], 5), [1, 0, 1, 1, 2]),
    "going forward from [2, 3, 4] gives the prompt's array back");

  const waysCases = [
    [1],
    [1, 1],
    [1, 1, 1, 1, 1], // only pennies: one way to make anything
    [1, 1, 2, 2, 3, 3],
    [1, 0, 1, 0, 1, 0, 1],
    [1, 1, 2, 3, 4, 5, 7, 8, 10, 12, 14], // partitions into parts of size at most 3
  ];
  const expecteds = [[], [1], [1], [1, 2], [2], [1, 2, 3]];
  let number = 2;
  for (let i = 0; i < waysCases.length; i++) {
    number++;
    const result = recoverDenominations(waysCases[i]);
    const forward = waysFromCoins(result, waysCases[i].length);
    check(number, arraysEqual(result, expecteds[i]) && arraysEqual(forward, waysCases[i]),
      `ways=${arrayToString(waysCases[i])} | Expected: ${arrayToString(expecteds[i])}, Got: ${arrayToString(result)}`);
  }

  number++;
  // The Python case [1, 0.5] (a non-integer count) cannot be expressed with Java's long[]; null stands in for it.
  const invalid = [[], [0], [2], [1, 2], [1, 0, 0, 2], [1, 3, 3], [1, -1], null];
  const errors = [];
  for (const bad of invalid) {
    if (!throwsError(() => recoverDenominations(bad), RangeError)) {
      errors.push(arrayToString(bad));
    }
  }
  check(number, errors.length === 0,
    `arrays no coin set can produce raise RangeError | Accepted: ${arrayToString(errors)}`);

  number++;
  const rng = new Random(129);
  const bad = [];
  for (let round = 0; round < 500; round++) {
    const n = 1 + rng.nextInt(30);
    let coins = [];
    if (n > 1) {
      const pool = [];
      for (let v = 1; v < n; v++) {
        pool.push(v);
      }
      shuffle(pool, rng);
      const size = rng.nextInt(Math.min(5, n - 1) + 1);
      coins = pool.slice(0, size);
      coins.sort((a, b) => a - b);
    }
    const ways = waysFromCoins(coins, n);
    // only coins that fit below n leave a trace in the first n entries; all of them do here
    if (!arraysEqual(recoverDenominations(ways), coins)) {
      bad.push(`${arrayToString(coins)} n=${n}`);
    }
  }
  check(number, bad.length === 0,
    "500 seeded random coin sets: generate the ways array, recover the coins exactly | Bad: " +
      arrayToString(bad.slice(0, 2)));

  number++;
  const badArrays = [];
  let validCount = 0;
  let invalidCount = 0;
  for (let round = 0; round < 1500; round++) {
    const n = 1 + rng.nextInt(8);
    const ways = new Array(n).fill(0);
    ways[0] = 1;
    for (let i = 1; i < n; i++) {
      ways[i] = rng.nextInt(4);
    }
    const oracle = denominationsBySubsets(ways);
    let result;
    try {
      result = recoverDenominations(ways);
    } catch (e) {
      if (!(e instanceof RangeError)) throw e;
      result = null;
    }
    if (result !== null) {
      validCount++;
    } else {
      invalidCount++;
    }
    if ((oracle.length === 0 && result !== null) || (oracle.length !== 0 && !arraysEqual(oracle[0], result)) ||
        oracle.length > 1) {
      badArrays.push(arrayToString(ways));
    }
  }
  const ok = badArrays.length === 0 && validCount > 100 && invalidCount > 100;
  check(number, ok, "1500 seeded random small arrays: accepted exactly when some coin set produces them, " +
    `with the same answer as trying every subset (${validCount} valid, ${invalidCount} not) | Bad: ` +
    arrayToString(badArrays.slice(0, 2)));

  if (failures > 0) process.exitCode = 1;
}

runTests();
