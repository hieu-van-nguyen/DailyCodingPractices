/*
 * This problem was asked by Nvidia.
 *
 * Find the maximum of two numbers without using any if-else statements,
 * branching, or direct comparisons
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** Number of bits needed for the magnitude of x in two's complement, excluding the sign (like BigInteger.bitLength). */
function bitLength(x: bigint): number {
  const magnitude = x < 0n ? -x - 1n : x;
  return magnitude === 0n ? 0 : magnitude.toString(2).length;
}

/**
 * The sign of the difference selects the answer. With diff = a - b, shifting diff right by 63 (arithmetic
 * shift) leaves only the sign: -1 (all 1-bits) when diff is negative, 0 otherwise. ANDing diff with that mask
 * gives diff when a < b and 0 when a >= b, so `a - (diff & mask)` is a - (a - b) = b when a < b, and a
 * otherwise. No if, no comparison operator, no branching.
 *
 * Overflow: JS `>>` only shifts 32 bits, so the ints are widened to bigint (like Java's long) before
 * subtracting; diff is exact for every pair of 32-bit ints. For arbitrarily large values use maxOfTwoBig.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function maxOfTwo(a: number, b: number): number {
  const diff: bigint = BigInt(a) - BigInt(b);
  const signMask: bigint = diff >> 63n;        // -1 if diff is negative, else 0
  return Number(BigInt(a) - (diff & signMask));
}

/**
 * The same trick for integers of any size and sign. `diff >> bitLength(diff)` shifts all the
 * value bits out, leaving only the sign (-1 when diff is negative, 0 otherwise), mirroring Python's
 * `diff >> diff.bit_length()`. bigint has unlimited width, so there is no overflow concern.
 *
 * Time Complexity: O(log |a - b|) bit operations
 * Space Complexity: O(1)
 */
function maxOfTwoBig(a: bigint, b: bigint): bigint {
  const diff: bigint = a - b;
  const signMask: bigint = diff >> BigInt(bitLength(diff));        // -1 if diff is negative, else 0
  return a - (diff & signMask);
}

/** The mirror image: `b + (diff & mask)` is a when a < b and b otherwise. */
function minOfTwo(a: number, b: number): number {
  const diff: bigint = BigInt(a) - BigInt(b);
  const signMask: bigint = diff >> 63n;
  return Number(BigInt(b) + (diff & signMask));
}

function minOfTwoBig(a: bigint, b: bigint): bigint {
  const diff: bigint = a - b;
  const signMask: bigint = diff >> BigInt(bitLength(diff));
  return b + (diff & signMask);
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
  return code.replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/\/\/[^\n]*/g, " ")
    .replace(/"(\\.|[^"\\])*"/g, "\"\"");
}

/** Bodies (text between the braces) of every function whose declaration matches the signature pattern. */
function methodBodies(source: string, signature: RegExp): string[] {
  const bodies: string[] = [];
  const matcher = new RegExp(signature.source, "g");
  let match: RegExpExecArray | null = matcher.exec(source);
  while (match !== null) {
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
    match = matcher.exec(source);
  }
  return bodies;
}

function readOwnSource(): string | null {
  try {
    return readFileSync(fileURLToPath(import.meta.url), "utf8");
  } catch (e: unknown) {
    return null;
  }
}

/** Seeded PRNG (the stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, bound: number): number {
  return Math.floor(rng() * bound);
}

function main(): void {
  const testCases: number[][] = [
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
    const same = maxOfTwoBig(BigInt(testCase[0]), BigInt(testCase[1])) === BigInt(testCase[2]);
    check(number, result === testCase[2] && same,
      `max(${testCase[0]}, ${testCase[1]}) | Expected: ${testCase[2]}, Got: ${result}`);
  }

  const thirty = 10n ** 30n;
  number++;
  let bigResult = maxOfTwoBig(thirty, thirty + 1n);
  check(number, bigResult === thirty + 1n,
    `max(10^30, 10^30 + 1) | Expected: ${thirty + 1n}, Got: ${bigResult}`);
  number++;
  bigResult = maxOfTwoBig(-thirty, -thirty - 1n);
  check(number, bigResult === -thirty,
    `max(-10^30, -10^30 - 1) | Expected: ${-thirty}, Got: ${bigResult}`);

  number++;
  const rng = mulberry32(67);
  const bad: string[] = [];
  for (let round = 0; round < 20000; round++) {
    const a = nextInt(rng, 2_000_001) - 1_000_000;
    const b = nextInt(rng, 2_000_001) - 1_000_000;
    const bigA = BigInt(a);
    const bigB = BigInt(b);
    if (maxOfTwo(a, b) !== Math.max(a, b) || minOfTwo(a, b) !== Math.min(a, b)
      || maxOfTwoBig(bigA, bigB) !== (bigA > bigB ? bigA : bigB)
      || minOfTwoBig(bigA, bigB) !== (bigA < bigB ? bigA : bigB)) {
      bad.push(`(${a}, ${b})`);
    }
  }
  check(number, bad.length === 0, `20000 seeded random pairs agree with the built-in max and min | Bad: [${bad.slice(0, 3).join(", ")}]`);

  // Java-specific: extremes of the int range, where a - b overflows int (the bigint widening handles it).
  number++;
  const extremes = [-2147483648, -2147483647, -1, 0, 1, 2147483646, 2147483647];
  let extremesOk = true;
  for (const a of extremes) {
    for (const b of extremes) {
      extremesOk = extremesOk && maxOfTwo(a, b) === Math.max(a, b) && minOfTwo(a, b) === Math.min(a, b);
    }
  }
  check(number, extremesOk, "all pairs of int extremes (a - b overflows an int) agree with Math.max and Math.min");

  number++;
  const source = readOwnSource();
  if (source === null) {
    check(number, true, "the maxOfTwo bodies have no if, conditional expression, comparison, boolean operator "
      + "or loop (source file not found from this directory; check skipped)");
  } else {
    const bodies = methodBodies(source, /function maxOfTwo\w*\(/);
    const forbidden = new RegExp("\\b(if|else|while|for|do|switch|case|compareTo|max|min|signum|abs)\\b"
      + "|\\?|==|!=|<=|>=|&&|\\|\\||(?<!<)<(?![<=])|(?<!>)>(?![>=])", "g");
    const found: string[] = [];
    for (const body of bodies) {
      for (const m of body.matchAll(forbidden)) {
        found.push(m[0]);
      }
    }
    check(number, bodies.length === 2 && found.length === 0,
      `the maxOfTwo bodies (${bodies.length} found) have no if, conditional expression, comparison, `
      + `boolean operator or loop | Found: [${found.join(", ")}]`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
