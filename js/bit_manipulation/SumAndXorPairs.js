/*
 * This problem was asked by Jane Street.
 *
 * Given integers M and N, write a program that counts how many positive
 * integer pairs (a, b) satisfy the following conditions:
 *
 * a + b = M
 * a XOR b = N
 */

"use strict";

// Java long -> BigInt (values go up to 2^63 - 1, beyond Number's 2^53).
const LONG_MAX = (1n << 63n) - 1n;

/** Number of 1-bits of a non-negative BigInt (Long.bitCount). */
function bitCount(x) {
  let count = 0;
  while (x !== 0n) {
    x &= x - 1n;
    count++;
  }
  return count;
}

/**
 * Counts the ordered pairs of positive integers (a, b) with a + b = M and a XOR b = N.
 *
 * Uses the identity a + b = (a XOR b) + 2 * (a AND b): XOR is addition without carries, and the AND bits
 * are exactly the carries, each worth double. So a valid pair needs
 *
 *     andPart = (M - N) / 2, a non-negative whole number, with
 *     andPart AND N == 0   (a bit cannot be both "same" and "different").
 *
 * Then a and b are determined bit by bit: every bit of andPart is set in both numbers, and every bit of N is
 * set in exactly one of them. Each of the popcount(N) bits of N can go to a or to b, giving 2^popcount(N)
 * ordered pairs (a, b) -- (1, 2) and (2, 1) count separately. These include the pair where a or b is 0, which
 * is not positive; that happens only when andPart = 0 (then a = 0, b = N and a = N, b = 0), so two are
 * removed in that case.
 *
 * M and N must be non-negative (RangeError otherwise). Returns the number of ordered pairs of positive
 * integers (0 if there are none). Supported range: any non-negative Java-style 64-bit long, passed and
 * returned as BigInt (values above 2^63 - 1 are a RangeError); the count is always representable as a long
 * (at most 2^63 - 2, reached for M = N = Long.MAX_VALUE).
 *
 * Time Complexity: O(log M)
 * Space Complexity: O(1)
 */
function countPairs(m, n) {
  if (m < 0n || n < 0n) {
    throw new RangeError("M and N must not be negative");
  }
  if (m > LONG_MAX || n > LONG_MAX) {
    throw new RangeError("M and N must fit in a long");
  }
  const difference = m - n;
  if (difference < 0n || difference % 2n !== 0n) {
    return 0n;
  }
  const andPart = difference / 2n;
  if ((andPart & n) !== 0n) {
    return 0n;
  }
  const bits = bitCount(n);
  if (andPart !== 0n) {
    // andPart and N are disjoint non-negative longs, so N has at most 62 set bits here.
    return 1n << BigInt(bits);
  }
  if (bits === 63) {
    return LONG_MAX - 1n; // 2^63 - 2, mirrors the Java special case that avoids the overflowing 1L << 63
  }
  const count = (1n << BigInt(bits)) - 2n; // drop (0, N) and (N, 0)
  return count > 0n ? count : 0n;
}

/** Independent oracle: try every a from 1 to M - 1 (only feasible for small M). */
function countPairsByEnumeration(m, n) {
  if (m > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new RangeError("M is too large to enumerate");
  }
  const M = Number(m);
  const N = Number(n);
  let count = 0;
  for (let a = 1; a < M; a++) {
    // a, M - a and N are small here (< 2^31 for every caller), so the 32-bit XOR is exact.
    if ((a ^ (M - a)) === N) {
      count++;
    }
  }
  return BigInt(count);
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

function runTests() {
  const cases = [
    [4n, 2n, 2n], // (1, 3) and (3, 1)
    [10n, 4n, 2n], // (3, 7) and (7, 3)
    [3n, 3n, 2n], // (1, 2) and (2, 1)
    [2n, 0n, 1n], // (1, 1)
    [0n, 0n, 0n],
    [5n, 6n, 0n], // M < N
    [7n, 2n, 0n], // odd difference
    [6n, 6n, 2n], // (2, 4) and (4, 2)
    [12n, 4n, 0n], // difference 8 -> and part 4 collides with N = 4
  ];
  let number = 0;
  for (const c of cases) {
    number++;
    const result = countPairs(c[0], c[1]);
    const oracle = countPairsByEnumeration(c[0], c[1]);
    check(
      number,
      result === c[2] && c[2] === oracle,
      `M=${c[0]}, N=${c[1]} | Expected: ${c[2]}, Got: ${result}, enumeration: ${oracle}`
    );
  }

  number++;
  let firstBad = null;
  for (let m = 0n; m < 160n && firstBad === null; m++) {
    for (let n = 0n; n < 160n; n++) {
      if (countPairs(m, n) !== countPairsByEnumeration(m, n)) {
        firstBad = `(${m}, ${n})`;
        break;
      }
    }
  }
  check(number, firstBad === null, `every 0 <= M, N < 160 matches enumerating a | Bad: ${firstBad}`);

  number++;
  check(
    number,
    countPairs((1n << 60n) + 12n, 1n << 60n) === 2n && countPairs(1_000_000_000_000_000_000n, 0n) === 1n,
    "huge values need no loop (N = 2^60 with M = N + 12 gives 2 pairs; " +
      "M = 10^18, N = 0 gives the single pair (5*10^17, 5*10^17))"
  );

  number++;
  if (throwsError(() => countPairs(-1n, 0n), RangeError)) {
    check(number, true, "negative input raises RangeError");
  } else {
    check(number, false, "negative M | Expected: RangeError");
  }

  number++;
  check(
    number,
    countPairs(LONG_MAX, LONG_MAX) === LONG_MAX - 1n &&
      countPairs(LONG_MAX, 0n) === 0n &&
      countPairs(LONG_MAX - 1n, 0n) === 1n &&
      countPairs(LONG_MAX, 1n << 62n) === 0n,
    "long extremes: M = N = Long.MAX_VALUE gives 2^63 - 2 pairs without overflow"
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
