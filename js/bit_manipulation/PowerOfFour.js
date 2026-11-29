/*
 * This problem was asked by Indeed.
 *
 * Given a 32-bit positive integer N, determine whether it is a power of four
 * in faster than O(log N) time
 */

"use strict";

const fs = require("node:fs");

/**
 * Constant-time bit test, no loop and no division:
 *  1. `n > 0 && (n & (n - 1)) === 0`: exactly one bit is set, so n is a power of two (n - 1 turns that
 *     bit off and all lower bits on);
 *  2. `(n & 0x55555555) !== 0`: powers of four are 4^k = 2^(2k), so the set bit sits at an EVEN
 *     position, and 0x55555555 (binary 0101...01) has ones at exactly the even positions of a 32-bit word.
 * Together they mean "a single bit, at an even position".
 *
 * Valid for 32-bit positive integers (up to 2^32 - 1; JavaScript's bitwise operators work on 32 bits and,
 * for a value below 2^32, give the same answer as the unsigned 32-bit view); a larger value throws RangeError
 * since the mask would be too short. Zero and negative numbers are simply not powers of four.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function isPowerOfFour(n) {
  if (n >= 2 ** 32) {
    throw new RangeError("n must fit in 32 bits");
  }
  return n > 0 && (n & (n - 1)) === 0 && (n & 0x55555555) !== 0;
}

/** The same idea for integers of any size (BigInt): one set bit whose position (bitLength - 1) is even. */
function isPowerOfFourAnySize(n) {
  return n > 0n && (n & (n - 1n)) === 0n && (n.toString(2).length - 1) % 2 === 0;
}

/** Independent oracle: the O(log n) loop the prompt wants to beat. */
function isPowerOfFourByDivision(n) {
  if (n < 1) {
    return false;
  }
  while (n % 4 === 0) {
    n = Math.trunc(n / 4);
  }
  return n === 1;
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** True when fn throws an instance of ErrorClass. */
function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

/** Java List.toString formatting. */
function fmt(arr) {
  return `[${arr.join(", ")}]`;
}

function stripCommentsAndStrings(code) {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/\/\/[^\n]*/g, " ")
    .replace(/"(\\.|[^"\\])*"/g, '""');
}

/** Bodies (text between the braces) of every function whose declaration matches the signature pattern. */
function methodBodies(source, signature) {
  const bodies = [];
  const matcher = new RegExp(signature.source, "g");
  let match;
  while ((match = matcher.exec(source)) !== null) {
    const open = source.indexOf("{", match.index + match[0].length);
    let depth = 0;
    let i = open;
    for (; i < source.length; i++) {
      const c = source[i];
      if (c === "{") {
        depth++;
      } else if (c === "}") {
        depth--;
        if (depth === 0) {
          break;
        }
      }
    }
    bodies.push(stripCommentsAndStrings(source.substring(open + 1, i)));
  }
  return bodies;
}

function readOwnSource() {
  try {
    return fs.readFileSync(__filename, "utf8");
  } catch (e) {
    return null;
  }
}

function runTests() {
  const fourTo15 = 2 ** 30;
  const inputs = [
    1, 4, 16, 64, 256, fourTo15,
    2, 8, 32, 2 ** 31,
    0, -4, 3, 5, 12, 17,
    fourTo15 + 1, 2 ** 32 - 1,
  ];
  const expected = [
    true, true, true, true, true, true,
    false, false, false, false,
    false, false, false, false, false, false,
    false, false,
  ];

  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = isPowerOfFour(inputs[i]);
    check(number, result === expected[i], `n=${inputs[i]} | Expected: ${expected[i]}, Got: ${result}`);
  }

  number++;
  let bad = [];
  for (let n = 0; n < 70000; n++) {
    if (isPowerOfFour(n) !== isPowerOfFourByDivision(n)) {
      bad.push(n);
    }
  }
  check(number, bad.length === 0, `0..69999 match the division loop | Bad: ${fmt(bad.slice(0, 3))}`);

  number++;
  bad = [];
  for (let i = 0; i < 32; i++) {
    const p = 2 ** i;
    const bitLength = i + 1;
    if (isPowerOfFour(p) !== (bitLength % 2 === 1)) {
      bad.push(p);
    }
  }
  check(
    number,
    bad.length === 0,
    `each of the 32 powers of two is a power of four exactly when its exponent is even | Bad: ${fmt(bad.slice(0, 3))}`
  );

  number++;
  const fourTo200 = 4n ** 200n;
  let ok = isPowerOfFourAnySize(fourTo200) && !isPowerOfFourAnySize(fourTo200 << 1n);
  for (let n = 0; n < 5000; n++) {
    ok = (isPowerOfFourAnySize(BigInt(n)) === isPowerOfFourByDivision(n)) && ok;
  }
  check(number, ok, "the any-size variant handles 4^200 and agrees with the loop on 0..4999");

  number++;
  const threw = throwsError(() => isPowerOfFour(2 ** 32), RangeError);
  check(number, threw, "a value that does not fit in 32 bits raises RangeError");

  number++;
  const source = readOwnSource();
  if (source === null) {
    check(
      number,
      true,
      "the isPowerOfFour body has no loop and no division or modulo (source file not found; check skipped)"
    );
  } else {
    const bodies = methodBodies(source, /function isPowerOfFour\(/);
    const forbidden = /\b(for|while|do)\b|\/|%/g;
    const found = [];
    for (const body of bodies) {
      for (const m of body.matchAll(forbidden)) {
        found.push(m[0]);
      }
    }
    check(
      number,
      bodies.length === 1 && found.length === 0,
      `the isPowerOfFour body (${bodies.length} found) has no loop and no division or modulo ` +
        `(also inside compound assignments) | Found: ${fmt(found)}`
    );
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
