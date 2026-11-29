/*
 * This problem was asked by Spotify.
 *
 * You are the technical director of WSPT radio, serving listeners nationwide.
 * For simplicity's sake we can consider each listener to live along a
 * horizontal line stretching from 0 (west) to 1000 (east).
 *
 * Given a list of N listeners, and a list of M radio towers, each placed at
 * various locations along this line, determine what the minimum broadcast
 * range would have to be in order for each listener's home to be covered.
 *
 * For example, suppose listeners = [1, 5, 11, 20], and towers = [4, 8, 15]. In
 * this case the minimum range would be 5, since that would be required for
 * the tower at position 15 to reach the listener at position 20
 */

export {};

// Java used long for integer positions; every value here is at most ~1e9, so plain numbers are exact (< 2^53).

/**
 * Every tower has the same range R, so a listener is covered exactly when their NEAREST tower is within R.
 * The smallest R that covers everyone is therefore the largest "distance to the nearest tower" over all
 * listeners. Sort the towers once; for each listener a binary search finds the two towers on either side of
 * them (the nearest tower must be one of those two).
 *
 * No listeners need no range (0). Listeners with no towers at all cannot be covered by any range:
 * Error. The inputs are not modified. Positions may be integers (this function)
 * or doubles (see {@link minimumRangeDouble}); the 0..1000 limit in the prompt is not
 * enforced.
 *
 * Time Complexity: O((N + M) log M)
 * Space Complexity: O(M)
 */
function minimumRange(listeners: number[], towers: number[]): number {
  if (listeners.length === 0) {
    return 0;
  }
  if (towers.length === 0) {
    throw new Error("there are no towers to cover the listeners");
  }
  const ordered = towers.slice().sort((a, b) => a - b);
  let farthest = 0;
  for (const listener of listeners) {
    const index = bisectLeft(ordered, listener);
    let nearest = Number.POSITIVE_INFINITY;
    for (let j = index - 1; j <= index; j++) {
      if (0 <= j && j < ordered.length) {
        nearest = Math.min(nearest, Math.abs(listener - ordered[j]));
      }
    }
    farthest = Math.max(farthest, nearest);
  }
  return farthest;
}

/** Same algorithm for floating-point positions (Java's double[] overload of minimumRange). */
function minimumRangeDouble(listeners: number[], towers: number[]): number {
  if (listeners.length === 0) {
    return 0;
  }
  if (towers.length === 0) {
    throw new Error("there are no towers to cover the listeners");
  }
  const ordered = towers.slice().sort((a, b) => a - b);
  let farthest = 0;
  for (const listener of listeners) {
    let low = 0;
    let high = ordered.length;
    while (low < high) {
      const mid = low + Math.trunc((high - low) / 2);
      if (ordered[mid] < listener) {
        low = mid + 1;
      } else {
        high = mid;
      }
    }
    let nearest = Number.POSITIVE_INFINITY;
    for (let j = low - 1; j <= low; j++) {
      if (0 <= j && j < ordered.length) {
        nearest = Math.min(nearest, Math.abs(listener - ordered[j]));
      }
    }
    farthest = Math.max(farthest, nearest);
  }
  return farthest;
}

/** Index of the first element of the sorted array that is not less than value (the array length if none). */
function bisectLeft(ordered: number[], value: number): number {
  let low = 0;
  let high = ordered.length;
  while (low < high) {
    const mid = low + Math.trunc((high - low) / 2);
    if (ordered[mid] < value) {
      low = mid + 1;
    } else {
      high = mid;
    }
  }
  return low;
}

/**
 * Independent oracle: binary search on the range itself. "Everyone is covered with range R" is false for
 * small R and true for large R, so find the smallest integer R for which it is true. (Integer positions
 * only; the towers must not be empty unless there are no listeners.)
 */
function minimumRangeBySearchOnAnswer(listeners: number[], towers: number[]): number {
  if (listeners.length === 0) {
    return 0;
  }
  let maxPosition = Number.NEGATIVE_INFINITY;
  let minPosition = Number.POSITIVE_INFINITY;
  for (const v of listeners) {
    maxPosition = Math.max(maxPosition, v);
    minPosition = Math.min(minPosition, v);
  }
  for (const v of towers) {
    maxPosition = Math.max(maxPosition, v);
    minPosition = Math.min(minPosition, v);
  }
  let low = 0;
  let high = maxPosition - minPosition;
  while (low < high) {
    const mid = low + Math.trunc((high - low) / 2);
    if (covered(listeners, towers, mid)) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  return low;
}

function covered(listeners: number[], towers: number[], radius: number): boolean {
  for (const listener of listeners) {
    let any = false;
    for (const tower of towers) {
      if (Math.abs(listener - tower) <= radius) {
        any = true;
        break;
      }
    }
    if (!any) {
      return false;
    }
  }
  return true;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Small seeded PRNG returning a float in [0, 1) (the stream differs from Java's Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Uniform int in [0, n). */
function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

/** Java-style list text: [1, 2, 3]. */
function fmt(values: number[]): string {
  return `[${values.join(", ")}]`;
}

/** Java-style double text: integral values print with one decimal (1.0). */
function fmtDouble(x: number): string {
  return Number.isInteger(x) ? x.toFixed(1) : String(x);
}

function sameArray(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function main(): void {
  const result = minimumRange([1, 5, 11, 20], [4, 8, 15]);
  check(1, result === 5, `prompt example: the listener at 20 is 5 from the tower at 15 | Expected: 5, Got: ${result}`);

  const inputs: number[][][] = [
    [[], [4]],
    [[7], [7]],
    [[7], [3, 100]],
    [[0, 1000], [500]],
    [[10], [4, 12]],
    [[1, 2, 3], [2]],
    [[5, 5, 5], [1, 9]],
    [[0, 10, 20, 30], [0, 10, 20, 30]],
  ];
  const expecteds = [0, 0, 4, 500, 2, 1, 4, 0];
  let testNumber = 1;
  for (let i = 0; i < inputs.length; i++) {
    testNumber++;
    const r = minimumRange(inputs[i][0], inputs[i][1]);
    check(
      testNumber,
      r === expecteds[i],
      `listeners=${fmt(inputs[i][0])}, towers=${fmt(inputs[i][1])} | Expected: ${expecteds[i]}, Got: ${r}`,
    );
  }

  testNumber++;
  const floatListeners = [2.5];
  const floatTowers = [1, 4];
  const floatResult = minimumRangeDouble(floatListeners, floatTowers);
  check(
    testNumber,
    floatResult === 1.5,
    `listeners=${fmt(floatListeners.map(fmtDouble) as unknown as number[])}, towers=${fmt(floatTowers.map(fmtDouble) as unknown as number[])} (floating-point positions) | Expected: 1.5, Got: ${fmtDouble(floatResult)}`,
  );

  testNumber++;
  let threw: boolean;
  try {
    minimumRange([1, 2], []);
    threw = false;
  } catch (e: unknown) {
    threw = e instanceof Error;
  }
  check(testNumber, threw, "listeners but no towers throws an Error (IllegalArgumentException in Java)");

  testNumber++;
  const listeners = [11, 1, 20, 5];
  const towers = [15, 4, 8];
  minimumRange(listeners, towers);
  check(
    testNumber,
    sameArray(listeners, [11, 1, 20, 5]) && sameArray(towers, [15, 4, 8]),
    "the input arrays are not reordered",
  );

  testNumber++;
  const rng = mulberry32(127);
  let bad = 0;
  for (let round = 0; round < 1000; round++) {
    const ls: number[] = new Array<number>(nextInt(rng, 13));
    for (let i = 0; i < ls.length; i++) {
      ls[i] = nextInt(rng, 1001);
    }
    const ts: number[] = new Array<number>(1 + nextInt(rng, 6));
    for (let i = 0; i < ts.length; i++) {
      ts[i] = nextInt(rng, 1001);
    }
    let brute = 0;
    for (const l of ls) {
      let nearest = Number.POSITIVE_INFINITY;
      for (const t of ts) {
        nearest = Math.min(nearest, Math.abs(l - t));
      }
      brute = Math.max(brute, nearest);
    }
    const r = minimumRange(ls, ts);
    if (r !== brute || r !== minimumRangeBySearchOnAnswer(ls, ts)) {
      bad++;
    }
  }
  check(
    testNumber,
    bad === 0,
    `1000 seeded random layouts match both the brute-force nearest tower and a binary search on the range | Bad: ${bad}`,
  );

  testNumber++;
  const bigListeners: number[] = new Array<number>(100_000);
  for (let i = 0; i < bigListeners.length; i++) {
    bigListeners[i] = nextInt(rng, 1_000_000_001);
  }
  const bigTowers: number[] = new Array<number>(50_000);
  for (let i = 0; i < bigTowers.length; i++) {
    bigTowers[i] = nextInt(rng, 1_000_000_001);
  }
  const bigResult = minimumRange(bigListeners, bigTowers);
  // Every listener must be covered by the returned range, and some listener must need exactly it.
  const sortedTowers = bigTowers.slice().sort((a, b) => a - b);
  let maxDistance = 0;
  let needingExactly = 0;
  const distances: number[] = new Array<number>(bigListeners.length);
  for (let i = 0; i < bigListeners.length; i++) {
    const at = bisectLeft(sortedTowers, bigListeners[i]);
    const below = Math.abs(bigListeners[i] - sortedTowers[Math.max(0, at - 1)]);
    const above = Math.abs(bigListeners[i] - sortedTowers[Math.min(sortedTowers.length - 1, at)]);
    distances[i] = Math.min(below, above);
    maxDistance = Math.max(maxDistance, distances[i]);
  }
  for (const d of distances) {
    if (d === bigResult) {
      needingExactly++;
    }
  }
  check(
    testNumber,
    bigResult === maxDistance && needingExactly >= 1,
    `100000 listeners and 50000 towers (range ${bigResult})`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
