/*
 * This problem was asked by Google.
 *
 * Given an integer n and a list of integers l, write a function that
 * randomly generates a number from 0 to n-1 that isn't in l (uniform).
 */

export {};

/** Seeded PRNG (mulberry32) returning floats in [0, 1). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Uniform integer in [0, n) from a [0, 1) generator. */
function nextInt(rand: () => number, n: number): number {
  return Math.floor(rand() * n);
}

/**
 * Rejection sampling: draw uniformly from [0, n - 1] and retry whenever the draw lands in the excluded set.
 * Every allowed value has equal probability of being accepted on each try, so the conditional distribution
 * over accepted draws is exactly uniform over the allowed values.
 *
 * Requires at least one value in [0, n - 1] to not be excluded, or the retry loop would never terminate.
 * As in the Python version the check is on the number of distinct excluded values: if it is at least n,
 * an Error is thrown (even if some excluded values lie outside [0, n - 1]).
 * `randFn` (optional) replaces the default uniform draw, for deterministic tests.
 *
 * Time Complexity: O(1) expected (amortized over the n / (n - |excluded|) expected tries), after an
 * O(|excluded|) set conversion
 * Space Complexity: O(|excluded|)
 */
function randExcluding(n: number, excluded: Iterable<number>, randFn: (() => number) | null = null): number {
  const excludedSet = new Set<number>(excluded);
  if (excludedSet.size >= n) {
    throw new Error("every value in [0, n - 1] is excluded; no valid draw exists");
  }

  const draw: () => number = randFn !== null ? randFn : () => Math.floor(Math.random() * n);

  while (true) {
    const candidate = draw();
    if (!excludedSet.has(candidate)) {
      return candidate;
    }
  }
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** A supplier replaying the given values in order (throws once they run out). */
function sequence(...values: number[]): () => number {
  let position = 0;
  return (): number => {
    if (position >= values.length) {
      throw new Error("no more values");
    }
    return values[position++];
  };
}

function main(): void {
  // Deterministic trace: the fixture must START with an excluded value so the rejection/retry branch is
  // actually exercised.
  const result1 = randExcluding(5, [2, 4], sequence(2, 4, 1));
  check(1, result1 === 1, `Rejects 2, 4, then accepts 1 | Expected: 1, Got: ${result1}`);

  // No rejection needed.
  const result2 = randExcluding(5, [0, 1], sequence(3));
  check(2, result2 === 3, `No rejection needed | Expected: 3, Got: ${result2}`);

  // Live-random path: only assert hard invariants -- range, never in the excluded list, and every allowed
  // value eventually appears (the latter with a seeded generator).
  const excluded = [1, 3];
  let inRange = true;
  let neverExcluded = true;
  for (let i = 0; i < 2000; i++) {
    const v = randExcluding(5, excluded);
    inRange = inRange && 0 <= v && v < 5;
    neverExcluded = neverExcluded && !excluded.includes(v);
  }
  const rand = mulberry32(2024);
  const results = new Set<number>();
  for (let i = 0; i < 2000; i++) {
    results.add(randExcluding(5, excluded, () => nextInt(rand, 5)));
  }
  const sortedResults = [...results].sort((a, b) => a - b);
  check(3, inRange, "All results within [0, n-1]");
  check(4, neverExcluded, "No result is ever in the excluded list");
  check(5, JSON.stringify(sortedResults) === JSON.stringify([0, 2, 4]),
    `All allowed values appeared at least once | Got: [${sortedResults.join(", ")}]`);

  // Every value excluded -> no valid draw exists, should raise.
  let raised = false;
  try {
    randExcluding(3, [0, 1, 2]);
  } catch (e: unknown) {
    raised = e instanceof Error;
  }
  check(6, raised, "All values excluded raises Error");

  // Extra: duplicates in the list count once; n <= 0 has no valid draw either.
  const duplicatesOk = randExcluding(3, [0, 0, 0, 1, 1], sequence(0, 1, 2)) === 2;
  let zeroRaises = false;
  try {
    randExcluding(0, []);
  } catch (e: unknown) {
    zeroRaises = e instanceof Error;
  }
  check(7, duplicatesOk && zeroRaises, "duplicate excluded values count once; n = 0 raises Error");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
