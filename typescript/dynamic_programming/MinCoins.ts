/*
 * This problem was asked by Google.
 *
 * Find the minimum number of coins required to make n cents.
 *
 * You can use standard American denominations, that is, 1c, 5c, 10c, and
 * 25c.
 *
 * For example, given n = 16, return 3 since we can make it with a 10c, a
 * 5c, and a 1c.
 */

export {};

/** Thrown for invalid arguments (Java IllegalArgumentException). */
class IllegalArgumentError extends Error {}

/** Standard American denominations: 1c, 5c, 10c and 25c. */
const US_COINS: readonly number[] = [1, 5, 10, 25];

/**
 * Classic coin-change DP: best[a] is the fewest coins summing to a, and best[a] = 1 + min(best[a - c]) over
 * coins c <= a. Works for any coin system. (For the standard US denominations a greedy "largest coin first"
 * is also optimal, but greedy fails for other systems, e.g. coins {1, 3, 4} and n = 6; the DP does not.)
 * The coins parameter defaults to the standard US denominations (the Java single-argument overload).
 *
 * Returns null if n cannot be made (impossible only for coin sets without a 1c coin). A negative n throws
 * IllegalArgumentError. Coins that are not positive are ignored.
 *
 * Time Complexity: O(n * len(coins))
 * Space Complexity: O(n)
 */
function minCoins(n: number, coins: readonly number[] = US_COINS): number | null {
  if (n < 0) {
    throw new IllegalArgumentError("n must be non-negative");
  }

  const unreachable = 2147483647;
  const best: number[] = new Array<number>(n + 1).fill(0);
  for (let amount = 1; amount <= n; amount++) {
    best[amount] = unreachable;
    for (const coin of coins) {
      if (coin > 0 && coin <= amount && best[amount - coin] !== unreachable
        && best[amount - coin] + 1 < best[amount]) {
        best[amount] = best[amount - coin] + 1;
      }
    }
  }
  return best[n] === unreachable ? null : best[n];
}

/** Greedy, valid only for the US denominations; used as a cross-check. */
function minCoinsGreedyUs(n: number): number {
  let count = 0;
  for (let i = US_COINS.length - 1; i >= 0; i--) {
    count += Math.trunc(n / US_COINS[i]);
    n %= US_COINS[i];
  }
  return count;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Small seeded PRNG (the stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a: number = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t: number = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

function main(): void {
  const testCases: number[][] = [
    [16, 3],
    [0, 0],
    [1, 1],
    [4, 4],
    [25, 1],
    [30, 2],
    [99, 9],       // 3 quarters + 2 dimes + 4 pennies
    [41, 4],       // 25 + 10 + 5 + 1
  ];

  let testNumber = 0;
  for (const testCase of testCases) {
    testNumber++;
    const result: number | null = minCoins(testCase[0]);
    check(testNumber, result !== null && result === testCase[1], `minCoins(${testCase[0]}) | Expected: ${testCase[1]}, Got: ${result}`);
  }

  // A system where greedy is wrong: 6 = 3 + 3 (2 coins), greedy gives 4 + 1 + 1 (3).
  testNumber++;
  let result: number | null = minCoins(6, [1, 3, 4]);
  check(testNumber, result !== null && result === 2, `coins (1, 3, 4), n=6 where greedy fails | Expected: 2, Got: ${result}`);

  testNumber++;
  result = minCoins(7, [2, 4]);
  check(testNumber, result === null, `unreachable amount | Expected: null, Got: ${result}`);

  testNumber++;
  const rng: () => number = mulberry32(5);
  const mismatches: number[] = [];
  for (let round = 0; round < 200; round++) {
    const n: number = nextInt(rng, 501);
    const dp: number | null = minCoins(n);
    if (dp === null || dp !== minCoinsGreedyUs(n)) {
      mismatches.push(n);
    }
  }
  check(testNumber, mismatches.length === 0, `DP matches greedy on 200 seeded random US amounts | Mismatches: [${mismatches.slice(0, Math.min(5, mismatches.length)).join(", ")}]`);

  testNumber++;
  try {
    minCoins(-1);
    check(testNumber, false, "n=-1 | Expected: IllegalArgumentException, Got: no exception");
  } catch (e: unknown) {
    check(testNumber, e instanceof IllegalArgumentError, "n=-1 raises IllegalArgumentException");
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
