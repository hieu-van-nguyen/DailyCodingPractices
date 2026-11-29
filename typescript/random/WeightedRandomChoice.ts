/*
 * This problem was asked by Triplebyte.
 *
 * You are given n numbers as well as n probabilities that sum up to 1.
 * Write a function to generate one of the numbers with its corresponding
 * probability.
 *
 * For example, given the numbers [1, 2, 3, 4] and probabilities
 * [0.1, 0.5, 0.2, 0.2], your function should return 1 10% of the time, 2
 * 50% of the time, and 3 and 4 20% of the time.
 *
 * You can generate random numbers between 0 and 1 uniformly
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

/**
 * Builds the cumulative distribution once, so each draw is a binary search: with probabilities
 * [0.1, 0.5, 0.2, 0.2] the cumulative sums are [0.1, 0.6, 0.8, 1.0], and a uniform draw u in [0, 1) belongs to
 * the first bucket whose cumulative sum is greater than u.
 *
 * Boundary rule: an upper-bound search (Python's bisect_right) means a draw landing exactly on a cumulative
 * value belongs to the NEXT bucket, so each bucket is the half-open interval [previous_sum, sum). That matches
 * the uniform generator's own [0, 1) range and gives every bucket exactly its probability. The final index is
 * clamped in case floating-point error leaves the last cumulative sum a hair below 1.0.
 *
 * `uniform` is injectable so tests can supply exact draws (default Math.random).
 *
 * Throws an Error if the lengths differ (or are empty), a probability is negative,
 * or the probabilities don't sum to 1 (within 1e-9).
 *
 * Time Complexity: O(n) to build, O(log n) per draw
 * Space Complexity: O(n)
 */
function makeWeightedChooser<T>(
  numbers: readonly T[],
  probabilities: readonly number[],
  uniform: () => number = Math.random,
): () => T {
  if (numbers.length !== probabilities.length || numbers.length === 0) {
    throw new Error("numbers and probabilities must be non-empty and the same length");
  }
  let total = 0.0;
  for (const p of probabilities) {
    if (p < 0) {
      throw new Error("probabilities must be non-negative");
    }
    total += p;
  }
  if (Math.abs(total - 1.0) > 1e-9) {
    throw new Error("probabilities must sum to 1");
  }

  const cumulative: number[] = new Array<number>(probabilities.length);
  let running = 0.0;
  for (let i = 0; i < probabilities.length; i++) {
    running += probabilities[i];
    cumulative[i] = running;
  }
  const values: T[] = [...numbers];
  const last = values.length - 1;

  return (): T => {
    const u = uniform();
    let lo = 0;
    let hi = cumulative.length;
    while (lo < hi) {                       // first index whose cumulative sum is greater than u
      const mid = (lo + hi) >>> 1;
      if (cumulative[mid] > u) {
        hi = mid;
      } else {
        lo = mid + 1;
      }
    }
    return values[Math.min(lo, last)];
  };
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function draws(...values: number[]): () => number {
  let position = 0;
  return (): number => values[position++];
}

function fmt(values: readonly (number | string)[]): string {
  return `[${values.join(", ")}]`;
}

function sameList(a: readonly (number | string)[], b: readonly (number | string)[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function main(): void {
  const numbers = [1, 2, 3, 4];
  const probabilities = [0.1, 0.5, 0.2, 0.2];

  // Exact bucket edges: [0, .1)->1, [.1, .6)->2, [.6, .8)->3, [.8, 1)->4.
  const edgeDraws = [0.0, 0.05, 0.0999, 0.1, 0.3, 0.5999, 0.6, 0.7, 0.8, 0.95, 0.999999];
  const expected = [1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 4];
  const choose = makeWeightedChooser(numbers, probabilities, draws(...edgeDraws));
  const got: number[] = [];
  for (let i = 0; i < edgeDraws.length; i++) {
    got.push(choose());
  }
  check(1, sameList(got, expected), `bucket edges incl. exact 0.1 -> 2 | Expected: ${fmt(expected)}, Got: ${fmt(got)}`);

  // Floating point: 0.1 + 0.2 + 0.7 may sum to slightly off 1.0; a draw just under 1 must still land in the
  // last bucket, not overflow.
  const sloppy = makeWeightedChooser(["a", "b", "c"], [0.1, 0.2, 0.7], () => 0.9999999999999999);
  check(2, sloppy() === "c", "draw just below 1.0 resolves to the last bucket");

  const single = makeWeightedChooser(["only"], [1.0], () => 0.5);
  check(3, single() === "only", "single outcome");

  const zeroWeight = makeWeightedChooser(["x", "y", "z"], [0.5, 0.0, 0.5], draws(0.0, 0.49, 0.5, 0.99));
  const zeroGot: string[] = [];
  for (let i = 0; i < 4; i++) {
    zeroGot.push(zeroWeight());
  }
  check(4, sameList(zeroGot, ["x", "x", "z", "z"]), `zero-probability outcome is never chosen | Got: ${fmt(zeroGot)}`);

  const badNames = ["lengths differ", "does not sum to 1", "negative probability", "empty"];
  const badCalls: (() => void)[] = [
    () => { makeWeightedChooser([1, 2], [1.0]); },
    () => { makeWeightedChooser([1, 2], [0.5, 0.6]); },
    () => { makeWeightedChooser([1, 2], [1.5, -0.5]); },
    () => { makeWeightedChooser([], []); },
  ];
  let number = 4;
  for (let i = 0; i < badCalls.length; i++) {
    number++;
    let threw = false;
    try {
      badCalls[i]();
    } catch (e: unknown) {
      threw = e instanceof Error;
    }
    check(number, threw, `${badNames[i]} raises Error`);
  }

  // Live-random sanity with a seeded generator: only hard invariants (every result is one of the numbers,
  // and all four appear) -- no frequency assertions.
  number++;
  const rng = mulberry32(99);
  const live = makeWeightedChooser(numbers, probabilities, rng);
  const results = new Set<number>();
  for (let i = 0; i < 2000; i++) {
    results.add(live());
  }
  check(number, results.size === numbers.length && numbers.every((v) => results.has(v)),
    "seeded live draws only produce the given numbers, all of them appear");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
