/*
 * This problem was asked by Amazon.
 *
 * Write a function that takes a natural number as input and returns the number of digits the input has.
 *
 * Constraint: don't use any loops.
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// SOLUTION-BEGIN (the loop-free scan in the test suite looks at the source between the two markers)

/**
 * The decimal representation of n is a string, and its length is the answer: `n.toString().length`.
 * No loop appears in the source, and 0 correctly has one digit. Natural numbers only (a negative or null
 * input throws Error). The input is a bigint because Python's ints are unbounded; unlike CPython 3.11+,
 * there is no limit on the size of a number converted to text, so the arithmetic version below is not
 * needed as a fallback and is provided as an alternative.
 *
 * Time Complexity: O(d^2) for d digits in bigint's conversion to text (O(d) for ordinary sizes)
 * Space Complexity: O(d)
 */
function countDigits(n: bigint | null): number {
  requireNatural(n);
  return n.toString().length;
}

/**
 * The arithmetic route: a positive n has floor(log10(n)) + 1 digits. A floating-point log10 can be off by one
 * right at a power of ten for very large numbers, so the estimate d is verified with exact integer comparisons
 * against 10^(d-1) <= n < 10^d and corrected by one step each way (no loop: the error is never more than one).
 * n = 0 is handled separately because log10(0) is undefined. bigint has no log10, so log10 is taken of the
 * top 60 bits and the dropped bits are added back as `shift * log10(2)` (this also works for numbers far
 * beyond the range of a double).
 *
 * Time Complexity: O(1) arithmetic operations on d-digit integers (big powers cost more)
 * Space Complexity: O(1)
 */
function countDigitsLog(n: bigint | null): number {
  requireNatural(n);
  if (n === 0n) {
    return 1;
  }
  const shift = Math.max(0, n.toString(2).length - 60);
  const log10 = Math.log10(Number(n >> BigInt(shift))) + shift * Math.log10(2);
  let d = Math.trunc(log10) + 1;
  d -= 10n ** BigInt(d - 1) > n ? 1 : 0;      // estimate too high by one
  d += 10n ** BigInt(d) <= n ? 1 : 0;         // estimate too low by one
  return d;
}

/** The same count by recursion (still no loop): every division by ten drops one digit. */
function countDigitsRecursive(n: bigint | null): number {
  requireNatural(n);
  return n < 10n ? 1 : 1 + countDigitsRecursive(n / 10n);
}

function requireNatural(n: bigint | null): asserts n is bigint {
  if (n === null || n < 0n) {
    throw new Error("n must be a natural number (0 or a positive integer)");
  }
}

// SOLUTION-END

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function pow10(exponent: number): bigint {
  return 10n ** BigInt(exponent);
}

/** Removes block and line comments and string literals so only code remains. */
function stripCommentsAndStrings(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\/\/[^\n]*/g, " ").replace(/"(\\.|[^"\\])*"/g, "\"\"");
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

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

/** Uniform random non-negative bigint of at most `bits` bits (like new BigInteger(bits, rnd)). */
function randomBits(rng: () => number, bits: number): bigint {
  let result = 0n;
  let remaining = bits;
  while (remaining > 0) {
    const chunk = Math.min(remaining, 24);
    result = (result << BigInt(chunk)) | BigInt(nextInt(rng, 1 << chunk));
    remaining -= chunk;
  }
  return result;
}

function main(): void {
  const testCases: [bigint, number][] = [[0n, 1], [1n, 1], [9n, 1], [10n, 2], [99n, 2], [100n, 3], [12345n, 5],
    [999999n, 6], [1_000_000_000_000_000_000n, 19], [999_999_999_999_999_999n, 18]];
  let number = 0;
  for (const [n, expected] of testCases) {
    number++;
    const results = [countDigits(n), countDigitsLog(n), countDigitsRecursive(n)];
    check(number, results[0] === expected && results[1] === expected && results[2] === expected,
      `n=${n} | Expected: ${expected}, Got: [${results.join(", ")}]`);
  }

  number++;
  // The Python test inspects the AST; here the source text of the solution functions is scanned instead.
  const path = fileURLToPath(import.meta.url);
  try {
    const source = readFileSync(path, "utf8");
    const begin = source.indexOf("// SOLUTION-" + "BEGIN");
    const end = source.indexOf("// SOLUTION-" + "END");
    if (begin < 0 || end < begin) {
      throw new Error("solution markers not found");
    }
    const code = stripCommentsAndStrings(source.substring(begin, end));
    const loopFree = !/\b(for|while|do)\b|\.forEach\(|\.map\(|\.reduce\(|\.from\(/.test(code);
    check(number, loopFree,
      "the solution functions contain no for/while/do loops or iteration helpers (checked on the source)");
  } catch (e: unknown) {
    check(number, false, `the solution functions contain no loops (source scan failed: ${String(e)})`);
  }

  number++;
  const bad: bigint[] = [];
  for (let exponent = 0; exponent < 400; exponent++) {
    for (const n of [pow10(exponent) - 1n, pow10(exponent), pow10(exponent) + 1n]) {
      if (countDigitsLog(n) !== n.toString().length) {
        bad.push(n);
      }
    }
  }
  check(number, bad.length === 0, "the log10 version is exact on, just below and just above every power of ten up to 10^399"
    + ` | Bad: ${bad.length}`);

  number++;
  const rng = mulberry32(181);
  let mismatches = 0;
  for (let round = 0; round < 3000; round++) {
    const bound = pow10(nextInt(rng, 60) + 1) + 1n;
    const n = randomBits(rng, bound.toString(2).length + 8) % bound;
    let digits = 0;
    let m = n;
    while (true) {                       // the test itself may loop: this is the independent count
      digits++;
      m = m / 10n;
      if (m === 0n) {
        break;
      }
    }
    if (!(countDigits(n) === digits && countDigitsLog(n) === digits)) {
      mismatches++;
    }
  }
  check(number, mismatches === 0, `3000 seeded random numbers up to 60 digits agree with a counting loop | Bad: ${mismatches}`);

  number++;
  const huge = [pow10(5000), pow10(5000) - 1n, pow10(20000) + 1n];
  const expectedDigits = [5001, 5000, 20001];
  let ok = true;
  let got = "";
  for (let i = 0; i < huge.length; i++) {
    const a = countDigits(huge[i]);
    const b = countDigitsLog(huge[i]);
    ok = ok && a === expectedDigits[i] && b === expectedDigits[i];
    got += `(${a}, ${b}) `;
  }
  check(number, ok, `huge numbers still work (10^5000, 10^5000 - 1, 10^20000 + 1) | Got: ${got.trim()}`);

  number++;
  const accepted: string[] = [];
  const badInputs: (bigint | null)[] = [-1n, null, -(2n ** 63n), -pow10(50)];
  const names = ["countDigits", "countDigitsLog", "countDigitsRecursive"];
  for (const badInput of badInputs) {
    for (let f = 0; f < names.length; f++) {
      try {
        const ignored = f === 0 ? countDigits(badInput) : f === 1 ? countDigitsLog(badInput) : countDigitsRecursive(badInput);
        accepted.push(`${names[f]}(${badInput}) -> ${ignored}`);
      } catch (e: unknown) {
        // the expected outcome
        if (!(e instanceof Error)) {
          throw e;
        }
      }
    }
  }
  check(number, accepted.length === 0, "negative and null input raise IllegalArgumentException (the type checks of the Python "
    + `test have no TypeScript equivalent) | Accepted: [${accepted.join(", ")}]`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
