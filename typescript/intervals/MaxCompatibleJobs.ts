/*
 * This problem was asked by Microsoft.
 *
 * You are given a list of jobs to be done, where each job is represented by a start time and end time. Two jobs are compatible if they don't overlap. Find the largest subset of compatible jobs.
 *
 * For example, given the following jobs (there is no guarantee that jobs will be sorted):
 *
 * [(0, 6),
 * (1, 4),
 * (3, 5),
 * (3, 8),
 * (4, 7),
 * (5, 9),
 * (6, 10),
 * (8, 11)]
 *
 * (In TypeScript: a number[][] [[0, 6], [1, 4], [3, 5], [3, 8], [4, 7], [5, 9], [6, 10], [8, 11]], one [start, end]
 * pair per job.)
 *
 * Return:
 *
 * [(1, 4),
 * (4, 7),
 * (8, 11)]
 */

export {};

// Java used long; every time value here stays far below 2^53, so `number` is exact.

/**
 * Activity selection, solved greedily: always take the job that FINISHES first among those compatible with
 * what has been chosen, because that leaves the most room for the rest (an exchange argument: replacing the
 * first job of any optimal schedule by the earliest-finishing one never makes it worse).
 * 1. Sort jobs by end time (ties by start time).
 * 2. Scan; take a job if it starts at or after the end of the last job taken.
 *
 * Jobs that merely touch (one ends at 4, the next starts at 4) do not overlap, so they are compatible:
 * (1, 4) and (4, 7) both fit, as in the prompt. The result is listed in time order. A job with start after end
 * throws an Error (Python: ValueError). Several optimal subsets can exist; this returns the
 * one the greedy rule gives (for the prompt it is exactly the prompt's). The input is not modified.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
function maxCompatibleJobs(jobs: number[][]): number[][] {
  for (const job of jobs) {
    if (job.length !== 2) {
      throw new Error("a job must be a [start, end] pair");
    }
    if ((job[0] as number) > (job[1] as number)) {
      throw new Error(`job (${job[0]}, ${job[1]}) ends before it starts`);
    }
  }
  const sorted = [...jobs].sort((a, b) => (a[1] as number) - (b[1] as number) || (a[0] as number) - (b[0] as number));
  const chosen: number[][] = [];
  let haveLast = false;
  let lastEnd = 0;
  for (const job of sorted) {
    if (!haveLast || (job[0] as number) >= lastEnd) {
      chosen.push([job[0] as number, job[1] as number]);
      lastEnd = job[1] as number;
      haveLast = true;
    }
  }
  return chosen;
}

/**
 * Independent oracle: sort by start and take the best of 'skip this job' and 'take it, then continue from the
 * next job that starts after it ends' (memoised on the position and the last job taken).
 */
function maxCompatibleCountByDp(jobs: number[][]): number {
  const ordered = [...jobs].sort((a, b) => (a[0] as number) - (b[0] as number) || (a[1] as number) - (b[1] as number));
  const memo: Int32Array[] = [];
  for (let i = 0; i <= ordered.length; i++) {
    memo.push(new Int32Array(ordered.length + 1).fill(-1));
  }
  return best(ordered, 0, -1, memo);
}

/** Best count from jobs[index..] when the last job taken is `last` (-1 for none, i.e. free from -inf). */
function best(ordered: number[][], index: number, last: number, memo: Int32Array[]): number {
  if (index === ordered.length) {
    return 0;
  }
  const row = memo[index] as Int32Array;
  if ((row[last + 1] as number) >= 0) {
    return row[last + 1] as number;
  }
  let result = best(ordered, index + 1, last, memo);
  if (last < 0 || ((ordered[index] as number[])[0] as number) >= ((ordered[last] as number[])[1] as number)) {
    result = Math.max(result, 1 + best(ordered, index + 1, index, memo));
  }
  row[last + 1] = result;
  return result;
}

/** True if no two of the jobs overlap (touching is fine). */
function areCompatible(jobs: number[][]): boolean {
  const ordered = [...jobs].sort((a, b) => (a[0] as number) - (b[0] as number) || (a[1] as number) - (b[1] as number));
  for (let i = 0; i + 1 < ordered.length; i++) {
    if (((ordered[i] as number[])[1] as number) > ((ordered[i + 1] as number[])[0] as number)) {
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

/** Seeded PRNG in [0, 1) (the stream differs from Java's Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function show(jobs: number[][]): string {
  return `[${jobs.map((j) => `[${j.join(", ")}]`).join(", ")}]`;
}

function deepEquals(a: number[][], b: number[][]): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function main(): void {
  const jobs: number[][] = [[0, 6], [1, 4], [3, 5], [3, 8], [4, 7], [5, 9], [6, 10], [8, 11]];
  let result = maxCompatibleJobs(jobs);
  check(1, deepEquals(result, [[1, 4], [4, 7], [8, 11]]), `prompt example | Got: ${show(result)}`);

  const rng = mulberry32(5);
  const shuffled = [...jobs];
  for (let i = shuffled.length - 1; i > 0; i--) { // Fisher-Yates shuffle
    const j = Math.floor(rng() * (i + 1));
    const tmp = shuffled[i] as number[];
    shuffled[i] = shuffled[j] as number[];
    shuffled[j] = tmp;
  }
  check(2, deepEquals(maxCompatibleJobs(shuffled), result), "the order of the input does not matter");

  const inputs: number[][][] = [
    [],
    [[1, 2]],
    [[1, 5], [2, 3], [4, 6]],
    [[1, 3], [3, 5]],
    [[1, 10], [2, 3], [4, 5], [6, 7]],
    [[1, 4], [2, 5], [3, 6]],
    [[2, 2], [2, 2]],
    [[0, 100]],
  ];
  const expecteds: number[][][] = [
    [],
    [[1, 2]],
    [[2, 3], [4, 6]],
    [[1, 3], [3, 5]],
    [[2, 3], [4, 5], [6, 7]],
    [[1, 4]],
    [[2, 2], [2, 2]],
    [[0, 100]],
  ];
  let testNumber = 2;
  for (let i = 0; i < inputs.length; i++) {
    testNumber++;
    const input = inputs[i] as number[][];
    const expected = expecteds[i] as number[][];
    result = maxCompatibleJobs(input);
    check(testNumber, deepEquals(result, expected) && result.length === maxCompatibleCountByDp(input),
      `${show(input)} | Expected: ${show(expected)}, Got: ${show(result)}`);
  }

  testNumber++;
  let threw = false;
  try {
    maxCompatibleJobs([[5, 1]]);
  } catch (e: unknown) {
    threw = e instanceof Error;
  }
  check(testNumber, threw, "a job that ends before it starts throws an Error (Java: IllegalArgumentException)");

  testNumber++;
  const rand = mulberry32(197);
  const nextInt = (n: number): number => Math.floor(rand() * n);
  const bad: number[][][] = [];
  for (let round = 0; round < 1500; round++) {
    const items: number[][] = [];
    const count = nextInt(11);
    for (let i = 0; i < count; i++) {
      const start = nextInt(21);
      items.push([start, start + nextInt(9)]);
    }
    const chosen = maxCompatibleJobs(items);
    const remaining = [...items];
    let subsetOk = true;
    for (const job of chosen) {
      const found = remaining.findIndex((r) => r[0] === job[0] && r[1] === job[1]);
      if (found >= 0) {
        remaining.splice(found, 1);
      } else {
        subsetOk = false;
      }
    }
    if (!subsetOk || !areCompatible(chosen) || chosen.length !== maxCompatibleCountByDp(items)) {
      bad.push(items);
    }
  }
  check(testNumber, bad.length === 0,
    "1500 seeded random job sets: the answer is a compatible subset of the input and its size equals the "
    + `DP optimum | Bad: ${bad.length === 0 ? "[]" : show(bad[0] as number[][])}`);

  testNumber++;
  const big: number[][] = [];
  for (let i = 0; i < 300_000; i++) {
    big.push([i, i + 3]);
  }
  check(testNumber, maxCompatibleJobs(big).length === 100_000,
    "300000 overlapping jobs (each 3 long) in O(n log n): every third one is taken");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
