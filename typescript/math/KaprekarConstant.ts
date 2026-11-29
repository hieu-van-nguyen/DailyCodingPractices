/*
 * This problem was asked by Salesforce.
 *
 * The number 6174 is known as Kaprekar's contant, after the mathematician who
 * discovered an associated property: for all four-digit numbers with at least
 * two distinct digits, repeatedly applying a simple procedure eventually
 * results in this value. The procedure is as follows:
 *
 * - For a given input x, create two new numbers that consist of the digits in
 *   x in ascending and descending order.
 * - Subtract the smaller number from the larger number.
 *
 * For example, this algorithm terminates in three steps when starting from
 * 1234:
 *
 * 4321 - 1234 = 3087
 * 8730 - 0378 = 8352
 * 8532 - 2358 = 6174
 *
 * Write a function that returns how many steps this will take for a given
 * input N.
 */

export {};

const KAPREKAR_CONSTANT = 6174;

/** One round of the procedure on a four-digit number (leading zeros kept, e.g. 378 is 0378). */
function kaprekarStep(number: number): number {
  const digits: string[] = String(number).padStart(4, "0").split("");
  digits.sort();
  const ascending = parseInt(digits.join(""), 10);
  const descending = parseInt(digits.reverse().join(""), 10);
  return descending - ascending;
}

/**
 * The values visited from `number` until 6174 is reached, starting with `number` itself and
 * ending with 6174. For 1234 this is [1234, 3087, 8352, 6174]. The input is treated as a four-digit number
 * with leading zeros (so 1 means 0001).
 *
 * Throws an Error unless 0 <= number <= 9999, or if all four digits are the same
 * (including 0000): that collapses to 0000 and never reaches 6174.
 */
function kaprekarSequence(number: number): number[] {
  if (number < 0 || number > 9999) {
    throw new Error("number must have at most four digits");
  }
  if (distinctDigits(number) === 1) {
    throw new Error("number needs at least two distinct digits");
  }
  const sequence: number[] = [number];
  while (sequence[sequence.length - 1] !== KAPREKAR_CONSTANT) {
    sequence.push(kaprekarStep(sequence[sequence.length - 1]));
  }
  return sequence;
}

/**
 * How many applications of the procedure it takes to reach 6174 from `number` (so 1234 takes 3, and
 * 6174 itself takes 0). The prompt's guarantee, that every such number gets there, is what makes the loop
 * finite; in fact it never needs more than 7 steps.
 *
 * Time Complexity: O(1): at most 7 steps on four digits
 * Space Complexity: O(1)
 */
function kaprekarSteps(number: number): number {
  return kaprekarSequence(number).length - 1;
}

/** Independent oracle for one step: pull the digits out with division and rebuild both numbers by arithmetic. */
function kaprekarStepByArithmetic(number: number): number {
  const digits: number[] = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) {
    digits[i] = number % 10;
    number = Math.trunc(number / 10);
  }
  const lowFirst = digits.slice().sort((a, b) => a - b);
  let ascending = 0;
  let descending = 0;
  let pow = 1;
  for (let i = 0; i < 4; i++) {
    ascending += lowFirst[i] * Math.trunc(1000 / pow);
    descending += lowFirst[i] * pow;
    pow *= 10;
  }
  return descending - ascending;
}

function distinctDigits(number: number): number {
  return new Set(String(number).padStart(4, "0").split("")).size;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function head(list: number[], count: number): number[] {
  return list.slice(0, Math.min(count, list.length));
}

function fmt(list: number[]): string {
  return `[${list.join(", ")}]`;
}

function sameList(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** Java TreeMap.toString style: {k=v, k=v} with ascending keys. */
function fmtMap(map: Map<number, number>): string {
  const keys = [...map.keys()].sort((a, b) => a - b);
  return `{${keys.map((k) => `${k}=${map.get(k)}`).join(", ")}}`;
}

function main(): void {
  const result = kaprekarSequence(1234);
  check(1, sameList(result, [1234, 3087, 8352, 6174]), `prompt trace for 1234 | Got: ${fmt(result)}`);
  check(2, kaprekarSteps(1234) === 3, `the prompt: 1234 takes three steps | Got: ${kaprekarSteps(1234)}`);

  check(3, kaprekarSteps(6174) === 0, "the constant itself needs no steps");
  check(
    4,
    kaprekarStep(3087) === 8352 && kaprekarStep(8352) === 6174 && kaprekarStep(6174) === 6174,
    "single steps from the prompt, and 6174 is a fixed point",
  );

  const steps = kaprekarSteps(1);
  const one = kaprekarSequence(1);
  check(
    5,
    sameList(one.slice(0, 2), [1, 999]) && steps === one.length - 1,
    `1 is read as 0001: 1000 - 0001 = 999 | Got: ${fmt(head(one, 3))}`,
  );

  const errors: number[] = [];
  for (const number of [0, 1111, 2222, 9999, -5, 10000]) {
    try {
      kaprekarSteps(number);
      errors.push(number);
    } catch (e: unknown) {
      // expected
    }
  }
  check(
    6,
    errors.length === 0,
    `repdigits (never reach 6174) and out-of-range numbers raise an Error | Accepted: ${fmt(errors)}`,
  );

  const valid: number[] = [];
  for (let n = 0; n < 10000; n++) {
    if (distinctDigits(n) > 1) {
      valid.push(n);
    }
  }
  const counts = new Map<number, number>();
  let longest = 0;
  for (const n of valid) {
    const s = kaprekarSteps(n);
    counts.set(n, s);
    longest = Math.max(longest, s);
  }
  check(
    7,
    valid.length === 9990 && longest === 7,
    `all 9990 numbers with two or more distinct digits reach 6174, in at most 7 steps | Longest: ${longest}`,
  );

  let bad: number[] = [];
  for (let n = 0; n < 10000; n++) {
    if (kaprekarStep(n) !== kaprekarStepByArithmetic(n)) {
      bad.push(n);
    }
  }
  check(8, bad.length === 0, `one step equals the arithmetic oracle for every number 0..9999 | Bad: ${fmt(head(bad, 3))}`);

  bad = [];
  for (const n of valid) {
    const sequence = kaprekarSequence(n);
    let occurrences = 0;
    for (const value of sequence) {
      if (value === KAPREKAR_CONSTANT) {
        occurrences++;
      }
    }
    if (sequence[sequence.length - 1] !== KAPREKAR_CONSTANT || occurrences !== 1) {
      bad.push(n);
    }
  }
  check(9, bad.length === 0, `every trace ends at 6174, reached for the first time at its end | Bad: ${fmt(head(bad, 3))}`);

  const histogram = new Map<number, number>();
  for (const s of counts.values()) {
    histogram.set(s, (histogram.get(s) ?? 0) + 1);
  }
  let total = 0;
  for (const c of histogram.values()) {
    total += c;
  }
  check(
    10,
    total === 9990 && histogram.get(0) === 1 && (histogram.get(7) ?? 0) > 0,
    `step-count histogram over all valid inputs: ${fmtMap(histogram)}`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
