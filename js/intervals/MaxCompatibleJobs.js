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
 * (In JavaScript: an array of numbers [[0, 6], [1, 4], [3, 5], [3, 8], [4, 7], [5, 9], [6, 10], [8, 11]], one
 * [start, end] pair per job.)
 *
 * Return:
 *
 * [(1, 4),
 * (4, 7),
 * (8, 11)]
 */

"use strict";

/**
 * Activity selection, solved greedily: always take the job that FINISHES first among those compatible with
 * what has been chosen, because that leaves the most room for the rest (an exchange argument: replacing the
 * first job of any optimal schedule by the earliest-finishing one never makes it worse).
 *  1. Sort jobs by end time (ties by start time).
 *  2. Scan; take a job if it starts at or after the end of the last job taken.
 * Jobs that merely touch (one ends at 4, the next starts at 4) do not overlap, so they are compatible:
 * (1, 4) and (4, 7) both fit, as in the prompt. The result is listed in time order. A job with start after end
 * throws RangeError (Java: IllegalArgumentException, Python: ValueError). Several optimal subsets can exist;
 * this returns the one the greedy rule gives (for the prompt it is exactly the prompt's). The input is not
 * modified.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
function maxCompatibleJobs(jobs) {
  for (const job of jobs) {
    if (job.length !== 2) {
      throw new RangeError("a job must be a [start, end] pair");
    }
    if (job[0] > job[1]) {
      throw new RangeError(`job (${job[0]}, ${job[1]}) ends before it starts`);
    }
  }
  const sorted = jobs.slice();
  sorted.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const chosen = [];
  let haveLast = false;
  let lastEnd = 0;
  for (const job of sorted) {
    if (!haveLast || job[0] >= lastEnd) {
      chosen.push([job[0], job[1]]);
      lastEnd = job[1];
      haveLast = true;
    }
  }
  return chosen;
}

/**
 * Independent oracle: sort by start and take the best of 'skip this job' and 'take it, then continue from the
 * next job that starts after it ends' (memoised on the position and the last job taken).
 */
function maxCompatibleCountByDp(jobs) {
  const ordered = jobs.slice();
  ordered.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const memo = Array.from({ length: ordered.length + 1 }, () => new Array(ordered.length + 1).fill(-1));
  return best(ordered, 0, -1, memo);
}

/** Best count from jobs[index..] when the last job taken is `last` (-1 for none, i.e. free from -inf). */
function best(ordered, index, last, memo) {
  if (index === ordered.length) {
    return 0;
  }
  if (memo[index][last + 1] >= 0) {
    return memo[index][last + 1];
  }
  let result = best(ordered, index + 1, last, memo);
  if (last < 0 || ordered[index][0] >= ordered[last][1]) {
    result = Math.max(result, 1 + best(ordered, index + 1, index, memo));
  }
  memo[index][last + 1] = result;
  return result;
}

/** True if no two of the jobs overlap (touching is fine). */
function areCompatible(jobs) {
  const ordered = jobs.slice();
  ordered.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (let i = 0; i + 1 < ordered.length; i++) {
    if (ordered[i][1] > ordered[i + 1][0]) {
      return false;
    }
  }
  return true;
}

// --- Test Suite ---

// Seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced.
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

/** Fisher-Yates shuffle in place (like Collections.shuffle(list, rng)). */
function shuffle(list, rng) {
  for (let i = list.length; i > 1; i--) {
    const j = rng.nextInt(i);
    const tmp = list[i - 1];
    list[i - 1] = list[j];
    list[j] = tmp;
  }
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

function deepEqual(a, b) {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((x, i) => deepEqual(x, b[i]));
  }
  return a === b;
}

function show(jobs) {
  return Array.isArray(jobs) ? `[${jobs.map(show).join(", ")}]` : String(jobs);
}

function runTests() {
  const jobs = [[0, 6], [1, 4], [3, 5], [3, 8], [4, 7], [5, 9], [6, 10], [8, 11]];
  let result = maxCompatibleJobs(jobs);
  check(1, deepEqual(result, [[1, 4], [4, 7], [8, 11]]), `prompt example | Got: ${show(result)}`);

  const shuffled = jobs.slice();
  shuffle(shuffled, new Random(5));
  check(2, deepEqual(maxCompatibleJobs(shuffled), result), "the order of the input does not matter");

  const inputs = [
    [],
    [[1, 2]],
    [[1, 5], [2, 3], [4, 6]],
    [[1, 3], [3, 5]],
    [[1, 10], [2, 3], [4, 5], [6, 7]],
    [[1, 4], [2, 5], [3, 6]],
    [[2, 2], [2, 2]],
    [[0, 100]],
  ];
  const expecteds = [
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
    result = maxCompatibleJobs(inputs[i]);
    check(testNumber, deepEqual(result, expecteds[i]) && result.length === maxCompatibleCountByDp(inputs[i]),
      `${show(inputs[i])} | Expected: ${show(expecteds[i])}, Got: ${show(result)}`);
  }

  testNumber++;
  check(testNumber, throwsError(() => maxCompatibleJobs([[5, 1]]), RangeError),
    "a job that ends before it starts throws RangeError");

  testNumber++;
  const rng = new Random(197);
  const bad = [];
  for (let round = 0; round < 1500; round++) {
    const items = new Array(rng.nextInt(11));
    for (let i = 0; i < items.length; i++) {
      const start = rng.nextInt(21);
      items[i] = [start, start + rng.nextInt(9)];
    }
    const chosen = maxCompatibleJobs(items);
    const remaining = items.slice();
    let subsetOk = true;
    for (const job of chosen) {
      let found = -1;
      for (let i = 0; i < remaining.length; i++) {
        if (deepEqual(remaining[i], job)) {
          found = i;
          break;
        }
      }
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
    + `DP optimum | Bad: ${bad.length === 0 ? "[]" : show(bad[0])}`);

  testNumber++;
  const big = new Array(300000);
  for (let i = 0; i < big.length; i++) {
    big[i] = [i, i + 3];
  }
  check(testNumber, maxCompatibleJobs(big).length === 100000,
    "300000 overlapping jobs (each 3 long) in O(n log n): every third one is taken");

  if (failures > 0) process.exitCode = 1;
}

runTests();
