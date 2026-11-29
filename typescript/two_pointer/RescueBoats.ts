/*
 * This problem was asked by Glassdoor.
 *
 * An imminent hurricane threatens the coastal town of Codeville. If at most
 * two people can fit in a rescue boat, and the maximum weight limit for a
 * given boat is k, determine how many boats will be needed to save everyone.
 *
 * For example, given a population with weights [100, 200, 150, 80] and a boat
 * limit of 200, the smallest number of boats required will be three.
 */

export {};

/**
 * Greedy with two pointers on the sorted weights. The heaviest remaining person needs a boat anyway; the best
 * partner to offer is the lightest remaining person. If even that pair is over the limit, nobody else fits
 * with this person either (everyone else is heavier than the lightest), so the heaviest goes alone. If the
 * pair fits, taking it wastes nothing: any other partner for the heaviest would be at least as heavy as the
 * lightest, and pairing the lightest with someone else could not leave the remaining people any better off.
 * So: boats += 1 each step, the heavy pointer always moves in, and the light pointer moves in too when the
 * pair fits.
 *
 * Throws an Error (Java: IllegalArgumentException) if a weight is negative or exceeds the limit (that person
 * can never be carried), or the limit is not positive while people are waiting. The input array is not
 * modified. (Sums of two 32-bit ints stay far below 2^53, so plain numbers are exact.)
 *
 * Time Complexity: O(n log n) for the sort
 * Space Complexity: O(n) for the sorted copy
 */
function minBoats(weights: number[], limit: number): number {
  for (const w of weights) {
    if (w < 0) {
      throw new Error("weights must not be negative");
    }
  }
  if (weights.length > 0) {
    const max = Math.max(...weights);
    if (limit <= 0 || max > limit) {
      throw new Error("someone is too heavy for any boat");
    }
  }

  const ordered = weights.slice().sort((p, q) => p - q);
  let light = 0;
  let heavy = ordered.length - 1;
  let boats = 0;
  while (light <= heavy) {
    if (light < heavy && ordered[light] + ordered[heavy] <= limit) {
      light++;
    }
    heavy--;
    boats++;
  }
  return boats;
}

/** Independent oracle: bitmask DP over every group of people, for small populations. */
function minBoatsBySubsets(weights: number[], limit: number): number {
  const n = weights.length;
  const best: number[] = new Array<number>(1 << n).fill(n);
  best[0] = 0;
  for (let mask = 1; mask < 1 << n; mask++) {
    const first = 31 - Math.clz32(mask & -mask); // numberOfTrailingZeros
    const rest = mask & ~(1 << first);
    best[mask] = best[rest] + 1; // the first person rides alone
    for (let j = first + 1; j < n; j++) {
      if (((rest >> j) & 1) === 1 && weights[first] + weights[j] <= limit) {
        best[mask] = Math.min(best[mask], best[rest & ~(1 << j)] + 1);
      }
    }
  }
  return best[(1 << n) - 1];
}

// --- Test Suite ---

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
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

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function fmt(a: number[]): string {
  return `[${a.join(", ")}]`;
}

function main(): void {
  let result = minBoats([100, 200, 150, 80], 200);
  check(1, result === 3, `prompt example | Expected: 3, Got: ${result}`);

  const weightLists: number[][] = [[], [50], [100, 100], [100, 101], [60, 60, 60], [10, 10, 10, 10], [1, 2, 3, 4, 5], [3, 5, 3, 4], [0, 0, 0], [5, 5, 5, 5]];
  const limits: number[] = [100, 100, 200, 200, 100, 100, 5, 5, 1, 10];
  const expecteds: number[] = [0, 1, 1, 2, 3, 2, 3, 4, 2, 2];
  // notes: [60,60,60] no two fit together; [10,10,10,10] at most TWO per boat however light;
  // [1,2,3,4,5] is (1,4), (2,3), (5)
  let testNumber = 1;
  for (let i = 0; i < weightLists.length; i++) {
    testNumber++;
    result = minBoats(weightLists[i], limits[i]);
    check(testNumber, result === expecteds[i], `weights=${fmt(weightLists[i])}, limit=${limits[i]} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  testNumber++;
  const errors: string[] = [];
  const badWeights: number[][] = [[300], [5, -1], [5]];
  const badLimits: number[] = [200, 10, 0];
  for (let i = 0; i < badWeights.length; i++) {
    try {
      minBoats(badWeights[i], badLimits[i]);
      errors.push(`${fmt(badWeights[i])}, ${badLimits[i]}`);
    } catch (e: unknown) {
      if (!(e instanceof Error)) {
        errors.push(`${fmt(badWeights[i])}, ${badLimits[i]}`);
      }
      // expected
    }
  }
  check(testNumber, errors.length === 0, `too-heavy, negative and zero-limit cases raise IllegalArgumentException | Accepted: [${errors.join(", ")}]`);

  testNumber++;
  const original = [100, 200, 150, 80];
  minBoats(original, 200);
  check(testNumber, fmt(original) === fmt([100, 200, 150, 80]), "the input array is not reordered");

  testNumber++;
  const rng = mulberry32(111);
  const bad: string[] = [];
  for (let round = 0; round < 1500; round++) {
    const limit = nextInt(rng, 15) + 1;
    const weights: number[] = new Array<number>(nextInt(rng, 11)).fill(0);
    for (let i = 0; i < weights.length; i++) {
      weights[i] = nextInt(rng, limit + 1);
    }
    if (minBoats(weights, limit) !== minBoatsBySubsets(weights, limit)) {
      bad.push(`${fmt(weights)}, ${limit}`);
    }
  }
  check(testNumber, bad.length === 0, `1500 seeded random populations match the exhaustive subset DP | Bad: [${bad.slice(0, 2).join(", ")}]`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
