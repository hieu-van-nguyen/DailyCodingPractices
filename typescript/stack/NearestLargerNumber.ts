/*
 * This problem was asked by Google.
 *
 * Given an array of numbers and an index i, return the index of the
 * nearest larger number of the number at index i, where distance is
 * measured in array indices.
 *
 * For example, given [4, 1, 3, 5, 6] and index 0, you should return 3.
 *
 * If two distances to larger numbers are the equal, then return any one of
 * them. If the array at i doesn't have a nearest larger integer, then
 * return null.
 *
 * Follow-up: If you can preprocess the array, can you do this in constant
 * time?
 */

export {};

/**
 * Single-query version: expand outward from i one step at a time and return the first index holding a larger
 * value. On a tie in distance the left index is returned. Returns null when no larger number exists; an index
 * outside the array throws a RangeError.
 *
 * Time Complexity: O(n) per query
 * Space Complexity: O(1)
 */
function nearestLargerScan(nums: number[], i: number): number | null {
  if (i < 0 || i >= nums.length) {
    throw new RangeError("index " + i + " out of range for length " + nums.length);
  }
  for (let distance = 1; distance < nums.length; distance++) {
    const left = i - distance;
    const right = i + distance;
    if (left >= 0 && nums[left] > nums[i]) {
      return left;
    }
    if (right < nums.length && nums[right] > nums[i]) {
      return right;
    }
  }
  return null;
}

/** Index of the nearest larger value on one side (visiting indices in the given order), via a monotonic stack. */
function nearestLargerOneSide(nums: number[], leftToRight: boolean): (number | null)[] {
  const n = nums.length;
  const result: (number | null)[] = new Array<number | null>(n).fill(null);
  const stack: number[] = [];
  for (let step = 0; step < n; step++) {
    const j = leftToRight ? step : n - 1 - step;
    while (stack.length > 0 && nums[stack[stack.length - 1]] <= nums[j]) {
      stack.pop();
    }
    result[j] = stack.length === 0 ? null : stack[stack.length - 1];
    stack.push(j);
  }
  return result;
}

/**
 * Follow-up: with O(n) preprocessing every query becomes an O(1) table lookup. Two monotonic-stack sweeps find,
 * for each index, the nearest larger value to its left and to its right; the closer of the two (left on a tie)
 * is stored as the answer (null where there is none).
 *
 * Time Complexity: O(n) preprocessing, O(1) per query afterwards
 * Space Complexity: O(n)
 */
function preprocessNearestLarger(nums: number[]): (number | null)[] {
  const n = nums.length;
  const left = nearestLargerOneSide(nums, true);
  const right = nearestLargerOneSide(nums, false);

  const answers: (number | null)[] = new Array<number | null>(n).fill(null);
  for (let i = 0; i < n; i++) {
    const l = left[i];
    const r = right[i];
    if (l === null) {
      answers[i] = r;
    } else if (r === null) {
      answers[i] = l;
    } else {
      answers[i] = i - l <= r - i ? l : r;
    }
  }
  return answers;
}

// --- Test Suite ---

// Arrays.toString / List.toString style: [a, b]
function fmt(items: unknown[]): string {
  return "[" + items.map((x) => String(x)).join(", ") + "]";
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const nums = [4, 1, 3, 5, 6];
  const arrays: number[][] = [nums, nums, nums, nums, [5]];
  const indices: number[] = [0, 1, 2, 4, 0];
  // 4 and 5 (the maximum, and the single element) have no larger element.
  const expecteds: (number | null)[] = [3, 0, 3, null, null];
  // Tie: equal distance on both sides -> either answer is acceptable.
  const tie = [9, 1, 9];

  let testNumber = 0;
  for (let c = 0; c < arrays.length; c++) {
    testNumber++;
    const scan = nearestLargerScan(arrays[c], indices[c]);
    const table = preprocessNearestLarger(arrays[c])[indices[c]];
    const ok = scan === expecteds[c] && table === expecteds[c];
    check(
      testNumber,
      ok,
      `nums=${fmt(arrays[c])}, i=${indices[c]} | Expected: ${expecteds[c]}, scan: ${scan}, preprocessed: ${table}`,
    );
  }

  testNumber++;
  const tieScan = nearestLargerScan(tie, 1);
  const tieTable = preprocessNearestLarger(tie)[1];
  const tieOk = (tieScan === 0 || tieScan === 2) && (tieTable === 0 || tieTable === 2);
  check(testNumber, tieOk, `tie at equal distance -> either index | scan: ${tieScan}, preprocessed: ${tieTable}`);

  // The two strategies must agree (up to ties) on every index of varied arrays.
  testNumber++;
  const samples: number[][] = [[4, 1, 3, 5, 6], [6, 5, 4, 3], [1, 2, 3, 4], [3, 1, 4, 1, 5, 9, 2, 6], [2, 2, 2]];
  const mismatches: string[] = [];
  for (const arr of samples) {
    const table = preprocessNearestLarger(arr);
    for (let i = 0; i < arr.length; i++) {
      const scan = nearestLargerScan(arr, i);
      const entry = table[i];
      if (scan === null || entry === null) {
        if (scan !== entry) {
          mismatches.push(fmt(arr) + "@" + i);
        }
      } else if (Math.abs(scan - i) !== Math.abs(entry - i) || arr[entry] <= arr[i]) {
        mismatches.push(fmt(arr) + "@" + i);
      }
    }
  }
  check(
    testNumber,
    mismatches.length === 0,
    `scan and preprocessed table agree on every index | Mismatches: ${fmt(mismatches.slice(0, Math.min(3, mismatches.length)))}`,
  );

  testNumber++;
  check(testNumber, preprocessNearestLarger([]).length === 0, "empty array");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
