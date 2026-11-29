/*
 * This problem was asked by Apple.
 *
 * Gray code is a binary code where each successive value differ in only
 * one bit, as well as when wrapping around. Gray code is common in
 * hardware so that we don't see temporary spurious values during
 * transitions.
 *
 * Given a number of bits n, generate a possible gray code for it.
 *
 * For example, for n = 2, one gray code would be [00, 01, 11, 10].
 */

export {};

class IllegalArgumentError extends Error {}

/** Number of 1-bits in the 32-bit two's complement form of n (like Integer.bitCount). */
function bitCount32(n: number): number {
  let x = n | 0;
  let count = 0;
  while (x !== 0) {
    x &= x - 1;
    count++;
  }
  return count;
}

/** Java-style `[a, b]` list formatting. */
function fmt(items: ArrayLike<number | string>): string {
  return `[${Array.from(items).join(", ")}]`;
}

function arraysEqual<T>(a: readonly T[], b: readonly T[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      return false;
    }
  }
  return true;
}

/**
 * The i-th Gray code is `i ^ (i >> 1)`: flipping the bit that changes between i and i + 1 in the binary
 * counter turns every step into a single-bit change, and the last value (100..0 -> 10..0 pattern) differs
 * from the first (0) in exactly one bit, so it wraps too.
 *
 * Returns the 2^n codes as 32-bit ints (format them with toBitStrings for n-bit strings).
 * n = 0 gives [0]. A negative n throws IllegalArgumentError, and so does n above 30 because the
 * 2^n codes would not fit in a Java array of ints (the cap is kept for parity with the Java version).
 *
 * Time Complexity: O(2^n)
 * Space Complexity: O(2^n)
 */
function grayCode(n: number): number[] {
  if (n < 0) {
    throw new IllegalArgumentError("n must be non-negative");
  }
  if (n > 30) {
    throw new IllegalArgumentError("n must be at most 30");
  }
  const size = 1 << n;
  const codes: number[] = [];
  for (let i = 0; i < size; i++) {
    codes.push(i ^ (i >> 1));
  }
  return codes;
}

/** Formats each code as a zero-padded n-bit binary string (the empty string when n = 0). */
function toBitStrings(codes: number[], n: number): string[] {
  const result: string[] = [];
  for (const code of codes) {
    if (n > 0) {
      const bits = (code >>> 0).toString(2);
      result.push("0".repeat(Math.max(0, n - bits.length)) + bits);
    } else {
      result.push("");
    }
  }
  return result;
}

/** Independent check of the defining properties, including wrap-around. */
function isValidGrayCode(codes: number[], n: number): boolean {
  if (n < 0 || n > 30 || codes.length !== 1 << n) {
    return false;
  }
  const distinct = new Set<number>();
  for (const c of codes) {
    distinct.add(c);
  }
  if (distinct.size !== codes.length) {
    return false;
  }
  for (const c of codes) {
    if (c < 0 || c >= 1 << n) {
      return false;
    }
  }
  for (let i = 0; i < codes.length; i++) {
    const next = codes[(i + 1) % codes.length];
    const differingBits = bitCount32(codes[i] ^ next);
    if (codes.length > 1 && differingBits !== 1) {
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

function main(): void {
  let result = toBitStrings(grayCode(2), 2);
  check(1, arraysEqual(result, ["00", "01", "11", "10"]),
    `n=2 matches the prompt | Expected: [00, 01, 11, 10], Got: ${fmt(result)}`);

  result = toBitStrings(grayCode(3), 3);
  const expected = ["000", "001", "011", "010", "110", "111", "101", "100"];
  check(2, arraysEqual(result, expected), `n=3 | Expected: ${fmt(expected)}, Got: ${fmt(result)}`);

  check(3, arraysEqual(grayCode(1), [0, 1]), `n=1 | Got: ${fmt(grayCode(1))}`);
  check(4, arraysEqual(grayCode(0), [0]), `n=0 | Got: ${fmt(grayCode(0))}`);

  let ok = true;
  for (let n = 0; n <= 10; n++) {
    ok = ok && isValidGrayCode(grayCode(n), n);
  }
  check(5, ok, "n=0..10 are valid Gray codes: all distinct, one-bit steps, wraps around");

  // The validator itself must reject a bad sequence (plain binary counting).
  check(6, !isValidGrayCode([0, 1, 2, 3], 2), "validator rejects plain binary 0,1,2,3");

  let threw = false;
  try {
    grayCode(-1);
  } catch (e: unknown) {
    threw = e instanceof IllegalArgumentError;
  }
  check(7, threw, "n=-1 raises IllegalArgumentException");

  // Java-specific: the codes live in an int[], so n is capped.
  threw = false;
  try {
    grayCode(31);
  } catch (e: unknown) {
    threw = e instanceof IllegalArgumentError;
  }
  check(8, threw, "n=31 (more codes than a Java array can hold) raises IllegalArgumentException");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
