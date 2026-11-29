/*
 * This problem was asked by Spotify.
 *
 * There are N couples sitting in a row of length 2 * N. They are currently
 * ordered randomly, but would like to rearrange themselves so that each
 * couple's partners can sit side by side.
 *
 * What is the minimum number of swaps necessary for this to happen?
 */

export {};

/**
 * Returns the minimum number of swaps (of any two people) needed so every couple sits side by side.
 *
 * People are numbered 0..2N-1 and couple k is (2k, 2k + 1), so a person's partner is `person ^ 1`.
 * Sweep the seat pairs from the left: if the person next to row[i] is not the partner, swap the partner
 * into seat i + 1. This greedy is optimal because every seat pair belongs to exactly one cycle of "who is
 * waiting for whom"; a cycle of c couples needs c - 1 swaps whichever order they are resolved in, and
 * fixing a pair can never lengthen another cycle. Equivalently the answer is N minus the number of such
 * cycles.
 *
 * Seats (2i, 2i + 1) are the places a couple can occupy. The row must be a permutation of 0..2N-1
 * (Error otherwise). The input is not modified.
 *
 * Time Complexity: O(N)
 * Space Complexity: O(N)
 */
function minSwapsForCouples(row: readonly number[]): number {
  const n = row.length;
  if (n % 2 !== 0 || !isPermutation(row)) {
    throw new Error("row must be a permutation of 0..2N-1");
  }

  const seats: number[] = row.slice();
  const where: number[] = new Array<number>(n).fill(0);
  for (let seat = 0; seat < n; seat++) {
    where[seats[seat]] = seat;
  }
  let swaps = 0;
  for (let i = 0; i < n; i += 2) {
    const partner = seats[i] ^ 1;
    if (seats[i + 1] !== partner) {
      const j = where[partner];
      const displaced = seats[i + 1];
      seats[i + 1] = partner;
      seats[j] = displaced;
      where[partner] = i + 1;
      where[displaced] = j;
      swaps++;
    }
  }
  return swaps;
}

function isPermutation(row: readonly number[]): boolean {
  const seen: boolean[] = new Array<boolean>(row.length).fill(false);
  for (const person of row) {
    if (person < 0 || person >= row.length || seen[person]) {
      return false;
    }
    seen[person] = true;
  }
  return true;
}

/**
 * Independent oracle: breadth-first search over every arrangement reachable by swapping any two seats.
 * Returns -1 if no arrangement is solved (cannot happen for a valid row).
 */
function minSwapsBruteForce(row: readonly number[]): number {
  const start: number[] = row.slice();
  const seen = new Set<string>();
  seen.add(fmt(start));
  const queue: number[][] = [start];
  const depths: number[] = [0];
  let head = 0;
  while (head < queue.length) {
    const state = queue[head];
    const steps = depths[head];
    head++;
    if (solved(state)) {
      return steps;
    }
    for (let i = 0; i < state.length; i++) {
      for (let j = i + 1; j < state.length; j++) {
        const swapped = state.slice();
        swapped[i] = state[j];
        swapped[j] = state[i];
        const key = fmt(swapped);
        if (!seen.has(key)) {
          seen.add(key);
          queue.push(swapped);
          depths.push(steps + 1);
        }
      }
    }
  }
  return -1;
}

function solved(state: readonly number[]): boolean {
  for (let i = 0; i < state.length; i += 2) {
    if ((state[i] ^ 1) !== state[i + 1]) {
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

/** Seeded PRNG (stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, bound: number): number {
  return Math.floor(rng() * bound);
}

/** Collections.shuffle algorithm (Fisher-Yates from the end). */
function shuffle<T>(list: T[], rng: () => number): void {
  for (let i = list.length; i > 1; i--) {
    const j = nextInt(rng, i);
    const tmp = list[i - 1];
    list[i - 1] = list[j];
    list[j] = tmp;
  }
}

function fmt(list: readonly unknown[]): string {
  return `[${list.join(", ")}]`;
}

function arraysEqual(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

function permutations(items: number[], k: number, out: number[][]): void {
  if (k === items.length) {
    out.push(items.slice());
    return;
  }
  for (let i = k; i < items.length; i++) {
    let tmp = items[k];
    items[k] = items[i];
    items[i] = tmp;
    permutations(items, k + 1, out);
    tmp = items[k];
    items[k] = items[i];
    items[i] = tmp;
  }
}

function main(): void {
  const rows: number[][] = [
    [0, 2, 1, 3],
    [3, 2, 0, 1], // both couples already adjacent
    [],
    [1, 0],
    [0, 2, 4, 6, 7, 1, 3, 5], // a single cycle through all four couples: 4 - 1 swaps
    [5, 4, 2, 6, 3, 1, 0, 7],
    [0, 4, 2, 6, 1, 5, 3, 7],
    [1, 3, 0, 2],
  ];
  const expected: number[] = [1, 0, 0, 0, 3, 2, 2, 1];

  let testNumber = 0;
  for (let i = 0; i < rows.length; i++) {
    testNumber++;
    const snapshot = rows[i].slice();
    const result = minSwapsForCouples(rows[i]);
    check(testNumber, result === expected[i] && arraysEqual(rows[i], snapshot), `row=${fmt(rows[i])}`
      + ` | Expected: ${expected[i]}, Got: ${result}`);
  }

  testNumber++;
  let bad = 0;
  let firstBad = "[]";
  for (const people of [2, 4, 6]) {
    const base: number[] = [];
    for (let i = 0; i < people; i++) {
      base.push(i);
    }
    const all: number[][] = [];
    permutations(base, 0, all);
    for (const arrangement of all) {
      if (minSwapsForCouples(arrangement) !== minSwapsBruteForce(arrangement)) {
        if (bad === 0) {
          firstBad = fmt(arrangement);
        }
        bad++;
      }
    }
  }
  check(testNumber, bad === 0, `every arrangement of 1, 2 and 3 couples equals the breadth-first minimum | Bad: ${firstBad}`);

  testNumber++;
  const rng = mulberry32(58);
  bad = 0;
  firstBad = "[]";
  for (let round = 0; round < 60; round++) {
    const arrangement: number[] = [];
    for (let i = 0; i < 8; i++) {
      arrangement.push(i);
    }
    shuffle(arrangement, rng);
    if (minSwapsForCouples(arrangement) !== minSwapsBruteForce(arrangement)) {
      if (bad === 0) {
        firstBad = fmt(arrangement);
      }
      bad++;
    }
  }
  check(testNumber, bad === 0, `60 random arrangements of 4 couples match the breadth-first minimum | Bad: ${firstBad}`);

  const badRows: number[][] = [[0, 1, 2], [0, 0, 1, 1]];
  for (const badRow of badRows) {
    testNumber++;
    try {
      minSwapsForCouples(badRow);
      check(testNumber, false, `${fmt(badRow)} | Expected: IllegalArgumentException`);
    } catch (e: unknown) {
      check(testNumber, e instanceof Error, `${fmt(badRow)} raises IllegalArgumentException`);
    }
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
