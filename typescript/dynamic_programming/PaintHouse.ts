/*
 * This problem was asked by Facebook.
 *
 * A builder is looking to build a row of N houses that can be of K different
 * colors. He has a goal of minimizing cost while ensuring that no two
 * neighboring houses are of the same color.
 *
 * Given an N by K matrix where the nth row and kth column represents the cost
 * to build the nth house with kth color, return the minimum cost which
 * achieves this goal.
 *
 * Design note: if N > 1 and K == 1, there is no valid coloring (every house
 * would be forced to share the one available color with its neighbor), so
 * this implementation throws an Error (IllegalArgumentException in Java) rather than returning a bogus number.
 */

export {};

/**
 * Row-by-row DP. For each house, the best cost to paint it color c is
 * costs[i][c] plus the best previous-row cost among colors != c. Rather
 * than scanning all K previous colors for every color (O(K^2) per row),
 * we only need the previous row's smallest cost and, for the one color
 * that achieves it, the second-smallest -- both computable in O(K) per
 * row.
 *
 * No houses gives 0. Throws an Error when N > 1 and K == 1 (no valid
 * coloring) or when there are houses but no colors (the Python original fails the same way on an empty
 * minimum). Java accumulated totals in a long; here plain numbers are exact
 * because every total in the tests stays far below 2^53 (about 8.6e9 at most).
 *
 * Time Complexity: O(N * K)
 * Space Complexity: O(K) (rolling previous-row costs)
 */
function paintHouse(costs: readonly (readonly number[])[]): number {
  if (costs.length === 0) {
    return 0;
  }

  const n = costs.length;
  const k = costs[0].length;

  if (n > 1 && k === 1) {
    throw new Error("no valid coloring: N > 1 houses but only 1 color available");
  }
  if (k === 0) {
    throw new Error("no colors available");
  }

  let prev: number[] = new Array<number>(k).fill(0);
  for (let c = 0; c < k; c++) {
    prev[c] = costs[0][c];
  }

  for (let i = 1; i < n; i++) {
    let min1Idx = 0;
    for (let j = 1; j < k; j++) {
      if (prev[j] < prev[min1Idx]) {
        min1Idx = j;
      }
    }
    const min1 = prev[min1Idx];
    let min2 = Infinity;
    for (let j = 0; j < k; j++) {
      if (j !== min1Idx) {
        min2 = Math.min(min2, prev[j]);
      }
    }

    const curr: number[] = new Array<number>(k).fill(0);
    for (let color = 0; color < k; color++) {
      const base = color === min1Idx ? min2 : min1;
      curr[color] = costs[i][color] + base;
    }
    prev = curr;
  }

  let best = prev[0];
  for (const v of prev) {
    best = Math.min(best, v);
  }
  return best;
}

/** Independent oracle: exhaustive search over every valid coloring. */
function bruteForce(costs: readonly (readonly number[])[], house: number, lastColor: number): number {
  if (house === costs.length) {
    return 0;
  }
  let best = Infinity;
  for (let c = 0; c < costs[house].length; c++) {
    if (c !== lastColor) {
      best = Math.min(best, costs[house][c] + bruteForce(costs, house + 1, c));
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

/** Arrays.deepToString style: [[1, 2], [3, 4]]. */
function deepToString(matrix: readonly (readonly number[])[]): string {
  return `[${matrix.map((row) => `[${row.join(", ")}]`).join(", ")}]`;
}

function main(): void {
  const inputs: number[][][] = [
    [[17, 2, 17], [16, 16, 5], [14, 3, 19]],   // 2 + 5 + 3
    [[5]],                                     // single house, single color
    [],                                        // no houses
    [[1, 2], [2, 1], [1, 2]],                  // 1 + 1 + 1 (alternate colors)
    [[7, 3], [2, 6]],                          // 3 + 2
  ];
  const expected: number[] = [10, 5, 0, 3, 5];
  for (let i = 0; i < inputs.length; i++) {
    const result = paintHouse(inputs[i]);
    check(i + 1, result === expected[i], `${deepToString(inputs[i])} | Expected: ${expected[i]}, Got: ${result}`);
  }

  // N > 1, K == 1: no valid coloring exists.
  let raised = false;
  try {
    paintHouse([[5], [5]]);
  } catch (e: unknown) {
    raised = e instanceof Error;
  }
  check(6, raised, "Error (IllegalArgumentException in Java) raised for N>1, K=1");

  // Extra: houses but no colors.
  raised = false;
  try {
    paintHouse([[], []]);
  } catch (e: unknown) {
    raised = e instanceof Error;
  }
  check(7, raised, "Error (IllegalArgumentException in Java) raised for houses with zero colors");

  // Extra: seeded random matrices against exhaustive search, and a total beyond the int range.
  const rng = mulberry32(17);
  let bad = 0;
  for (let round = 0; round < 500; round++) {
    const n = 1 + nextInt(rng, 6);
    const k = 2 + nextInt(rng, 3);
    const costs: number[][] = [];
    for (let i = 0; i < n; i++) {
      const row: number[] = [];
      for (let c = 0; c < k; c++) {
        row.push(nextInt(rng, 20));
      }
      costs.push(row);
    }
    if (paintHouse(costs) !== bruteForce(costs, 0, -1)) {
      bad++;
    }
  }
  check(8, bad === 0, `500 seeded random matrices match exhaustive search | Bad: ${bad}`);

  const intMax = 2147483647;
  const huge: number[][] = [];
  for (let i = 0; i < 4; i++) {
    huge.push([intMax, intMax]);
  }
  check(9, paintHouse(huge) === 4 * intMax, "totals beyond the int range are summed exactly (Java: as longs)");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
