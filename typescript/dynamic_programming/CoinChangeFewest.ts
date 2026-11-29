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

export {};

const INT_MAX = 2147483647;

/**
 * Classic unbounded-coin DP. best[a] is the fewest coins that sum to a: best[0] = 0 and
 * best[a] = 1 + min(best[a - c]) over coins c <= a with best[a - c] defined. Amounts that no combination
 * reaches stay unreachable (-1 internally). A greedy "largest coin first" is NOT enough in general (coins
 * [1, 3, 4] and amount 6 needs 3 + 3, not 4 + 1 + 1), so the table is used. Returns null when the amount
 * cannot be made (for [5, 8] and 12, say).
 *
 * coins must be positive integers (duplicates are harmless); the amount a non-negative integer, otherwise
 * an Error is thrown. Amount 0 needs 0 coins. (Python's checks for floats, strings and booleans
 * are unexpressible here: the parameter types already rule them out.)
 *
 * Time Complexity: O(amount * number of coins)
 * Space Complexity: O(amount)
 */
function fewestCoins(coins: number[], amount: number): number | null {
  if (amount < 0) {
    throw new Error("amount must be a non-negative integer");
  }
  const denominations = [...new Set(coins)].sort((x, y) => x - y);
  for (const c of denominations) {
    if (c <= 0) {
      throw new Error("coin denominations must be positive integers");
    }
  }
  const best: number[] = new Array<number>(amount + 1).fill(-1);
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
function fewestCoinsByBfs(coins: number[], amount: number): number | null {
  const seen = new Set<number>();
  seen.add(0);
  // queue with a head index (no shift()); totals stay below 2^53 so number is exact (Java used long)
  const queue: [number, number][] = [[0, 0]];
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
  let result = fewestCoins([1, 5, 10], 56);
  check(1, result === 7, `prompt example 1: 56 with [1, 5, 10] | Expected: 7, Got: ${result}`);

  result = fewestCoins([5, 8], 15);
  check(2, result === 3, `prompt example 2: 15 with [5, 8] | Expected: 3, Got: ${result}`);

  const coinSets: number[][] = [
    [1, 5, 10], [5, 8], [5, 8], [2], [2], [1], [1, 3, 4], [3, 4, 1], [186, 419, 83, 408], [5, 8], [7, 7, 7], [], [],
  ];
  const amounts: number[] = [0, 12, 16, 3, 4, 7, 6, 6, 6249, 1, 21, 0, 5];
  const expecteds: (number | null)[] = [0, null, 2, null, 2, 7, 2, 2, 20, null, 3, 0, null];
  let testNumber = 2;
  for (let i = 0; i < coinSets.length; i++) {
    testNumber++;
    const got = fewestCoins(coinSets[i], amounts[i]);
    check(
      testNumber,
      got === expecteds[i] && got === fewestCoinsByBfs(coinSets[i], amounts[i]),
      `coins ${fmt(coinSets[i])}, amount ${amounts[i]} | Expected: ${expecteds[i]}, Got: ${got}`,
    );
  }

  testNumber++;
  // Python also feeds floats, strings and booleans here; those cannot be expressed with number[]/number types.
  const invalid: [number[], number][] = [[[1, 2], -1], [[0, 1], 3], [[-2, 1], 3]];
  const accepted: string[] = [];
  for (const input of invalid) {
    try {
      fewestCoins(input[0], input[1]);
      accepted.push(`${fmt(input[0])}/${input[1]}`);
    } catch (e: unknown) {
      // expected
    }
  }
  check(testNumber, accepted.length === 0, `negative amounts and non-positive coins raise Error | Accepted: [${accepted.join(", ")}]`);

  testNumber++;
  const rng = mulberry32(188);
  let bad = 0;
  let impossible = 0;
  for (let round = 0; round < 1500; round++) {
    const coins: number[] = new Array<number>(nextInt(rng, 5)).fill(0);
    for (let i = 0; i < coins.length; i++) {
      coins[i] = 1 + nextInt(rng, 12);
    }
    const amount = nextInt(rng, 61);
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
    `1500 seeded random cases (${impossible} impossible) match breadth-first search | Bad: ${bad}`,
  );

  testNumber++;
  check(
    testNumber,
    fewestCoins([1, 5, 10, 25, 50, 100], 100000) === 1000 && fewestCoins([2, 4], 99999) === null,
    "amounts of 100000 run in O(amount * coins)",
  );

  testNumber++;
  // A coin as large as Integer.MAX_VALUE (2^31 - 1) must neither overflow nor be wrongly used.
  check(
    testNumber,
    fewestCoins([INT_MAX], 10) === null &&
      fewestCoins([INT_MAX, 3], 9) === 3 &&
      fewestCoinsByBfs([INT_MAX, 3], 9) === 3,
    "extreme coin values (Integer.MAX_VALUE) are handled without overflow",
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
