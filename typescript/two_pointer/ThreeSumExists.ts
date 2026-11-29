/*
 * This problem was asked by Microsoft.
 *
 * Given an array of numbers and a number k, determine if there are three
 * entries in the array which add up to the specified number k.
 *
 * For example, given [20, 303, 3, 4, 25] and k = 49, return true as 20 + 4 +
 * 25 = 49
 */

export {};

/**
 * Sort a copy, fix the first entry, and look for the other two with the classic two-pointer sweep over the
 * rest: if the pair is too small move the left pointer up, if too large move the right pointer down. That is
 * O(n) per first entry, O(n^2) overall, rather than the O(n^3) of trying every triple. The three entries must
 * be at three different POSITIONS (a value that occurs once cannot be used twice). Java summed in longs; here
 * int inputs sum to at most 3 * 2^31, far below 2^53, so plain numbers are exact and never overflow.
 *
 * Returns a triple [a, b, c] of values with a <= b <= c adding to k, or null. The input is not
 * modified.
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(n) for the sorted copy
 */
function findThreeSum(numbers: number[], k: number): number[] | null {
  const ordered = numbers.slice().sort((p, q) => p - q);
  const n = ordered.length;
  for (let first = 0; first < n - 2; first++) {
    if (first > 0 && ordered[first] === ordered[first - 1]) {
      continue;
    }
    let low = first + 1;
    let high = n - 1;
    while (low < high) {
      const total = ordered[first] + ordered[low] + ordered[high];
      if (total === k) {
        return [ordered[first], ordered[low], ordered[high]];
      }
      if (total < k) {
        low++;
      } else {
        high--;
      }
    }
  }
  return null;
}

/**
 * Same algorithm for floating-point numbers (the Python version also accepts floats). Doubles compare
 * exactly, so use integers where exactness matters (sums such as 0.1 + 0.2 are not exact).
 * (Java overloads findThreeSum for double[]; in TypeScript both are number[], so this is a separate name.)
 */
function findThreeSumDoubles(numbers: number[], k: number): number[] | null {
  return findThreeSum(numbers, k);
}

/** The yes/no answer the prompt asks for. */
function hasThreeSum(numbers: number[], k: number): boolean {
  return findThreeSum(numbers, k) !== null;
}

function hasThreeSumDoubles(numbers: number[], k: number): boolean {
  return findThreeSumDoubles(numbers, k) !== null;
}

/** Independent oracle: every choice of three positions. */
function hasThreeSumBruteForce(numbers: number[], k: number): boolean {
  const n = numbers.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let l = j + 1; l < n; l++) {
        if (numbers[i] + numbers[j] + numbers[l] === k) {
          return true;
        }
      }
    }
  }
  return false;
}

// --- Test Suite ---

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function fmt(a: number[]): string {
  return `[${a.join(", ")}]`;
}

/** Java-style double formatting: integral values print with one decimal. */
function fmtDoubles(a: number[]): string {
  return `[${a.map((x) => (Number.isInteger(x) ? x.toFixed(1) : String(x))).join(", ")}]`;
}

function arraysEqual(a: number[] | null, b: number[]): boolean {
  return a !== null && a.length === b.length && a.every((v, idx) => v === b[idx]);
}

function count(array: number[], value: number): number {
  let n = 0;
  for (const v of array) {
    if (v === value) {
      n++;
    }
  }
  return n;
}

function main(): void {
  const result = findThreeSum([20, 303, 3, 4, 25], 49);
  check(1, arraysEqual(result, [4, 20, 25]), `prompt example: 20 + 4 + 25 | Got: ${result === null ? "None" : fmt(result)}`);

  const numberLists: number[][] = [[20, 303, 3, 4, 25], [], [1, 2], [1, 2, 3], [5], [5, 5], [5, 5, 5], [-5, 1, 4, 10], [-1, -2, -3], [0, 0, 0], [1, 1, 2]];
  const ks: number[] = [50, 0, 3, 6, 15, 15, 15, 0, -6, 0, 5];
  const expecteds: boolean[] = [false, false, false, true, false, false, true, true, true, true, false];
  // notes: one entry cannot be used three times, nor can two entries be used three times
  let testNumber = 1;
  for (let i = 0; i < numberLists.length; i++) {
    testNumber++;
    const got = hasThreeSum(numberLists[i], ks[i]);
    check(
      testNumber,
      got === expecteds[i] && got === hasThreeSumBruteForce(numberLists[i], ks[i]),
      `numbers=${fmt(numberLists[i])}, k=${ks[i]} | Expected: ${expecteds[i]}, Got: ${got}`,
    );
  }

  testNumber++;
  const floats = [1.5, 2.5, 3.0];
  const floatGot = hasThreeSumDoubles(floats, 7.0);
  check(testNumber, floatGot && floatGot === hasThreeSumBruteForce(floats, 7.0), `numbers=${fmtDoubles(floats)}, k=7.0 | Expected: true, Got: ${floatGot}`);

  testNumber++;
  const original = [20, 303, 3, 4, 25];
  hasThreeSum(original, 49);
  check(testNumber, fmt(original) === fmt([20, 303, 3, 4, 25]), "the input array is not reordered");

  testNumber++;
  const rng = mulberry32(146);
  const bad: string[] = [];
  let yes = 0;
  let no = 0;
  for (let round = 0; round < 3000; round++) {
    const numbers: number[] = new Array<number>(nextInt(rng, 10)).fill(0);
    for (let i = 0; i < numbers.length; i++) {
      numbers[i] = nextInt(rng, 21) - 10;
    }
    const k = nextInt(rng, 41) - 20;
    const found = findThreeSum(numbers, k);
    const expected = hasThreeSumBruteForce(numbers, k);
    if (expected) {
      yes++;
    } else {
      no++;
    }
    let valid = found === null;
    if (found !== null) {
      valid = found[0] + found[1] + found[2] === k;
      for (const v of found) {
        valid = valid && count(numbers, v) >= count(found, v);
      }
    }
    if ((found !== null) !== expected || !valid) {
      bad.push(`${fmt(numbers)}, ${k}`);
    }
  }
  const ok = bad.length === 0 && yes > 300 && no > 300;
  check(
    testNumber,
    ok,
    `3000 seeded random cases match the three-loop oracle, and a returned triple really is made of distinct positions (${yes} yes, ${no} no) | Bad: [${bad.slice(0, 2).join(", ")}]`,
  );

  testNumber++;
  const MAX_INT = 2147483647;
  check(
    testNumber,
    !hasThreeSum([MAX_INT, MAX_INT, MAX_INT], -3) && hasThreeSum([MAX_INT, MAX_INT, MAX_INT], 3 * MAX_INT),
    "extreme values: sums are computed in longs, so int overflow gives neither false positives nor negatives",
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
