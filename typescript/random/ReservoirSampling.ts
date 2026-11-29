/*
 * This problem was asked by Facebook.
 *
 * Given a stream of elements too large to store in memory, pick a random
 * element from the stream with uniform probability.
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

/** hasNext()/next() style stream, as in Java's Iterator. */
interface Stream<T> {
  hasNext(): boolean;
  next(): T;
}

/** Wraps an array as a Stream. */
function streamOf<T>(items: readonly T[]): Stream<T> {
  let index = 0;
  return {
    hasNext: (): boolean => index < items.length,
    next: (): T => {
      if (index >= items.length) {
        throw new Error("no such element");
      }
      return items[index++];
    },
  };
}

/**
 * Reservoir sampling (k=1): keep the first element as the current pick, then for each subsequent i-th
 * element (1-indexed), replace the pick with probability 1/i. This consumes the stream in a single pass and
 * never holds more than one element at a time.
 *
 * An empty stream returns null. A null rand means Math.random.
 *
 * Time Complexity: O(n), one pass over the stream
 * Space Complexity: O(1)
 */
function reservoirSample<T>(stream: Stream<T>, rand: (() => number) | null = null): T | null {
  const random: () => number = rand !== null ? rand : Math.random;
  let chosen: T | null = null;
  let i = 0;

  while (stream.hasNext()) {
    const item = stream.next();
    i++;
    if (nextInt(random, i) === 0) {   // probability 1/i (Python: randint(1, i) == 1)
      chosen = item;
    }
  }

  return chosen;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const rng = mulberry32(7);

  // Test 1: single-element stream always returns that element.
  let result: number | null = reservoirSample(streamOf([42]), rng);
  check(1, result !== null && result === 42, `Expected: 42, Got: ${result}`);

  // Test 2: empty stream returns null.
  result = reservoirSample(streamOf<number>([]), rng);
  check(2, result === null, `Expected: null, Got: ${result}`);

  // Test 3: uniformity check over many trials. Each of the 5 elements should be picked roughly 1/5 of the
  // time; allow generous slack since this is a randomized statistical test, not an exact one.
  const population = [0, 1, 2, 3, 4];
  const trials = 20_000;
  const counts: number[] = new Array<number>(population.length).fill(0);
  for (let t = 0; t < trials; t++) {
    const picked = reservoirSample(streamOf(population), rng) as number;
    counts[picked]++;
  }
  const expectedShare = trials / population.length;
  let withinTolerance = true;
  for (const count of counts) {
    withinTolerance = withinTolerance && Math.abs(count - expectedShare) / expectedShare < 0.15;
  }
  check(3, withinTolerance, `Counts: [${counts.join(", ")}] | Expected each near: ${expectedShare.toFixed(0)}`);

  // Test 4: works with a true one-pass generator (not just a list iterator): elements are produced on
  // demand and never stored.
  let nextValue = 0;
  const generator: Stream<number> = {
    hasNext: (): boolean => nextValue < 1000,
    next: (): number => {
      if (nextValue >= 1000) {
        throw new Error("no such element");
      }
      return nextValue++;
    },
  };
  result = reservoirSample(generator, rng);
  const inRange = result !== null && 0 <= result && result < 1000;
  check(4, inRange, `Got: ${result} (expected in [0, 1000))`);

  // Extra: the default (Math.random) generator also returns a member of the stream.
  const fromDefault = reservoirSample(streamOf(population));
  check(5, fromDefault !== null && population.includes(fromDefault), `default generator returns a stream element | Got: ${fromDefault}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
