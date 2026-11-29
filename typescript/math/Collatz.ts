/*
 * This problem was asked by Apple.
 *
 * A Collatz sequence in mathematics can be defined as follows. Starting
 * with any positive integer:
 *
 * if n is even, the next number in the sequence is n / 2
 * if n is odd, the next number in the sequence is 3n + 1
 * It is conjectured that every such sequence eventually reaches the number
 * 1. Test this conjecture.
 *
 * Bonus: What input n <= 1000000 gives the longest sequence?
 */

export {};

/** Result of longestCollatzStart(): the start value and its number of terms. */
class Longest {
  readonly start: number;
  readonly terms: number;

  constructor(start: number, terms: number) {
    this.start = start;
    this.terms = terms;
  }

  equals(other: Longest): boolean {
    return this.start === other.start && this.terms === other.terms;
  }

  toString(): string {
    return `Longest[start=${this.start}, terms=${this.terms}]`;
  }
}

const LONG_MIN = -(2n ** 63n);
const LONG_MAX = 2n ** 63n - 1n;

/** Next term using 64-bit bigint arithmetic; throws RangeError where Java's Math.multiplyExact/addExact would overflow. */
function nextBig(n: bigint): bigint {
  if (n % 2n === 0n) {
    return n / 2n;
  }
  const tripled = 3n * n;
  if (tripled < LONG_MIN || tripled > LONG_MAX) {
    throw new RangeError("long overflow");
  }
  const result = tripled + 1n;
  if (result > LONG_MAX) {
    throw new RangeError("long overflow");
  }
  return result;
}

/**
 * Next term as a plain number; callers only use this for values below 2^53 (the walk from any start up to
 * a few million peaks near 10^11, far below), and it throws RangeError instead of silently losing precision.
 */
function nextNum(n: number): number {
  if (n % 2 === 0) {
    return n / 2;
  }
  const result = 3 * n + 1;
  if (!Number.isSafeInteger(result)) {
    throw new RangeError("overflow");
  }
  return result;
}

/**
 * The full sequence from n down to 1 (n and 1 included). Values are held as 64-bit bigints; a
 * RangeError is thrown if a term would overflow a long.
 *
 * Time Complexity: O(length of the sequence)
 * Space Complexity: O(length of the sequence)
 *
 * Throws Error if n is below 1.
 */
function collatzSequence(n: bigint): bigint[] {
  if (n < 1n) {
    throw new Error("n must be a positive integer");
  }
  const sequence: bigint[] = [n];
  while (n !== 1n) {
    n = nextBig(n);
    sequence.push(n);
  }
  return sequence;
}

/**
 * Number of terms (n and 1 included, so steps + 1) of the Collatz sequence of every n in 1..limit, as an
 * array indexed by n (index 0 is unused and left at 0).
 *
 * Memoisation: a sequence started at n needs no further work once it drops below n, because the length
 * for that smaller value is already stored. Only the part above n is walked, then the stored length is added;
 * the walk is recorded and unwound so every visited value below the limit is cached too.
 *
 * Time Complexity: O(limit * small constant)
 * Space Complexity: O(limit)
 */
function collatzLengths(limit: number): Int32Array {
  if (limit < 0) {
    throw new Error("limit must not be negative");
  }
  const lengths = new Int32Array(limit + 1);
  if (limit >= 1) {
    lengths[1] = 1;
  }
  const path: number[] = [];
  for (let start = 2; start <= limit; start++) {
    path.length = 0;
    let n = start;
    while (n > limit || lengths[n] === 0) {
      path.push(n);
      n = nextNum(n);
    }
    const known = lengths[n];
    const size = path.length;
    for (let offset = 1; offset <= size; offset++) {
      const value = path[size - offset];
      if (value <= limit) {
        lengths[value] = known + offset;
      }
    }
  }
  return lengths;
}

/** The start and term count with the most terms among 1..limit; the smallest start wins a tie. */
function longestCollatzStart(limit: number): Longest {
  if (limit < 1) {
    throw new Error("limit must be at least 1");
  }
  const lengths = collatzLengths(limit);
  let best = 1;
  for (let n = 2; n <= limit; n++) {
    if (lengths[n] > lengths[best]) {
      best = n;
    }
  }
  return new Longest(best, lengths[best]);
}

/**
 * Checks that every n in 1..limit reaches 1. A sequence that reached 1 ended, so a finished memoised table
 * is the proof; a hypothetical infinite loop would simply never return. Returns true when done. This can
 * only ever confirm the conjecture for a finite range, never prove it.
 */
function testConjecture(limit: number): boolean {
  const lengths = collatzLengths(limit);
  for (let n = 1; n <= limit; n++) {
    if (lengths[n] <= 0) {
      return false;
    }
  }
  return true;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java List.toString style with Long values: [6, 3]. */
function fmtList(values: (number | bigint)[]): string {
  return `[${values.join(", ")}]`;
}

function main(): void {
  const result = collatzSequence(6n);
  check(1, JSON.stringify(result.map(String)) === JSON.stringify(["6", "3", "10", "5", "16", "8", "4", "2", "1"]),
    `sequence of 6 | Got: ${fmtList(result)}`);
  const one = collatzSequence(1n);
  check(2, one.length === 1 && one[0] === 1n, "sequence of 1 is just [1]");

  const length27 = collatzSequence(27n).length;
  check(3, length27 === 112, `27 takes 111 steps, 112 terms | Expected: 112, Got: ${length27}`);

  const lengths = collatzLengths(100000);
  const bad: number[] = [];
  for (let n = 1; n <= 100000; n += 7) {
    if (lengths[n] !== collatzSequence(BigInt(n)).length) {
      bad.push(n);
    }
  }
  check(4, bad.length === 0, `memoised lengths match direct walks for every 7th n up to 100000 | Bad: ${fmtList(bad.slice(0, 3))}`);

  check(5, testConjecture(100000), "every n up to 100000 reaches 1");

  const small = longestCollatzStart(30);
  let expectedStart = 1;
  let expectedTerms = 1;
  for (let n = 1; n <= 30; n++) {
    const terms = collatzSequence(BigInt(n)).length;
    if (terms > expectedTerms) {
      expectedStart = n;
      expectedTerms = terms;
    }
  }
  check(6, small.equals(new Longest(expectedStart, expectedTerms)) && small.equals(new Longest(27, 112)),
    `longest start up to 30 is 27 | Got: ${small}`);

  const big = longestCollatzStart(1000000);
  const direct = collatzSequence(BigInt(big.start)).length;
  check(7, big.terms === direct, `bonus, n <= 1,000,000: start ${big.start} has ${big.terms}`
    + ` terms (${big.terms - 1} steps), confirmed by a direct walk | Got: ${direct}`);

  // No other start in a sample beats it; the memo table covers all of them in test 7.
  const all = collatzLengths(1000000);
  let max = 0;
  let allReach = true;
  for (let n = 1; n <= 1000000; n++) {
    max = Math.max(max, all[n]);
    allReach = allReach && all[n] > 0;
  }
  check(8, max === big.terms && allReach, "no start up to 1,000,000 is longer and all reach 1");

  let threw = false;
  try {
    collatzSequence(0n);
  } catch (e: unknown) {
    threw = e instanceof Error;
  }
  check(9, threw, "zero raises IllegalArgumentException (it would loop forever)");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
