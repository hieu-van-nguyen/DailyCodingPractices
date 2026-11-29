/*
 * This problem was asked by Oracle.
 *
 * We say a number is sparse if there are no adjacent ones in its binary
 * representation. For example, 21 (10101) is sparse, but 22 (10110) is not.
 * For a given input N, find the smallest sparse number greater than or equal
 * to N.
 *
 * Do this in faster than O(N log N) time
 */

export {};

class IllegalArgumentError extends Error {}
class ArithmeticError extends Error {}

/** Bit length of a non-negative bigint (0 for 0n). */
function bitLength(x: bigint): number {
  return x === 0n ? 0 : x.toString(2).length;
}

/**
 * Find the highest pair of adjacent 1s, at bits i + 1 and i. Every number from n up to the next multiple of
 * 2^(i + 2) still contains that pair (the bits above are unchanged and the pair itself can only be cleared by
 * carrying out of bit i + 1), so nothing in that range can be sparse; jump straight to the multiple by
 * clearing all bits below i + 2 and adding 1 at bit i + 2. The carry may create a new adjacent pair higher
 * up, so repeat. Each round moves the highest violation up by at least one bit, so there are at most about
 * log2(n) rounds, each O(log n): O(log^2 n) overall, far faster than testing every number.
 *
 * A negative n throws an IllegalArgumentError. The largest sparse 64-bit signed long is 0x5555555555555555,
 * so for n above that the answer (2^63) does not fit and an ArithmeticError is thrown; the unbounded
 * nextSparseBigInteger has no such limit. Java's long is modelled as a bigint wrapped with BigInt.asIntN(64, x).
 *
 * Time Complexity: O(log^2 n)
 * Space Complexity: O(1)
 */
function nextSparse(n: bigint): bigint {
  if (n < 0n) {
    throw new IllegalArgumentError("n must be non-negative");
  }
  n = BigInt.asIntN(64, n);

  while (true) {
    const pair: bigint = n & (n >> 1n); // bit i is set where bits i and i + 1 are both 1
    if (pair === 0n) {
      return n;
    }
    const i: number = bitLength(pair) - 1; // highest such position
    const shift = BigInt(i + 2);
    const next: bigint = BigInt.asIntN(64, ((n >> shift) + 1n) << shift);
    if (next < 0n) {
      throw new ArithmeticError("the next sparse number does not fit in a long");
    }
    n = next;
  }
}

/** The same algorithm for arbitrarily large non-negative integers. */
function nextSparseBigInteger(n: bigint): bigint {
  if (n < 0n) {
    throw new IllegalArgumentError("n must be non-negative");
  }

  while (true) {
    const pair: bigint = n & (n >> 1n);
    if (pair === 0n) {
      return n;
    }
    const shift = BigInt(bitLength(pair) + 1); // highest position i is bitLength - 1, shift = i + 2
    n = ((n >> shift) + 1n) << shift;
  }
}

function isSparse(n: bigint): boolean {
  return (n & (n >> 1n)) === 0n;
}

/** Independent oracle: test n, n + 1, ... in turn (the slow way the prompt wants to avoid). */
function nextSparseBruteForce(n: bigint): bigint {
  while (n.toString(2).includes("11")) {
    // "11" occurs in the text of the binary form
    n++;
  }
  return n;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function fmtList(items: bigint[]): string {
  return `[${items.join(", ")}]`;
}

function main(): void {
  const testCases: [bigint, bigint][] = [
    [21n, 21n], // 10101 already sparse
    [22n, 32n], // 10110 -> next sparse is 100000
    [0n, 0n],
    [1n, 1n],
    [2n, 2n],
    [3n, 4n], // 11 -> 100
    [6n, 8n], // 110 -> 1000
    [11n, 16n], // 1011
    [12n, 16n], // 1100
    [38n, 40n], // 100110 -> 101000
    [44n, 64n], // 101100 -> 1000000 (the carry makes a new 11 on the way)
    [1n << 40n, 1n << 40n],
    [(1n << 40n) - 1n, 1n << 40n], // forty 1s
  ];

  let number = 0;
  for (const testCase of testCases) {
    number++;
    const result = nextSparse(testCase[0]);
    const bigResult = nextSparseBigInteger(testCase[0]);
    check(
      number,
      result === testCase[1] && isSparse(result) && bigResult === testCase[1],
      `n=${testCase[0]} | Expected: ${testCase[1]}, Got: ${result}`,
    );
  }

  number++;
  const bad: bigint[] = [];
  for (let k = 0; k < 40000; k++) {
    const n = BigInt(k);
    const oracle = nextSparseBruteForce(n);
    if (nextSparse(n) !== oracle || nextSparseBigInteger(n) !== oracle) {
      bad.push(n);
    }
  }
  check(number, bad.length === 0, `0..39999 match the incrementing oracle | Bad: ${fmtList(bad.slice(0, 3))}`);

  number++;
  const big: bigint = (1n << 200n) - 1n;
  const bigAnswer = nextSparseBigInteger(big);
  check(
    number,
    bigAnswer === 1n << 200n && isSparse(bigAnswer),
    "a 200-bit input is handled instantly without scanning",
  );

  number++;
  let threw = false;
  let threwBig = false;
  try {
    nextSparse(-1n);
  } catch (e: unknown) {
    threw = e instanceof IllegalArgumentError;
  }
  try {
    nextSparseBigInteger(-1n);
  } catch (e: unknown) {
    threwBig = e instanceof IllegalArgumentError;
  }
  check(number, threw && threwBig, "negative input raises IllegalArgumentException");

  // Java-specific: the long overload stops at the largest sparse long and reports overflow beyond it.
  number++;
  const largestSparse = 0x5555555555555555n;
  let overflowed = false;
  try {
    nextSparse(largestSparse + 1n);
  } catch (e: unknown) {
    overflowed = e instanceof ArithmeticError;
  }
  const beyond = nextSparseBigInteger(largestSparse + 1n);
  check(
    number,
    nextSparse(largestSparse) === largestSparse && overflowed && beyond === 1n << 63n,
    "0x5555555555555555 is its own answer; one more needs 2^63, which throws ArithmeticException for longs",
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
