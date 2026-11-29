/*
 * This problem was asked by Square.
 *
 * You are given a histogram consisting of rectangles of different heights.
 * These heights are represented in an input list, such that [1, 3, 2, 5]
 * corresponds to the following diagram:
 *
 *       x
 *       x
 *   x   x
 *   x x x
 * x x x x
 *
 * Determine the area of the largest rectangle that can be formed only from
 * the bars of the histogram. For the diagram above, for example, this would
 * be six, representing the 2 x 3 area at the bottom right
 */

export {};

/**
 * Monotonic stack. A rectangle's height is limited by its shortest bar, so for each bar consider the widest
 * rectangle in which that bar is the shortest: it stretches left and right until it meets a lower bar. Keep a
 * stack of (start position, height) with heights increasing. When a bar lower than the top arrives, the top's
 * rectangle cannot extend any further right: pop it, compute height x (current position - its start), and
 * let the new bar inherit the popped start (the new bar can extend left as far as the popped bar did). A
 * sentinel height of 0 at the end flushes the stack. Each bar is pushed and popped once.
 *
 * Heights must be non-negative numbers (an Error for a negative height or NaN).
 * An empty histogram has area 0. Heights are doubles (the Python version accepts ints and floats); integer
 * heights and areas are exact up to 2^53. The input array is not modified.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function largestRectangle(heights: readonly number[]): number {
  for (const h of heights) {
    if (h < 0 || Number.isNaN(h)) {
      throw new Error("heights must not be negative");
    }
  }
  const n = heights.length;
  let best = 0;
  const starts: number[] = new Array<number>(n + 1).fill(0); // leftmost index the bar extends to, heights increasing
  const stackHeights: number[] = new Array<number>(n + 1).fill(0);
  let size = 0;
  for (let position = 0; position <= n; position++) {
    const height = position < n ? heights[position] : 0; // the sentinel 0 flushes the stack
    let start = position;
    while (size > 0 && stackHeights[size - 1] >= height) {
      size--;
      start = starts[size];
      best = Math.max(best, stackHeights[size] * (position - start));
    }
    starts[size] = start;
    stackHeights[size] = height;
    size++;
  }
  return best;
}

/** Independent oracle: every choice of left and right bar, with the height of the lowest bar in between. */
function largestRectangleByBruteForce(heights: readonly number[]): number {
  let best = 0;
  for (let left = 0; left < heights.length; left++) {
    let lowest = heights[left];
    for (let right = left; right < heights.length; right++) {
      lowest = Math.min(lowest, heights[right]);
      best = Math.max(best, lowest * (right - left + 1));
    }
  }
  return best;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java double formatting: integral values print with one decimal (6 -> "6.0"). */
function fmtD(x: number): string {
  return Number.isInteger(x) ? x.toFixed(1) : String(x);
}

/** Java Arrays.toString for double[]. */
function fmtArr(xs: readonly number[]): string {
  return "[" + xs.map(fmtD).join(", ") + "]";
}

/** Seeded PRNG (the stream differs from Java's Random). */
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

function main(): void {
  const result = largestRectangle([1, 3, 2, 5]);
  check(1, result === 6, `prompt example: the 2 x 3 block at the bottom right | Expected: 6, Got: ${fmtD(result)}`);

  const inputs: number[][] = [
    [], [0], [5], [2, 2, 2], [1, 2, 3, 4, 5], [5, 4, 3, 2, 1],
    [2, 1, 5, 6, 2, 3], [6, 2, 5, 4, 5, 1, 6], [0, 0, 0], [3, 0, 3],
    [2.5, 2.5], [1, 1, 1, 1, 10],
  ];
  const expecteds: number[] = [0, 0, 5, 6, 9, 9, 10, 12, 0, 3, 5.0, 10];
  let number = 1;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const got = largestRectangle(inputs[i]);
    check(
      number,
      got === expecteds[i] && expecteds[i] === largestRectangleByBruteForce(inputs[i]),
      `heights=${fmtArr(inputs[i])} | Expected: ${fmtD(expecteds[i])}, Got: ${fmtD(got)}`,
    );
  }

  number++;
  try {
    largestRectangle([1, -2]);
    check(number, false, "negative height | Expected: Error");
  } catch (e: unknown) {
    check(number, e instanceof Error, "negative heights throw an Error");
  }

  number++;
  const rng = mulberry32(158);
  const bad: string[] = [];
  for (let round = 0; round < 2000; round++) {
    const heights: number[] = new Array<number>(nextInt(rng, 15)).fill(0);
    for (let i = 0; i < heights.length; i++) {
      heights[i] = nextInt(rng, 10);
    }
    if (largestRectangle(heights) !== largestRectangleByBruteForce(heights)) {
      bad.push(fmtArr(heights));
    }
  }
  check(number, bad.length === 0, `2000 seeded random histograms match the O(n^2) brute force | Bad: [${bad.slice(0, 2).join(", ")}]`);

  number++;
  const n = 200_000;
  const staircase: number[] = new Array<number>(n).fill(0);
  const wall: number[] = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    staircase[i] = i + 1;
    wall[i] = 7;
  }
  const half = Math.trunc(n / 2);
  check(number, largestRectangle(staircase) === half * (half + 1) && largestRectangle(wall) === 7.0 * n, `${n} bars in linear time (a staircase and a flat wall)`);

  number++;
  const original: number[] = [1, 3, 2, 5];
  largestRectangle(original);
  check(number, JSON.stringify(original) === JSON.stringify([1, 3, 2, 5]), "the input array is not modified");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
