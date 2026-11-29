/*
 * This problem was asked by Yahoo.
 *
 * Write a function that returns the bitwise AND of all integers between M and
 * N, inclusive.
 */

"use strict";

// Java long -> BigInt (values go up to 2^63 - 1, beyond Number's 2^53); Java BigInteger -> BigInt.
const LONG_MAX = (1n << 63n) - 1n;

/**
 * Returns the bitwise AND of all integers from m to n inclusive.
 *
 * Walking from M up to N, every bit position that changes at some point ends up AND-ed with a 0 at some
 * number in the range, so only the bits that never change survive: the COMMON LEFT PREFIX of M and N in binary
 * (the lower bits all flip somewhere between them, and the first differing bit position forces everything
 * below it to be both 0 and 1 within the range). So drop the low bits of both numbers until they are equal,
 * then put the zeros back.
 *
 * Needs 0 <= M <= N (otherwise RangeError). Supported range: any non-negative Java-style 64-bit long, passed
 * as BigInt (N above 2^63 - 1 is a RangeError); see rangeBitwiseAndBigInt for arbitrarily large integers.
 * Never loops over the range itself.
 *
 * Time Complexity: O(log N)
 * Space Complexity: O(1)
 */
function rangeBitwiseAnd(m, n) {
  if (m < 0n || m > n || n > LONG_MAX) {
    throw new RangeError("need 0 <= M <= N <= Long.MAX_VALUE");
  }
  let shift = 0n;
  while (m !== n) {
    m >>= 1n;
    n >>= 1n;
    shift++;
  }
  return m << shift;
}

/**
 * Same as rangeBitwiseAnd for arbitrarily large non-negative integers (the Python version works on
 * unbounded integers).
 *
 * Time Complexity: O(log N)
 * Space Complexity: O(1) extra big-integer temporaries
 */
function rangeBitwiseAndBigInt(m, n) {
  if (m < 0n || m > n) {
    throw new RangeError("need 0 <= M <= N");
  }
  let shift = 0n;
  while (m !== n) {
    m >>= 1n;
    n >>= 1n;
    shift++;
  }
  return m << shift;
}

/**
 * Independent method: Brian Kernighan's trick n & (n - 1) clears the lowest set bit; clearing the lowest
 * set bits of N until it is no longer above M leaves exactly the common prefix.
 *
 * Supported range: non-negative 64-bit long (BigInt).
 */
function rangeBitwiseAndKernighan(m, n) {
  if (m < 0n || m > n || n > LONG_MAX) {
    throw new RangeError("need 0 <= M <= N <= Long.MAX_VALUE");
  }
  while (n > m) {
    n &= n - 1n;
  }
  return n;
}

/** BigInt variant of rangeBitwiseAndKernighan with no upper limit. */
function rangeBitwiseAndKernighanBigInt(m, n) {
  if (m < 0n || m > n) {
    throw new RangeError("need 0 <= M <= N");
  }
  while (n > m) {
    n &= n - 1n;
  }
  return n;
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

/** Small seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextUint32() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }

  nextInt(bound) {
    return Math.floor((this.nextUint32() / 4294967296) * bound);
  }

  /** Uniform BigInt in [0, 2^bits), like new BigInteger(bits, rng). */
  nextBigInt(bits) {
    let result = 0n;
    let remaining = bits;
    while (remaining > 0) {
      const take = Math.min(32, remaining);
      const chunk = BigInt(this.nextUint32()) & ((1n << BigInt(take)) - 1n);
      result = (result << BigInt(take)) | chunk;
      remaining -= take;
    }
    return result;
  }

  /** Signed 64-bit long as a BigInt. */
  nextLong() {
    const hi = BigInt(this.nextUint32());
    const lo = BigInt(this.nextUint32());
    return BigInt.asIntN(64, (hi << 32n) | lo);
  }
}

/** Java long >>> k for a signed 64-bit BigInt. */
function ushr64(v, k) {
  return BigInt.asUintN(64, v) >> BigInt(k);
}

function direct(m, n) {
  let acc = m;
  for (let v = m + 1n; v <= n; v++) {
    acc &= v;
  }
  return acc;
}

function runTests() {
  const ranges = [[5, 7], [0, 0], [5, 5], [12, 15], [1, 2], [6, 7], [26, 30], [0, 1000], [8, 15], [8, 16]];
  const expected = [4, 0, 5, 12, 0, 6, 24, 0, 8, 0];
  let number = 0;
  for (let i = 0; i < ranges.length; i++) {
    number++;
    const m = ranges[i][0];
    const n = ranges[i][1];
    const result = rangeBitwiseAnd(BigInt(m), BigInt(n));
    check(number, result === BigInt(expected[i]), `M=${m}, N=${n} | Expected: ${expected[i]}, Got: ${result}`);
  }

  number++;
  let firstBad = null;
  for (let m = 0n; m < 130n && firstBad === null; m++) {
    for (let n = m; n < 140n; n++) {
      if (rangeBitwiseAnd(m, n) !== direct(m, n)) {
        firstBad = `(${m}, ${n})`;
        break;
      }
    }
  }
  check(
    number,
    firstBad === null,
    `every 0 <= M <= N < 140 equals the AND of the whole range computed directly | Bad: ${firstBad}`
  );

  number++;
  const rng = new Random(130);
  let bad = 0;
  for (let round = 0; round < 600; round++) {
    const m = rng.nextBigInt(1 + rng.nextInt(80));
    const n = m + rng.nextBigInt(rng.nextInt(81));
    const result = rangeBitwiseAndBigInt(m, n);
    let ok = result === rangeBitwiseAndKernighanBigInt(m, n);
    if (ok && n - m <= 2000n) {
      ok = direct(m, n) === result;
    }
    if (!ok) {
      bad++;
    }
  }
  check(
    number,
    bad === 0,
    "600 seeded random ranges with up to 160-bit numbers: the shift method equals Kernighan's, " +
      `and equals the direct AND when the range is short | Bad: ${bad}`
  );

  number++;
  const pow2 = (e) => 1n << BigInt(e);
  const huge =
    rangeBitwiseAndBigInt(pow2(70) + 5n, pow2(70) + 9n) === pow2(70) &&
    rangeBitwiseAndBigInt(pow2(70) + 4n, pow2(70) + 5n) === pow2(70) + 4n &&
    rangeBitwiseAndBigInt(pow2(62) - 3n, pow2(62) + 9n) === 0n &&
    rangeBitwiseAndBigInt(pow2(100), pow2(100)) === pow2(100) &&
    rangeBitwiseAndBigInt(1n, 10n ** 30n) === 0n;
  check(
    number,
    huge,
    "huge ranges that cannot be looped over: a shared prefix survives, a range crossing a power of two gives 0"
  );

  number++;
  const badInputs = [[5n, 3n], [-1n, 4n], [-5n, -2n]];
  let accepted = 0;
  for (const args2 of badInputs) {
    if (!throwsError(() => rangeBitwiseAnd(args2[0], args2[1]), RangeError)) {
      accepted++;
    }
    if (!throwsError(() => rangeBitwiseAndBigInt(args2[0], args2[1]), RangeError)) {
      accepted++;
    }
  }
  check(number, accepted === 0, `M > N and negative inputs raise RangeError (long and BigInt) | Accepted: ${accepted}`);

  number++;
  const top = LONG_MAX;
  check(
    number,
    rangeBitwiseAnd(top - 3n, top) === top - 3n &&
      rangeBitwiseAnd(top - 4n, top) === top - 7n &&
      rangeBitwiseAnd(1n << 62n, top) === 1n << 62n &&
      rangeBitwiseAnd(0n, top) === 0n &&
      rangeBitwiseAnd(top, top) === top,
    "long extremes near Long.MAX_VALUE keep their common prefix without overflow"
  );

  number++;
  bad = 0;
  for (let round = 0; round < 2000; round++) {
    const m = ushr64(rng.nextLong(), 1 + rng.nextInt(63));
    let n = m + ushr64(rng.nextLong(), 1 + rng.nextInt(63));
    if (n > LONG_MAX) {
      n = LONG_MAX; // the sum overflowed a signed long
    }
    const result = rangeBitwiseAnd(m, n);
    if (result !== rangeBitwiseAndKernighan(m, n) || result !== rangeBitwiseAndBigInt(m, n)) {
      bad++;
    }
  }
  check(
    number,
    bad === 0,
    `2000 seeded random 63-bit ranges: long shift, long Kernighan and BigInt versions agree | Bad: ${bad}`
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
