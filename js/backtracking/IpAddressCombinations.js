/*
 * This problem was asked by Snapchat.
 *
 * Given a string of digits, generate all possible valid IP address
 * combinations.
 *
 * IP addresses must follow the format A.B.C.D, where A, B, C, and D are
 * numbers between 0 and 255. Zero-prefixed numbers, such as 01 and 065, are
 * not allowed, except for 0 itself.
 *
 * For example, given "2542540123", you should return ['254.25.40.123',
 * '254.254.0.123']
 */

"use strict";

/**
 * Backtracking over the four segments. Each segment takes 1 to 3 digits and must be 0..255 without a leading
 * zero (the single digit "0" is fine). Prune early: the digits left over must fit the segments still to come
 * (at least 1 and at most 3 digits each). Trying shorter segments first yields the results in the prompt's
 * order.
 *
 * Returns an array of dotted strings; an empty array when none exist (including a string that is too short or
 * too long, or contains anything other than the ASCII digits 0-9). A null/undefined argument throws
 * TypeError.
 *
 * Time Complexity: O(1) -- at most 3^4 segment choices
 * Space Complexity: O(1)
 */
function validIpAddresses(digits) {
  if (digits === null || digits === undefined) {
    throw new TypeError("digits must not be null");
  }
  const results = [];
  if (!isAllDigits(digits) || digits.length < 4 || digits.length > 12) {
    return results;
  }
  place(digits, 0, [], results);
  return results;
}

function isAllDigits(s) {
  if (s.length === 0) {
    return false;
  }
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch < "0" || ch > "9") {
      return false;
    }
  }
  return true;
}

function validSegment(segment) {
  return segment.length === 1 || (segment[0] !== "0" && Number.parseInt(segment, 10) <= 255);
}

function place(digits, start, parts, results) {
  const remainingSegments = 4 - parts.length;
  const remainingDigits = digits.length - start;
  if (remainingDigits < remainingSegments || remainingDigits > 3 * remainingSegments) {
    return;
  }
  if (remainingSegments === 0) {
    results.push(parts.join("."));
    return;
  }
  for (let length = 1; length <= 3; length++) {
    if (start + length > digits.length) {
      break;
    }
    const segment = digits.substring(start, start + length);
    if (validSegment(segment)) {
      parts.push(segment);
      place(digits, start + length, parts, results);
      parts.pop();
    }
  }
}

/** Independent oracle: try every way to place three cuts, then validate each piece. */
function validIpAddressesBruteForce(digits) {
  const found = [];
  const n = digits.length;
  for (let a = 1; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      for (let c = b + 1; c < n; c++) {
        const parts = [digits.substring(0, a), digits.substring(a, b), digits.substring(b, c), digits.substring(c)];
        let ok = true;
        for (const p of parts) {
          if (p.length === 0 || p.length > 3 || !(p === "0" || p[0] !== "0") || Number.parseInt(p, 10) > 255) {
            ok = false;
            break;
          }
        }
        if (ok) {
          found.push(parts.join("."));
        }
      }
    }
  }
  return found;
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** Seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced. */
class Random {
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

function arraysEqual(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function fmtList(list) {
  return `[${list.join(", ")}]`;
}

function sorted(list) {
  return list.slice().sort();
}

function runTests() {
  const inputs = ["2542540123", "0000", "1111", "25525511135", "010010", "999", "1234567890123",
    "256256256256", "", "12a4"];
  const expecteds = [
    ["254.25.40.123", "254.254.0.123"],
    ["0.0.0.0"],
    ["1.1.1.1"],
    ["255.255.11.135", "255.255.111.35"],
    ["0.10.0.10", "0.100.1.0"], // no zero-prefixed segments
    [], // too short
    [], // too long
    [], // every segment is above 255
    [],
    [],
  ];

  let testNumber = 0;
  for (let i = 0; i < inputs.length; i++) {
    testNumber++;
    const result = validIpAddresses(inputs[i]);
    check(testNumber, arraysEqual(result, expecteds[i]),
      `'${inputs[i]}' | Expected: ${fmtList(expecteds[i])}, Got: ${fmtList(result)}`);
  }

  testNumber++;
  const rng = new Random(37);
  const bad = [];
  for (let round = 0; round < 600; round++) {
    const length = 4 + rng.nextInt(9);
    let digits = "";
    for (let i = 0; i < length; i++) {
      digits += "0125"[rng.nextInt(4)];
    }
    if (!arraysEqual(sorted(validIpAddresses(digits)), sorted(validIpAddressesBruteForce(digits)))) {
      bad.push(digits);
    }
  }
  check(testNumber, bad.length === 0,
    `600 seeded random digit strings match the cut-placement oracle | Bad: ${fmtList(bad.slice(0, 3))}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
