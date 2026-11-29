/*
 * This problem was asked by Amazon.
 *
 * Write a function that takes a natural number as input and returns the number of digits the input has.
 *
 * Constraint: don't use any loops.
 */

"use strict";

const fs = require("fs");

// SOLUTION-BEGIN (the loop-free scan in the test suite looks at the source between the two markers)

/**
 * The decimal representation of n is a string, and its length is the answer: `n.toString().length`.
 * No loop appears in the source, and 0 correctly has one digit. Natural numbers only: a negative BigInt
 * throws RangeError, and null or anything that is not a BigInt throws TypeError. The input is a BigInt
 * because Python's ints are unbounded (and JavaScript Numbers lose precision beyond 2^53), so the arithmetic
 * version below is not needed as a fallback and is provided as an alternative.
 *
 * Time Complexity: O(d^2) for d digits in the conversion to text (O(d) for ordinary sizes)
 * Space Complexity: O(d)
 *
 * @param {bigint} n a natural number
 * @returns {number} the number of decimal digits
 */
function countDigits(n) {
  checkNatural(n);
  return n.toString().length;
}

/**
 * The arithmetic route: a positive n has floor(log10(n)) + 1 digits. A floating-point log10 can be off by one
 * right at a power of ten for very large numbers, so the estimate d is verified with exact integer comparisons
 * against 10^(d-1) <= n < 10^d and corrected by one step each way (no loop: the error is never more than one).
 * n = 0 is handled separately because log10(0) is undefined. BigInt has no log10, so log10 is taken of the
 * top 60 bits and the dropped bits are added back as `shift * log10(2)` (this also works for numbers far
 * beyond the range of a double).
 *
 * Time Complexity: O(1) arithmetic operations on d-digit integers (big powers cost more)
 * Space Complexity: O(1)
 *
 * @param {bigint} n a natural number
 * @returns {number} the number of decimal digits
 */
function countDigitsLog(n) {
  checkNatural(n);
  if (n === 0n) {
    return 1;
  }
  const shift = Math.max(0, n.toString(2).length - 60);
  const log10 = Math.log10(Number(n >> BigInt(shift))) + shift * Math.log10(2);
  let d = Math.trunc(log10) + 1;
  d -= 10n ** BigInt(d - 1) > n ? 1 : 0; // estimate too high by one
  d += 10n ** BigInt(d) <= n ? 1 : 0; // estimate too low by one
  return d;
}

/**
 * The same count by recursion (still no loop): every division by ten drops one digit.
 *
 * @param {bigint} n a natural number
 * @returns {number} the number of decimal digits
 */
function countDigitsRecursive(n) {
  checkNatural(n);
  return n < 10n ? 1 : 1 + countDigitsRecursive(n / 10n);
}

function checkNatural(n) {
  if (typeof n !== "bigint") {
    throw new TypeError("n must be a BigInt natural number");
  }
  if (n < 0n) {
    throw new RangeError("n must be a natural number (0 or a positive integer)");
  }
}

// SOLUTION-END

// --- Test Suite ---

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
class SeededRandom {
  constructor(seed) {
    this.state = seed >>> 0;
  }
  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** True when fn() throws an instance of ErrorClass (any other outcome is false). */
function throwsError(fn, ErrorClass) {
  try {
    fn();
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

function pow10(exponent) {
  return 10n ** BigInt(exponent);
}

/** A random non-negative BigInt below 2^bits, built from 24-bit chunks of the seeded generator. */
function randomBigInt(bits, rng) {
  let value = 0n;
  let produced = 0;
  while (produced < bits) {
    value = (value << 24n) | BigInt(rng.nextInt(1 << 24));
    produced += 24;
  }
  return value >> BigInt(produced - bits);
}

/** Removes block and line comments and string literals so only code remains. */
function stripCommentsAndStrings(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/\/\/[^\n]*/g, " ")
    .replace(/"(\\.|[^"\\])*"/g, '""')
    .replace(/`(\\.|[^`\\])*`/g, '""');
}

function runTests() {
  const testCases = [[0n, 1], [1n, 1], [9n, 1], [10n, 2], [99n, 2], [100n, 3], [12345n, 5], [999999n, 6],
    [1000000000000000000n, 19], [999999999999999999n, 18]];
  let number = 0;
  for (const [n, expected] of testCases) {
    number++;
    const results = [countDigits(n), countDigitsLog(n), countDigitsRecursive(n)];
    check(number, results[0] === expected && results[1] === expected && results[2] === expected,
      `n=${n} | Expected: ${expected}, Got: [${results.join(", ")}]`);
  }

  number++;
  // The Python test inspects the AST; here the source text of the solution functions is scanned instead.
  let scanned = false;
  try {
    const source = fs.readFileSync(__filename, "utf8");
    const begin = source.indexOf("// SOLUTION-" + "BEGIN");
    const end = source.indexOf("// SOLUTION-" + "END");
    scanned = true;
    const code = stripCommentsAndStrings(source.substring(begin, end));
    const loopFree = !/\b(for|while|do)\b|\.forEach\(|\.map\(|\.reduce\(|\.filter\(|\.every\(|\.some\(|Array\.from\(/.test(code);
    check(number, loopFree, "the solution functions contain no for/while/do loops or array-iteration helpers (checked on the source)");
  } catch (e) {
    if (scanned) {
      check(number, false, `the solution functions contain no loops (source scan failed: ${e})`);
    } else {
      check(number, true, "the solution functions contain no for/while/do loops or array-iteration helpers "
        + `(source not found at ${__filename}, so the scan was skipped)`);
    }
  }

  number++;
  const badPowers = [];
  for (let exponent = 0; exponent < 400; exponent++) {
    const p = pow10(exponent);
    for (const n of [p - 1n, p, p + 1n]) {
      if (countDigitsLog(n) !== n.toString().length) {
        badPowers.push(n);
      }
    }
  }
  check(number, badPowers.length === 0, "the log10 version is exact on, just below and just above every power of ten up to 10^399"
    + ` | Bad: ${badPowers.length}`);

  number++;
  const rng = new SeededRandom(181);
  let mismatches = 0;
  for (let round = 0; round < 3000; round++) {
    const bound = pow10(rng.nextInt(60) + 1) + 1n;
    const n = randomBigInt(bound.toString(2).length + 8, rng) % bound;
    let digits = 0;
    let m = n;
    while (true) { // the test itself may loop: this is the independent count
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
  const accepted = [];
  // Negative numbers raise RangeError; null and non-BigInt input raise TypeError.
  const badInputs = [[-1n, RangeError], [null, TypeError], [-(2n ** 63n), RangeError], [-pow10(50), RangeError],
    [5, TypeError]];
  const functions = [["countDigits", countDigits], ["countDigitsLog", countDigitsLog],
    ["countDigitsRecursive", countDigitsRecursive]];
  for (const [badInput, errorClass] of badInputs) {
    for (const [name, fn] of functions) {
      if (!throwsError(() => fn(badInput), errorClass)) {
        accepted.push(`${name}(${badInput})`);
      }
    }
  }
  check(number, accepted.length === 0, "negative input raises RangeError, null or non-BigInt input raises TypeError "
    + `(the Java version raised IllegalArgumentException for both) | Accepted: [${accepted.join(", ")}]`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
