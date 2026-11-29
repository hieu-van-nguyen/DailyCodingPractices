/*
 * This problem was asked by Nvidia.
 *
 * Find the maximum of two numbers without using any if-else statements,
 * branching, or direct comparisons
 */

"use strict";

const fs = require("node:fs");

// Converts the exact BigInt result back to the caller's type (a table lookup, so no branching is needed).
const FROM_BIGINT = { number: Number, bigint: (x) => x };

/**
 * The sign of the difference selects the answer. With diff = a - b, shifting diff right past its width (an
 * arithmetic shift) leaves only the sign: -1 (all 1-bits) when diff is negative, 0 otherwise. ANDing diff with
 * that mask gives diff when a < b and 0 when a >= b, so `a - (diff & mask)` is a - (a - b) = b when a < b, and
 * a otherwise. No if, no comparison operator, no branching.
 *
 * Accepts two Numbers (integers, any size up to 2^53; the Java int overload) or two BigInts (the Java
 * BigInteger overload) and returns the same type. JS bitwise operators on Numbers are 32-bit, so the work is
 * done on BigInt values, which have unlimited width: the difference is exact and the shift amount (the
 * length of diff's binary text, always at least its bit length) pushes every value bit out, leaving only
 * the sign, mirroring Python's `diff >> diff.bit_length()`. There is no overflow concern.
 *
 * Time Complexity: O(log |a - b|) bit operations
 * Space Complexity: O(1)
 */
function maxOfTwo(a, b) {
  const x = BigInt(a);
  const diff = x - BigInt(b);
  const signMask = diff >> BigInt(diff.toString(2).length); // -1 if diff is negative, else 0
  return FROM_BIGINT[typeof a](x - (diff & signMask));
}

/** The mirror image: `b + (diff & mask)` is a when a < b and b otherwise. */
function minOfTwo(a, b) {
  const y = BigInt(b);
  const diff = BigInt(a) - y;
  const signMask = diff >> BigInt(diff.toString(2).length);
  return FROM_BIGINT[typeof a](y + (diff & signMask));
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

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

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

function stripCommentsAndStrings(code) {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/\/\/[^\n]*/g, " ")
    .replace(/"(\\.|[^"\\])*"/g, '""');
}

/** Bodies (text between the braces) of every function whose declaration matches the signature pattern. */
function functionBodies(source, signature) {
  const bodies = [];
  for (const match of source.matchAll(signature)) {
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
  const testCases = [
    [3, 7, 7],
    [7, 3, 7],
    [5, 5, 5],
    [0, 0, 0],
    [-1, 1, 1],
    [-5, -9, -5],
    [-9, -5, -5],
    [0, -1, 0],
  ];

  let number = 0;
  for (const testCase of testCases) {
    number++;
    const result = maxOfTwo(testCase[0], testCase[1]);
    const same = maxOfTwo(BigInt(testCase[0]), BigInt(testCase[1])) === BigInt(testCase[2]);
    check(
      number,
      result === testCase[2] && same,
      `max(${testCase[0]}, ${testCase[1]}) | Expected: ${testCase[2]}, Got: ${result}`
    );
  }

  const thirty = 10n ** 30n;
  number++;
  let bigResult = maxOfTwo(thirty, thirty + 1n);
  check(number, bigResult === thirty + 1n, `max(10^30, 10^30 + 1) | Expected: ${thirty + 1n}, Got: ${bigResult}`);
  number++;
  bigResult = maxOfTwo(-thirty, -thirty - 1n);
  check(number, bigResult === -thirty, `max(-10^30, -10^30 - 1) | Expected: ${-thirty}, Got: ${bigResult}`);

  number++;
  const rng = new SeededRandom(67);
  const bad = [];
  for (let round = 0; round < 20000; round++) {
    const a = rng.nextInt(2000001) - 1000000;
    const b = rng.nextInt(2000001) - 1000000;
    const bigA = BigInt(a);
    const bigB = BigInt(b);
    if (
      maxOfTwo(a, b) !== Math.max(a, b) ||
      minOfTwo(a, b) !== Math.min(a, b) ||
      maxOfTwo(bigA, bigB) !== (bigA > bigB ? bigA : bigB) ||
      minOfTwo(bigA, bigB) !== (bigA < bigB ? bigA : bigB)
    ) {
      bad.push(`(${a}, ${b})`);
    }
  }
  check(
    number,
    bad.length === 0,
    `20000 seeded random pairs agree with the built-in max and min | Bad: [${bad.slice(0, 3).join(", ")}]`
  );

  // Extremes of the int range (the Java a - b overflowed an int; here the exact BigInt difference handles it).
  number++;
  const extremes = [-2147483648, -2147483647, -1, 0, 1, 2147483646, 2147483647];
  let extremesOk = true;
  for (const a of extremes) {
    for (const b of extremes) {
      extremesOk = (maxOfTwo(a, b) === Math.max(a, b) && minOfTwo(a, b) === Math.min(a, b)) && extremesOk;
    }
  }
  check(number, extremesOk, "all pairs of int extremes (a - b overflows an int) agree with Math.max and Math.min");

  number++;
  const source = readOwnSource();
  if (source === null) {
    check(
      number,
      true,
      "the maxOfTwo bodies have no if, conditional expression, comparison, boolean operator " +
        "or loop (source file not found; check skipped)"
    );
  } else {
    // Java had two maxOfTwo overloads; the JS port has one function covering both Number and BigInt.
    const bodies = functionBodies(source, /function maxOfTwo\(/g);
    const forbidden =
      /\b(if|else|while|for|do|switch|case|compareTo|max|min|signum|abs)\b|\?|==|!=|<=|>=|&&|\|\||(?<!<)<(?![<=])|(?<!>)>(?![>=])/g;
    const found = [];
    for (const body of bodies) {
      for (const match of body.matchAll(forbidden)) {
        found.push(match[0]);
      }
    }
    check(
      number,
      bodies.length === 1 && found.length === 0,
      `the maxOfTwo bodies (${bodies.length} found) have no if, conditional expression, comparison, ` +
        `boolean operator or loop | Found: [${found.join(", ")}]`
    );
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
