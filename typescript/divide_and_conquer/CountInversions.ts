/*
 * This problem was asked by Google.
 *
 * We can determine how "out of order" an array A is by counting the number
 * of inversions it has. Two elements A[i] and A[j] form an inversion if
 * A[i] > A[j] but i < j. That is, a smaller element appears after a larger
 * element.
 *
 * Given an array, count the number of inversions it has. Do this faster
 * than O(N^2) time.
 *
 * You may assume each element in the array is distinct.
 *
 * For example, a sorted list has zero inversions. The array
 * [2, 4, 1, 3, 5] has three inversions: (2, 1), (4, 1), and (4, 3). The
 * array [5, 4, 3, 2, 1] has ten inversions: every distinct pair forms an
 * inversion.
 */

export {};

/**
 * Modified merge sort: sorting the array is unavoidable already takes O(n log n), and every inversion is a pair
 * that gets "fixed" by some merge step. Whenever the merge takes an element from the right half before the left
 * half is exhausted, that right-half element is smaller than every remaining left-half element, so it
 * contributes one inversion per remaining left-half element. The input array is not modified. The count is at
 * most n(n-1)/2 pairs; as a plain number it is exact because it stays far below 2^53. Equal elements are not
 * counted as inversions.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
function countInversions(arr: number[]): number {
  const work: number[] = arr.slice();
  const buffer: number[] = new Array<number>(arr.length).fill(0);
  return sortAndCount(work, buffer, 0, work.length);
}

function sortAndCount(a: number[], buffer: number[], lo: number, hi: number): number {
  if (hi - lo <= 1) {
    return 0;
  }
  const mid = (lo + hi) >>> 1;
  let total = sortAndCount(a, buffer, lo, mid) + sortAndCount(a, buffer, mid, hi);
  let i = lo;
  let j = mid;
  let k = lo;
  while (i < mid && j < hi) {
    if (a[i] <= a[j]) {
      buffer[k++] = a[i++];
    } else {
      buffer[k++] = a[j++];
      total += mid - i;
    }
  }
  while (i < mid) {
    buffer[k++] = a[i++];
  }
  while (j < hi) {
    buffer[k++] = a[j++];
  }
  for (let t = lo; t < hi; t++) {
    a[t] = buffer[t];
  }
  return total;
}

/** Independent O(n^2) oracle used only to cross-check small inputs. */
function countInversionsByBruteForce(arr: number[]): number {
  let count = 0;
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      if (arr[i] > arr[j]) {
        count++;
      }
    }
  }
  return count;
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

/** Java-style Arrays.toString. */
function fmt(arr: number[]): string {
  return "[" + arr.join(", ") + "]";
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
  const inputs: number[][] = [[2, 4, 1, 3, 5], [5, 4, 3, 2, 1], [1, 2, 3, 4, 5], [], [1], [2, 1]];
  const expecteds: number[] = [3, 10, 0, 0, 0, 1];
  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = countInversions(inputs[i]);
    check(number, result === expecteds[i], `Input: ${fmt(inputs[i])} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  number++;
  const original = [9, 3, 7, 1];
  const snapshot = original.slice();
  countInversions(original);
  check(number, fmt(original) === fmt(snapshot), "the input array is not reordered");

  number++;
  const rng = mulberry32(77);
  let bad = 0;
  for (let round = 0; round < 500; round++) {
    const arr: number[] = new Array<number>(nextInt(rng, 30)).fill(0);
    for (let i = 0; i < arr.length; i++) {
      arr[i] = nextInt(rng, 41) - 20;
    }
    if (countInversions(arr) !== countInversionsByBruteForce(arr)) {
      bad++;
    }
  }
  check(number, bad === 0, `500 seeded random arrays match the O(n^2) oracle | Mismatches: ${bad}`);

  number++;
  const n = 200_000;
  const reversed: number[] = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    reversed[i] = n - i;
  }
  const pairs = (n * (n - 1)) / 2; // ~2e10, exact in a double (< 2^53)
  check(number, countInversions(reversed) === pairs, `200000 reversed elements have n(n-1)/2 = ${pairs} inversions (needs a long)`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
