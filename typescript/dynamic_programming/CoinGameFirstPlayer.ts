/*
 * This problem was asked by Square.
 *
 * In front of you is a row of N coins, with values v1, v1, ..., vn.
 *
 * You are asked to play the following game. You and an opponent take turns
 * choosing either the first or last coin from the row, removing it from the
 * row, and receiving the value of the coin.
 *
 * Write a program that returns the maximum amount of money you can win with
 * certainty, if you move first, assuming your opponent plays optimally
 */

export {};

/**
 * Work with the score *difference* (mover minus opponent). Let diff[i][j] be the best difference the player to
 * move can force on the coins i..j. Taking the left coin gains coins[i] and leaves the opponent the best
 * diff[i+1][j] on the rest, so the net is coins[i] - diff[i+1][j]; likewise for the right end:
 *
 * ```
 * diff[i][j] = max(coins[i] - diff[i+1][j], coins[j] - diff[i][j-1])
 * ```
 *
 * With total T and optimal difference D, the first player's amount is (T + D) / 2. Only one diagonal band of
 * the table is live at a time, so a single 1-D array is enough, filled by growing window length.
 *
 * Returns 0 for an empty row. Coin values are non-negative integers (Java used long; here every sum and
 * difference is assumed to stay below 2^53, so plain numbers are exact).
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(n)
 */
function maxGuaranteedAmount(coins: number[]): number {
  const n = coins.length;
  if (n === 0) {
    return 0;
  }

  let diff: number[] = coins.slice(); // windows of length 1: take the only coin
  for (let length = 2; length <= n; length++) {
    const next: number[] = new Array<number>(n - length + 1).fill(0);
    for (let i = 0; i < next.length; i++) {
      next[i] = Math.max(coins[i] - diff[i + 1], coins[i + length - 1] - diff[i]);
    }
    diff = next;
  }
  let total = 0;
  for (const c of coins) {
    total += c;
  }
  return Math.floor((total + diff[0]) / 2);
}

/** Independent oracle: plain recursive minimax over the actual game, tracking real scores. */
function maxGuaranteedAmountMinimax(coins: number[]): number {
  return best(coins, 0, coins.length - 1);
}

function best(coins: number[], i: number, j: number): number {
  if (i > j) {
    return 0;
  }
  let total = 0;
  for (let k = i; k <= j; k++) {
    total += coins[k];
  }
  // What the mover keeps = this window's total minus what the opponent then gets.
  return Math.max(total - best(coins, i + 1, j), total - best(coins, i, j - 1));
}

// --- Test Suite ---

/** Seeded PRNG (stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

function fmt(arr: number[]): string {
  return `[${arr.join(", ")}]`;
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const inputs: number[][] = [
    [1, 2, 3], // take 3, opponent takes 2, take 1
    [1, 2, 3, 4], // take 4; the opponent's best answer leaves 6 for me
    [5],
    [],
    [2, 2, 2, 2],
    [4, 4],
    [8, 15, 3, 7], // take 7, the opponent is forced into 8 or 3 and I take 15
    [1, 100, 1], // either end gives the opponent the 100, then I take the last 1
    [3, 9, 1, 2], // take 2: the opponent takes 3 or 1 and I take the 9
  ];
  const expecteds: number[] = [4, 6, 5, 0, 4, 4, 22, 2, 11];

  let testNumber = 0;
  for (let i = 0; i < inputs.length; i++) {
    testNumber++;
    const result = maxGuaranteedAmount(inputs[i]);
    check(testNumber, result === expecteds[i], `coins=${fmt(inputs[i])} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  testNumber++;
  const rng = mulberry32(40);
  let bad = 0;
  for (let round = 0; round < 400; round++) {
    const coins: number[] = new Array<number>(nextInt(rng, 11)).fill(0);
    for (let i = 0; i < coins.length; i++) {
      coins[i] = nextInt(rng, 21);
    }
    if (maxGuaranteedAmount(coins) !== maxGuaranteedAmountMinimax(coins)) {
      bad++;
    }
  }
  check(testNumber, bad === 0, `400 seeded random rows match the recursive minimax | Bad: ${bad}`);

  testNumber++;
  const coins = [1, 2, 3, 4, 5, 6];
  const mine = maxGuaranteedAmount(coins);
  const sum = coins.reduce((acc, c) => acc + c, 0);
  check(testNumber, mine >= sum - mine, `the first player never ends up behind | Got: ${mine} of ${sum}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
