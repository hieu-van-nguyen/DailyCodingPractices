/*
 * This problem was asked by Google.
 *
 * Given an array of strictly the characters 'R', 'G', and 'B', segregate
 * the values of the array so that all the Rs come first, the Gs come
 * second, and the Bs come last. You can only swap elements of the array.
 *
 * Do this in linear time and in-place.
 *
 * For example, given the array ['G', 'B', 'R', 'R', 'B', 'R', 'G'], it
 * should become ['R', 'R', 'R', 'G', 'G', 'B', 'B'].
 */

export {};

/**
 * Dutch National Flag three-way partition. Three pointers: everything before `low` is confirmed 'R',
 * everything from `low` to `mid - 1` is confirmed 'G', everything after `high` is confirmed
 * 'B'; `mid` scans the unknown middle region. A single left-to-right pass classifies and swaps each
 * element into its final zone. The array (of single characters) is rearranged in place and also returned.
 *
 * Time Complexity: O(n), single pass
 * Space Complexity: O(1), in-place
 */
function sortColors(arr: string[]): string[] {
  let low = 0;
  let mid = 0;
  let high = arr.length - 1;

  while (mid <= high) {
    if (arr[mid] === "R") {
      swap(arr, low, mid);
      low++;
      mid++;
    } else if (arr[mid] === "G") {
      mid++;
    } else {
      // 'B'
      swap(arr, mid, high);
      high--;
    }
  }

  return arr;
}

function swap(arr: string[], i: number, j: number): void {
  const tmp = arr[i];
  arr[i] = arr[j];
  arr[j] = tmp;
}

function arraysEqual(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((v, idx) => v === b[idx]);
}

function fmt(a: string[]): string {
  return `[${a.join(", ")}]`;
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
  const testCases: string[][][] = [
    ["GBRRBRG".split(""), "RRRGGBB".split("")],
    ["".split(""), "".split("")], // both are empty arrays
    ["R".split(""), "R".split("")],
    ["BGR".split(""), "RGB".split("")],
    ["RRR".split(""), "RRR".split("")],
    ["BBGGRR".split(""), "RRGGBB".split("")],
  ];

  for (let i = 0; i < testCases.length; i++) {
    const arr = testCases[i][0];
    const expected = testCases[i][1];
    const result = sortColors(arr.slice());
    check(i + 1, arraysEqual(result, expected), `Input: ${fmt(arr)} | Expected: ${fmt(expected)}, Got: ${fmt(result)}`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
