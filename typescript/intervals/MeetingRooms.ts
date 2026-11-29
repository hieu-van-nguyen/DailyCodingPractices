/*
 * This problem was asked by Snapchat.
 *
 * Given an array of time intervals (start, end) for classroom lectures
 * (possibly overlapping), find the minimum number of rooms required.
 *
 * For example, given [(30, 75), (0, 50), (60, 150)], you should return 2.
 */

export {};

// Java used long; the values here stay far below 2^53, so `number` is exact.

/**
 * Split starts and ends into two sorted arrays and sweep them together. Every start we encounter needs a
 * room; every end we encounter before the next start frees one up. The running count's peak is the answer.
 * Each interval is a [start, end] pair; the input is not modified.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
function minMeetingRooms(intervals: number[][]): number {
  if (intervals.length === 0) {
    return 0;
  }

  const starts = intervals.map((iv) => iv[0] as number).sort((a, b) => a - b);
  const ends = intervals.map((iv) => iv[1] as number).sort((a, b) => a - b);

  let rooms = 0;
  let maxRooms = 0;
  let s = 0;
  let e = 0;

  while (s < starts.length) {
    if ((starts[s] as number) < (ends[e] as number)) {
      rooms++;
      maxRooms = Math.max(maxRooms, rooms);
      s++;
    } else {
      rooms--;
      e++;
    }
  }

  return maxRooms;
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

function main(): void {
  const inputs: number[][][] = [
    [[30, 75], [0, 50], [60, 150]],
    [],
    [[0, 10]],
    [[0, 10], [10, 20]], // back-to-back, not overlapping
    [[0, 10], [5, 15], [10, 20]],
    [[0, 30], [5, 10], [15, 20]],
    [[0, 5], [0, 5], [0, 5]], // all identical, fully overlapping
  ];
  const expecteds = [2, 0, 1, 1, 2, 2, 3];
  for (let i = 0; i < inputs.length; i++) {
    const input = inputs[i] as number[][];
    const result = minMeetingRooms(input);
    check(i + 1, result === expecteds[i],
      `Input: ${deepToString(input)} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
