/*
 * This problem was asked by Twitter.
 *
 * A strobogrammatic number is a positive number that appears the same after being rotated 180 degrees. For example, 16891 is strobogrammatic.
 *
 * Create a program that finds all strobogrammatic numbers with N digits.
 */

export {};

const PAIRS: string[][] = [["0", "0"], ["1", "1"], ["8", "8"], ["6", "9"], ["9", "6"]];
const CENTERS: string[] = ["0", "1", "8"]; // digits that look the same upside down

/**
 * Rotating by 180 degrees reverses the digit order and turns each digit upside down: 0, 1, 8 stay, 6 and 9
 * swap, and no other digit is valid. So an N-digit number is strobogrammatic exactly when digit i and digit
 * N-1-i form one of the pairs (0,0), (1,1), (8,8), (6,9), (9,6), and an odd-length number has a
 * self-symmetric middle digit (0, 1 or 8). Build outward from the middle: start with [""] (even) or
 * ["0","1","8"] (odd) and wrap each result in every pair. The outermost pair cannot be (0,0), since the
 * number must not start with 0 ("positive"; a lone "0" is not positive either, so N = 1 gives 1 and 8).
 *
 * Returns the numbers as strings, sorted, so that no leading digit is lost. N must be a positive integer,
 * otherwise Error. The count is 4 * 5^(N/2 - 1) for even N, and 3 * 4 * 5^((N-3)/2)
 * for odd N >= 3.
 *
 * Time Complexity: O(N * count)
 * Space Complexity: O(N * count)
 */
function strobogrammaticNumbers(n: number): string[] {
  if (!Number.isInteger(n) || n < 1) {
    throw new Error("n must be a positive integer");
  }
  let layer: string[] = [];
  if (n % 2 === 0) {
    layer.push("");
  } else {
    layer.push(...CENTERS);
  }
  let width = layer[0].length;
  while (width < n) {
    const outermost = width + 2 === n;
    const next: string[] = [];
    for (const middle of layer) {
      for (const pair of PAIRS) {
        if (outermost && pair[0] === "0") {
          continue;
        }
        next.push(pair[0] + middle + pair[1]);
      }
    }
    layer = next;
    width += 2;
  }
  if (n === 1) {
    layer = layer.filter((d) => d !== "0");
  }
  layer.sort(); // default sort compares UTF-16 code units, like Java's String ordering
  return layer;
}

/** Rotate the digits explicitly and compare. */
function isStrobogrammatic(text: string): boolean {
  let rotated = "";
  for (let i = text.length - 1; i >= 0; i--) {
    const c = text.charAt(i);
    switch (c) {
      case "0":
      case "1":
      case "8":
        rotated += c;
        break;
      case "6":
        rotated += "9";
        break;
      case "9":
        rotated += "6";
        break;
      default:
        return false;
    }
  }
  return rotated === text;
}

/** Independent oracle: check every N-digit number (N between 1 and 18; bigint since 10^18 exceeds 2^53). */
function strobogrammaticByBruteForce(n: number): string[] {
  if (n < 1 || n > 18) {
    throw new Error("n must be between 1 and 18");
  }
  let low = 1n;
  for (let i = 1; i < n; i++) {
    low *= 10n;
  }
  const high = low * 10n; // exclusive
  const result: string[] = [];
  for (let v = low; v < high; v++) {
    const s = v.toString();
    if (isStrobogrammatic(s)) {
      result.push(s);
    }
  }
  return result;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function fmt(items: ReadonlyArray<string | number>): string {
  return `[${items.join(", ")}]`;
}

function arraysEqual<T>(a: readonly T[], b: readonly T[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function main(): void {
  check(
    1,
    isStrobogrammatic("16891") && !isStrobogrammatic("1689") && !isStrobogrammatic("12"),
    "prompt example: 16891 is strobogrammatic (sanity check of the rotation test)",
  );

  const ns: number[] = [1, 2, 3];
  const expecteds: string[][] = [
    ["1", "8"],
    ["11", "69", "88", "96"],
    ["101", "111", "181", "609", "619", "689", "808", "818", "888", "906", "916", "986"],
  ];
  let number = 1;
  for (let i = 0; i < ns.length; i++) {
    number++;
    const result = strobogrammaticNumbers(ns[i]);
    check(number, arraysEqual(result, expecteds[i]), `N=${ns[i]} | Expected: ${fmt(expecteds[i])}, Got: ${fmt(result)}`);
  }

  number++;
  const bad: number[] = [];
  for (let n = 1; n < 8; n++) {
    if (!arraysEqual(strobogrammaticNumbers(n), strobogrammaticByBruteForce(n))) {
      bad.push(n);
    }
  }
  check(number, bad.length === 0, `N = 1..7 equals the brute-force check of every N-digit number | Bad N: ${fmt(bad)}`);

  number++;
  const five = strobogrammaticNumbers(5);
  check(
    number,
    five.includes("16891") && five.length === 60,
    `N=5 contains 16891 and has 3 * 4 * 5 = 60 numbers | Got ${five.length}`,
  );

  number++;
  const counts: number[] = [];
  const formula: number[] = [];
  for (let n = 2; n <= 12; n++) {
    counts.push(strobogrammaticNumbers(n).length);
    let pow = 1;
    if (n % 2 === 0) {
      for (let i = 0; i < n / 2 - 1; i++) {
        pow *= 5;
      }
      formula.push(4 * pow);
    } else {
      for (let i = 0; i < (n - 3) / 2; i++) {
        pow *= 5;
      }
      formula.push(12 * pow);
    }
  }
  check(number, arraysEqual(counts, formula), `counts for N = 2..12 follow the closed form | Got: ${fmt(counts)}`);

  number++;
  const ten = strobogrammaticNumbers(10);
  const distinct = new Set<string>(ten);
  let ok = distinct.size === ten.length;
  for (const x of ten) {
    ok = ok && isStrobogrammatic(x) && x.charAt(0) !== "0" && x.length === 10;
  }
  check(number, ok, `N=10: ${ten.length} distinct valid numbers, none starting with 0`);

  // The nearest meaningful check for a typed int parameter is the extreme and non-positive values
  // (Integer.MIN_VALUE is -2147483648).
  number++;
  const errors: number[] = [];
  for (const badInput of [0, -3, -2147483648, -1]) {
    try {
      strobogrammaticNumbers(badInput);
      errors.push(badInput);
    } catch (e: unknown) {
      if (!(e instanceof Error)) {
        errors.push(badInput);
      }
    }
  }
  check(number, errors.length === 0, `N below 1 raises Error | Accepted: ${fmt(errors)}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
