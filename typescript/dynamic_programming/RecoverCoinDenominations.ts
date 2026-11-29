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

export {};

/** Thrown for arguments/arrays that are not valid (Java IllegalArgumentException). */
class IllegalArgumentError extends Error {}

const INT64_MIN = -(2n ** 63n);
const INT64_MAX = 2n ** 63n - 1n;

/** Java Math.addExact on long: throws RangeError when the sum leaves the signed 64-bit range. */
function addExact(a: bigint, b: bigint): bigint {
  const sum = a + b;
  if (sum < INT64_MIN || sum > INT64_MAX) {
    throw new RangeError("long overflow");
  }
  return sum;
}

/**
 * The forward direction: ways[i] = number of combinations of the coins (each usable any number of times,
 * order not mattering) that sum to i, for i = 0..n-1. Classic unbounded coin-change counting. For n below 1
 * the result is still `[1]` (the Python `[1] + [0] * (n - 1)` behaves the same way). Coins must be
 * positive; counts that overflow a long throw RangeError. Counts are bigint (Java long).
 *
 * Time Complexity: O(coins * n)
 * Space Complexity: O(n)
 */
function waysFromCoins(coins: number[], n: number): bigint[] {
  const ways: bigint[] = new Array<bigint>(Math.max(n, 1)).fill(0n);
  ways[0] = 1n;
  for (const coin of coins) {
    if (coin < 1) {
      throw new IllegalArgumentError("coins must be positive");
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
 * - if current[i] == ways[i], no coin of value i is needed;
 * - if current[i] < ways[i], the shortfall can only be explained by a coin worth exactly i (it adds one
 *   way to make i: the coin by itself), so i is a denomination: add it to `current` with the usual
 *   unbounded update;
 * - if current[i] > ways[i], no set of coins fits: IllegalArgumentError.
 *
 * Smaller coins are always settled before larger amounts are examined, so each decision is forced. At the end
 * `current` must equal `ways` exactly (e.g. a shortfall of 2 at one amount is impossible: a single
 * new coin only adds 1), otherwise IllegalArgumentError.
 *
 * The denominations of a valid array are unique. For [1, 0, 1, 1, 2] the answer is [2, 3, 4]. ways[0] must
 * be 1 (one way, using no coins), and the array must not be empty (or null). A count that would overflow a
 * long can never equal the (long) target, so it is reported as an invalid array as well.
 *
 * Time Complexity: O(N * D), D = number of denominations found (at most N)
 * Space Complexity: O(N)
 */
function recoverDenominations(ways: bigint[] | null): number[] {
  if (ways === null || ways.length === 0 || ways[0] !== 1n) {
    throw new IllegalArgumentError("ways[0] must be 1: there is exactly one way to make 0");
  }
  for (const w of ways) {
    if (w < 0n) {
      throw new IllegalArgumentError("counts must be non-negative integers");
    }
  }
  const n = ways.length;
  const current: bigint[] = new Array<bigint>(n).fill(0n);
  current[0] = 1n;
  const coins: number[] = [];
  try {
    for (let amount = 1; amount < n; amount++) {
      if (current[amount] > ways[amount]) {
        throw new IllegalArgumentError(`no coin set gives ${ways[amount]} ways to make ${amount}`);
      }
      if (current[amount] < ways[amount]) {
        coins.push(amount);
        for (let total = amount; total < n; total++) {
          current[total] = addExact(current[total], current[total - amount]);
        }
      }
    }
  } catch (e: unknown) {
    if (e instanceof RangeError) {
      throw new IllegalArgumentError("the array is not the ways-to-make-change of any set of coins");
    }
    throw e;
  }
  if (!bigArraysEqual(current, ways)) {
    throw new IllegalArgumentError("the array is not the ways-to-make-change of any set of coins");
  }
  return coins;
}

/**
 * Independent oracle for small arrays: try every subset of the values 1..N-1 as a coin set, compute its ways
 * array going forward, and return the subsets that match (there is at most one).
 */
function denominationsBySubsets(ways: bigint[]): number[][] {
  const n = ways.length;
  const matches: number[][] = [];
  const values = Math.max(n - 1, 0);
  for (let mask = 0; mask < 1 << values; mask++) {
    const coins: number[] = [];
    for (let bit = 0; bit < values; bit++) {
      if ((mask & (1 << bit)) !== 0) {
        coins.push(bit + 1);
      }
    }
    if (bigArraysEqual(waysFromCoins(coins, n), ways)) {
      matches.push(coins);
    }
  }
  return matches;
}

// --- Test Suite ---

/** Mulberry32 seeded generator (the stream differs from java.util.Random). */
class Rng {
  private next: () => number;

  constructor(seed: number) {
    let a = seed >>> 0;
    this.next = (): number => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  nextInt(n: number): number {
    return Math.floor(this.next() * n);
  }
}

function bigArraysEqual(a: bigint[], b: bigint[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function numArraysEqual(a: number[] | null, b: number[] | null): boolean {
  if (a === null || b === null) {
    return a === b;
  }
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** Java List/Arrays toString: [1, 2, 3] (null prints as null). */
function fmt(a: readonly (number | bigint)[] | null): string {
  return a === null ? "null" : `[${a.join(", ")}]`;
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const prompt = recoverDenominations([1n, 0n, 1n, 1n, 2n]);
  check(1, numArraysEqual(prompt, [2, 3, 4]), `prompt example | Expected: [2, 3, 4], Got: ${fmt(prompt)}`);
  check(
    2,
    bigArraysEqual(waysFromCoins([2, 3, 4], 5), [1n, 0n, 1n, 1n, 2n]),
    "going forward from [2, 3, 4] gives the prompt's array back",
  );

  const waysCases: bigint[][] = [
    [1n],
    [1n, 1n],
    [1n, 1n, 1n, 1n, 1n], // only pennies: one way to make anything
    [1n, 1n, 2n, 2n, 3n, 3n],
    [1n, 0n, 1n, 0n, 1n, 0n, 1n],
    [1n, 1n, 2n, 3n, 4n, 5n, 7n, 8n, 10n, 12n, 14n], // partitions into parts of size at most 3
  ];
  const expecteds: number[][] = [[], [1], [1], [1, 2], [2], [1, 2, 3]];
  let number = 2;
  for (let i = 0; i < waysCases.length; i++) {
    number++;
    const result = recoverDenominations(waysCases[i]);
    const forward = waysFromCoins(result, waysCases[i].length);
    check(
      number,
      numArraysEqual(result, expecteds[i]) && bigArraysEqual(forward, waysCases[i]),
      `ways=${fmt(waysCases[i])} | Expected: ${fmt(expecteds[i])}, Got: ${fmt(result)}`,
    );
  }

  number++;
  // The Python case [1, 0.5] (a non-integer count) cannot be expressed with bigint[]; null stands in for it.
  const invalid: (bigint[] | null)[] = [[], [0n], [2n], [1n, 2n], [1n, 0n, 0n, 2n], [1n, 3n, 3n], [1n, -1n], null];
  const errors: string[] = [];
  for (const bad of invalid) {
    try {
      recoverDenominations(bad);
      errors.push(fmt(bad));
    } catch (e: unknown) {
      if (!(e instanceof IllegalArgumentError)) {
        throw e;
      }
      // expected
    }
  }
  check(
    number,
    errors.length === 0,
    `arrays no coin set can produce raise IllegalArgumentException | Accepted: [${errors.join(", ")}]`,
  );

  number++;
  const rng = new Rng(129);
  const badSets: string[] = [];
  for (let round = 0; round < 500; round++) {
    const n = 1 + rng.nextInt(30);
    let coins: number[] = [];
    if (n > 1) {
      const pool: number[] = [];
      for (let v = 1; v < n; v++) {
        pool.push(v);
      }
      // Fisher-Yates shuffle (Collections.shuffle equivalent)
      for (let i = pool.length - 1; i > 0; i--) {
        const j = rng.nextInt(i + 1);
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      const size = rng.nextInt(Math.min(5, n - 1) + 1);
      coins = pool.slice(0, size).sort((a, b) => a - b);
    }
    const ways = waysFromCoins(coins, n);
    // only coins that fit below n leave a trace in the first n entries; all of them do here
    if (!numArraysEqual(recoverDenominations(ways), coins)) {
      badSets.push(`${fmt(coins)} n=${n}`);
    }
  }
  check(
    number,
    badSets.length === 0,
    `500 seeded random coin sets: generate the ways array, recover the coins exactly | Bad: [${badSets.slice(0, 2).join(", ")}]`,
  );

  number++;
  const badArrays: string[] = [];
  let validCount = 0;
  let invalidCount = 0;
  for (let round = 0; round < 1500; round++) {
    const n = 1 + rng.nextInt(8);
    const ways: bigint[] = new Array<bigint>(n).fill(0n);
    ways[0] = 1n;
    for (let i = 1; i < n; i++) {
      ways[i] = BigInt(rng.nextInt(4));
    }
    const oracle = denominationsBySubsets(ways);
    let result: number[] | null;
    try {
      result = recoverDenominations(ways);
    } catch (e: unknown) {
      if (!(e instanceof IllegalArgumentError)) {
        throw e;
      }
      result = null;
    }
    if (result !== null) {
      validCount++;
    } else {
      invalidCount++;
    }
    if (
      (oracle.length === 0 && result !== null) ||
      (oracle.length !== 0 && !numArraysEqual(oracle[0], result)) ||
      oracle.length > 1
    ) {
      badArrays.push(fmt(ways));
    }
  }
  const ok = badArrays.length === 0 && validCount > 100 && invalidCount > 100;
  check(
    number,
    ok,
    "1500 seeded random small arrays: accepted exactly when some coin set produces them, " +
      `with the same answer as trying every subset (${validCount} valid, ${invalidCount} not) | Bad: [${badArrays.slice(0, 2).join(", ")}]`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
