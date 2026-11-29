/*
 * This problem was asked by Indeed.
 *
 * Given a 32-bit positive integer N, determine whether it is a power of four
 * in faster than O(log N) time
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

class IllegalArgumentError extends Error {}

/**
 * Constant-time bit test, no loop and no division:
 * 1. `n > 0 && (n & (n - 1)) == 0`: exactly one bit is set, so n is a power of two (n - 1 turns that
 *    bit off and all lower bits on);
 * 2. `(n & 0x55555555) != 0`: powers of four are 4^k = 2^(2k), so the set bit sits at an EVEN
 *    position, and 0x55555555 (binary 0101...01) has ones at exactly the even positions of a 32-bit word.
 *
 * Together they mean "a single bit, at an even position".
 *
 * Valid for 32-bit positive integers (up to 2^32 - 1, which is why the Java parameter is a long: the unsigned
 * 32-bit range does not fit in an int). Here n is a bigint, since `&` on JS numbers is 32-bit signed and would
 * wrap; a larger value throws IllegalArgumentError since the mask would be too short. Zero and negative numbers
 * are simply not powers of four.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function isPowerOfFour(n: bigint): boolean {
  if (n >= 1n << 32n) {
    throw new IllegalArgumentError("n must fit in 32 bits");
  }
  return n > 0n && (n & (n - 1n)) === 0n && (n & 0x55555555n) !== 0n;
}

/** The same idea for integers of any size: one set bit whose position (bitLength - 1) is even. */
function isPowerOfFourAnySize(n: bigint): boolean {
  return n > 0n && (n & (n - 1n)) === 0n && (n.toString(2).length - 1) % 2 === 0;
}

/** Independent oracle: the O(log n) loop the prompt wants to beat. */
function isPowerOfFourByDivision(n: bigint): boolean {
  if (n < 1n) {
    return false;
  }
  while (n % 4n === 0n) {
    n /= 4n;
  }
  return n === 1n;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function stripCommentsAndStrings(code: string): string {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/\/\/[^\n]*/g, " ")
    .replace(/"(\\.|[^"\\])*"/g, '""');
}

/** Bodies (text between the braces) of every function whose declaration matches the signature pattern. */
function methodBodies(source: string, signature: RegExp): string[] {
  const bodies: string[] = [];
  const global = new RegExp(signature.source, "g");
  let match: RegExpExecArray | null;
  while ((match = global.exec(source)) !== null) {
    const open = source.indexOf("{", match.index + match[0].length);
    let depth = 0;
    let i = open;
    for (; i < source.length; i++) {
      const c = source.charAt(i);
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

function readOwnSource(): string | null {
  try {
    return readFileSync(fileURLToPath(import.meta.url), "utf8");
  } catch {
    return null;
  }
}

function fmtList(items: bigint[]): string {
  return `[${items.join(", ")}]`;
}

function main(): void {
  const fourTo15 = 1n << 30n;
  const inputs: bigint[] = [
    1n, 4n, 16n, 64n, 256n, fourTo15,
    2n, 8n, 32n, 1n << 31n,
    0n, -4n, 3n, 5n, 12n, 17n,
    fourTo15 + 1n, (1n << 32n) - 1n,
  ];
  const expected: boolean[] = [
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
  let bad: bigint[] = [];
  for (let k = 0; k < 70000; k++) {
    const n = BigInt(k);
    if (isPowerOfFour(n) !== isPowerOfFourByDivision(n)) {
      bad.push(n);
    }
  }
  check(number, bad.length === 0, `0..69999 match the division loop | Bad: ${fmtList(bad.slice(0, 3))}`);

  number++;
  bad = [];
  for (let i = 0; i < 32; i++) {
    const p = 1n << BigInt(i);
    const bitLength = p.toString(2).length;
    if (isPowerOfFour(p) !== (bitLength % 2 === 1)) {
      bad.push(p);
    }
  }
  check(
    number,
    bad.length === 0,
    `each of the 32 powers of two is a power of four exactly when its exponent is even | Bad: ${fmtList(bad.slice(0, 3))}`,
  );

  number++;
  const fourTo200 = 4n ** 200n;
  let ok = isPowerOfFourAnySize(fourTo200) && !isPowerOfFourAnySize(fourTo200 << 1n);
  for (let k = 0; k < 5000; k++) {
    const n = BigInt(k);
    ok = ok && isPowerOfFourAnySize(n) === isPowerOfFourByDivision(n);
  }
  check(number, ok, "the any-size variant handles 4^200 and agrees with the loop on 0..4999");

  number++;
  let threw = false;
  try {
    isPowerOfFour(1n << 32n);
  } catch (e: unknown) {
    threw = e instanceof IllegalArgumentError;
  }
  check(number, threw, "a value that does not fit in 32 bits raises IllegalArgumentException");

  number++;
  const source = readOwnSource();
  if (source === null) {
    check(
      number,
      true,
      "the isPowerOfFour body has no loop and no division or modulo (source file not found; check skipped)",
    );
  } else {
    const bodies = methodBodies(source, /function isPowerOfFour\(n: bigint\): boolean/);
    const forbidden = /\b(for|while|do)\b|\/|%/g;
    const found: string[] = [];
    for (const body of bodies) {
      let m: RegExpExecArray | null;
      while ((m = forbidden.exec(body)) !== null) {
        found.push(m[0]);
      }
    }
    check(
      number,
      bodies.length === 1 && found.length === 0,
      `the isPowerOfFour body (${bodies.length} found) has no loop and no division or modulo ` +
        `(also inside compound assignments) | Found: [${found.join(", ")}]`,
    );
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
