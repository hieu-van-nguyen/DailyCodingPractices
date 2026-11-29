/*
 * This problem was asked by Snapchat.
 *
 * Given a list of possibly overlapping intervals, return a new list of
 * intervals where all overlapping intervals have been merged.
 *
 * The input list is not necessarily ordered in any way.
 *
 * For example, given [(1, 3), (5, 8), (4, 10), (20, 25)], you should
 * return [(1, 3), (4, 10), (20, 25)].
 */

export {};

// Java used long; the values here stay far below 2^53, so `number` is exact.

/**
 * Sort by start so any intervals that overlap become adjacent in the list. Walk through once, extending the
 * current merged interval's end whenever the next interval starts at or before it; otherwise the current
 * merged interval is final and a new one begins. Each interval is a [start, end] pair; the input (and the
 * pairs in it) is not modified.
 *
 * Time Complexity: O(n log n), dominated by the sort
 * Space Complexity: O(n) for the output
 */
function mergeIntervals(intervals: number[][]): number[][] {
  if (intervals.length === 0) {
    return [];
  }

  const sorted = [...intervals].sort((a, b) => (a[0] as number) - (b[0] as number));
  const first = sorted[0] as number[];
  const merged: number[][] = [[first[0] as number, first[1] as number]];

  for (let i = 1; i < sorted.length; i++) {
    const start = (sorted[i] as number[])[0] as number;
    const end = (sorted[i] as number[])[1] as number;
    const last = merged[merged.length - 1] as number[];
    if (start <= (last[1] as number)) {
      last[1] = Math.max(last[1] as number, end);
    } else {
      merged.push([start, end]);
    }
  }

  return merged;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function deepToString(intervals: number[][]): string {
  return `[${intervals.map((iv) => `[${iv.join(", ")}]`).join(", ")}]`;
}

function deepEquals(a: number[][], b: number[][]): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function main(): void {
  const inputs: number[][][] = [
    [[1, 3], [5, 8], [4, 10], [20, 25]],
    [],
    [[1, 5]],
    [[1, 4], [4, 5]], // touching endpoints merge
    [[1, 10], [2, 3], [4, 5]], // fully nested intervals
    [[5, 6], [1, 2]], // unordered input, no overlap
  ];
  const expecteds: number[][][] = [
    [[1, 3], [4, 10], [20, 25]],
    [],
    [[1, 5]],
    [[1, 5]],
    [[1, 10]],
    [[1, 2], [5, 6]],
  ];
  for (let i = 0; i < inputs.length; i++) {
    const input = inputs[i] as number[][];
    const expected = expecteds[i] as number[][];
    const result = mergeIntervals(input);
    check(i + 1, deepEquals(result, expected), `intervals=${deepToString(input)}`
      + ` | Expected: ${deepToString(expected)}, Got: ${deepToString(result)}`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
