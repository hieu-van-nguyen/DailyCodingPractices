/*
 * This problem was asked by PagerDuty.
 *
 * Given a positive integer N, find the smallest number of steps it will take
 * to reach 1.
 *
 * There are two kinds of permitted steps:
 *
 * You may decrement N to N - 1.
 * If a * b = N, you may decrement N to the larger of a and b.
 * For example, given 100, you can reach 1 in five steps with the following
 * route: 100 -> 10 -> 9 -> 3 -> 2 -> 1
 */

export {};

const INT_MAX = 2147483647;
const INT_MIN = -2147483648;

/**
 * Dynamic programming over 1..n. steps[m] is the fewest steps to get from
 * m down to 1, with steps[1] = 0. From m the allowed moves are m - 1, and
 * for every factorisation m = a * b with 2 <= a <= b, the move to b.
 * Because every move goes to a SMALLER number, each steps[m] depends only
 * on values below m, so the table can be filled in increasing order. It
 * is done as a "push": when m is final, it improves every number
 * t = m * a (a from 2 to m) that can step down to it. Each m has at
 * most min(m, n / m) multiples to update, O(n log n) work overall.
 *
 * A factor of 1 is not a real move (it would go from m to m) and is
 * ignored. Returns the list of values visited, from n down to 1, so its
 * size minus one is the number of steps. Where several routes are
 * equally short, one of them is returned: for 100 it is
 * [100, 10, 5, 4, 2, 1], which has the same five steps as the prompt's
 * route [100, 10, 9, 3, 2, 1] (10 -> 5 and 5 -> 4 instead of 10 -> 9 and
 * 9 -> 3). n must be a positive integer, otherwise an Error is thrown
 * (the Java IllegalArgumentException).
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
function shortestRoute(n: number): number[] {
  if (!Number.isInteger(n) || n < 1) {
    throw new Error("n must be a positive integer");
  }
  const steps: number[] = new Array<number>(n + 1).fill(INT_MAX);
  const nextValue: number[] = new Array<number>(n + 1).fill(0);
  steps[1] = 0;
  for (let m = 1; m <= n; m++) {
    if (m > 1 && steps[m - 1] + 1 < steps[m]) {
      steps[m] = steps[m - 1] + 1;
      nextValue[m] = m - 1;
    }
    // m * a stays far below 2^53 because it is bounded by n, so plain numbers are exact.
    for (let a = 2; a <= m && m * a <= n; a++) {
      const target = m * a;
      if (steps[m] + 1 < steps[target]) {
        steps[target] = steps[m] + 1;
        nextValue[target] = m;
      }
    }
  }
  const route: number[] = [n];
  while (route[route.length - 1] !== 1) {
    route.push(nextValue[route[route.length - 1]]);
  }
  return route;
}

/**
 * The number of steps the prompt asks for.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
function minStepsToOne(n: number): number {
  return shortestRoute(n).length - 1;
}

/** Independent oracle: breadth-first search from n over the moves, looking at every divisor pair. */
function minStepsByBfs(n: number): number {
  const distance = new Map<number, number>();
  distance.set(n, 0);
  const queue: number[] = [n];
  let head = 0;
  while (head < queue.length) {
    const current = queue[head++];
    if (current === 1) {
      return distance.get(1) as number;
    }
    const moves: number[] = [];
    if (current > 1) {
      moves.push(current - 1);
    }
    for (let a = 2; a * a <= current; a++) {
      if (current % a === 0) {
        moves.push(Math.max(a, current / a));
      }
    }
    for (const next of moves) {
      if (!distance.has(next)) {
        distance.set(next, (distance.get(current) as number) + 1);
        queue.push(next);
      }
    }
  }
  return distance.get(1) as number;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Seeded PRNG (the stream differs from Java's Random). */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, bound: number): number {
  return Math.floor(rng() * bound);
}

/** List.toString() style: [1, 2]. */
function fmt(list: readonly number[]): string {
  return `[${list.join(", ")}]`;
}

function sameList(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** True if every consecutive pair of the route is a permitted step and the route ends at 1. */
function legal(route: readonly number[]): boolean {
  for (let i = 0; i + 1 < route.length; i++) {
    const x = route[i];
    const y = route[i + 1];
    let byFactor = false;
    for (let a = 2; a < x; a++) {
      if (x % a === 0 && Math.max(a, x / a) === y) {
        byFactor = true;
        break;
      }
    }
    if (y !== x - 1 && !byFactor) {
      return false;
    }
  }
  return route[route.length - 1] === 1;
}

function main(): void {
  let route = shortestRoute(100);
  check(1, sameList(route, [100, 10, 5, 4, 2, 1]),
    `prompt example: 100 reaches 1 in five steps (a different route from the prompt's, equally short) | Got: ${fmt(route)}`);

  check(2, legal(route) && route[0] === 100, "the route returned uses only permitted steps");
  check(3, legal([100, 10, 9, 3, 2, 1]) && !legal([100, 50, 1]),
    "sanity check of the legality test itself (the prompt's route is legal; 100 -> 50 -> 1 is not)");

  const testCases: number[][] = [[1, 0], [2, 1], [3, 2], [4, 2], [5, 3], [6, 3], [9, 3], [10, 4], [100, 5]];
  let testNumber = 3;
  for (const tc of testCases) {
    testNumber++;
    const result = minStepsToOne(tc[0]);
    const bfs = minStepsByBfs(tc[0]);
    check(testNumber, result === tc[1] && tc[1] === bfs,
      `N=${tc[0]} | Expected: ${tc[1]}, Got: ${result}, BFS: ${bfs}`);
  }

  testNumber++;
  let bad: number[] = [];
  for (let n = 1; n <= 800; n++) {
    if (minStepsToOne(n) !== minStepsByBfs(n) || !legal(shortestRoute(n))) {
      bad.push(n);
    }
  }
  check(testNumber, bad.length === 0, `every N from 1 to 800 matches breadth-first search and gives a legal route | Bad: ${fmt(bad.slice(0, 3))}`);

  testNumber++;
  const rng = mulberry32(133);
  bad = [];
  for (let i = 0; i < 40; i++) {
    const n = 801 + nextInt(rng, 20000 - 801 + 1);
    if (minStepsToOne(n) !== minStepsByBfs(n)) {
      bad.push(n);
    }
  }
  check(testNumber, bad.length === 0, `40 seeded random N up to 20000 match breadth-first search | Bad: ${fmt(bad.slice(0, 3))}`);

  testNumber++;
  route = shortestRoute(200000);
  check(testNumber, legal(route) && route.length - 1 === minStepsByBfs(200000),
    `N = 200000: ${route.length - 1} steps, legal, and equal to the BFS answer`);

  testNumber++;
  // Python also rejects 2.5 and "7"; those wrong types are not exercised here, so extreme ints stand in.
  const accepted: number[] = [];
  for (const badInput of [0, -4, INT_MIN]) {
    try {
      shortestRoute(badInput);
      accepted.push(badInput);
    } catch (expected: unknown) {
      // expected
    }
  }
  check(testNumber, accepted.length === 0, `zero and negative input raise an Error (IllegalArgumentException in Java) | Accepted: ${fmt(accepted)}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
