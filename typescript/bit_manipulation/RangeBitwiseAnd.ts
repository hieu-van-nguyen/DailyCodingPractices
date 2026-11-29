/*
 * This problem was asked by Yahoo.
 *
 * Write a function that returns the bitwise AND of all integers between M and
 * N, inclusive.
 */

export {};

class IllegalArgumentError extends Error {}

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
 * Needs 0 <= M <= N (otherwise IllegalArgumentError). Supported range: any non-negative Java `long`
 * (modelled as a bigint, so values above Long.MAX_VALUE are rejected too); see rangeBitwiseAndBigInteger for
 * arbitrarily large integers. Never loops over the range itself.
 *
 * Time Complexity: O(log N)
 * Space Complexity: O(1)
 */
function rangeBitwiseAnd(m: bigint, n: bigint): bigint {
  if (m < 0n || m > n || n > LONG_MAX) {
    throw new IllegalArgumentError("need 0 <= M <= N");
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
 * Same as rangeBitwiseAnd for arbitrarily large non-negative integers (the Python version
 * works on unbounded integers).
 *
 * Time Complexity: O(log N)
 * Space Complexity: O(1) extra big-integer temporaries
 */
function rangeBitwiseAndBigInteger(m: bigint, n: bigint): bigint {
  if (m < 0n || m > n) {
    throw new IllegalArgumentError("need 0 <= M <= N");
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
 * Supported range: non-negative long (bigint).
 */
function rangeBitwiseAndKernighan(m: bigint, n: bigint): bigint {
  if (m < 0n || m > n || n > LONG_MAX) {
    throw new IllegalArgumentError("need 0 <= M <= N");
  }
  while (n > m) {
    n &= n - 1n;
  }
  return n;
}

/** Unbounded BigInteger variant of rangeBitwiseAndKernighan. */
function rangeBitwiseAndKernighanBigInteger(m: bigint, n: bigint): bigint {
  if (m < 0n || m > n) {
    throw new IllegalArgumentError("need 0 <= M <= N");
  }
  while (n > m) {
    n = n & (n - 1n);
  }
  return n;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function pow2(e: number): bigint {
  return 1n << BigInt(e);
}

function direct(m: bigint, n: bigint): bigint {
  let acc = m;
  for (let v = m + 1n; v <= n; v++) {
    acc &= v;
  }
  return acc;
}

/** Deterministic seeded PRNG returning values in [0, 1). The stream differs from Java's Random. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, bound: number): number {
  return Math.floor(rng() * bound);
}

/** Uniform random non-negative bigint below 2^numBits (like `new BigInteger(numBits, rnd)`). */
function randomBits(rng: () => number, numBits: number): bigint {
  let result = 0n;
  let remaining = numBits;
  while (remaining > 0) {
    const take = Math.min(remaining, 16);
    result = (result << BigInt(take)) | BigInt(nextInt(rng, 1 << take));
    remaining -= take;
  }
  return result;
}

/** Uniform random signed 64-bit value (like `Random.nextLong()`), as a bigint. */
function nextLong(rng: () => number): bigint {
  return BigInt.asIntN(64, randomBits(rng, 64));
}

/** Java `x >>> k` for a 64-bit long. */
function ushr64(x: bigint, k: number): bigint {
  return BigInt.asIntN(64, BigInt.asUintN(64, x) >> BigInt(k));
}

function main(): void {
  const ranges: [bigint, bigint][] = [
    [5n, 7n], [0n, 0n], [5n, 5n], [12n, 15n], [1n, 2n], [6n, 7n], [26n, 30n], [0n, 1000n], [8n, 15n], [8n, 16n],
  ];
  const expected: bigint[] = [4n, 0n, 5n, 12n, 0n, 6n, 24n, 0n, 8n, 0n];
  let number = 0;
  for (let i = 0; i < ranges.length; i++) {
    number++;
    const m = ranges[i][0];
    const n = ranges[i][1];
    const result = rangeBitwiseAnd(m, n);
    check(number, result === expected[i], `M=${m}, N=${n} | Expected: ${expected[i]}, Got: ${result}`);
  }

  number++;
  let firstBad: string | null = null;
  for (let mi = 0; mi < 130 && firstBad === null; mi++) {
    for (let ni = mi; ni < 140; ni++) {
      const m = BigInt(mi);
      const n = BigInt(ni);
      if (rangeBitwiseAnd(m, n) !== direct(m, n)) {
        firstBad = `(${m}, ${n})`;
        break;
      }
    }
  }
  check(
    number,
    firstBad === null,
    `every 0 <= M <= N < 140 equals the AND of the whole range computed directly | Bad: ${firstBad}`,
  );

  number++;
  const rng = mulberry32(130);
  let bad = 0;
  for (let round = 0; round < 600; round++) {
    const m = randomBits(rng, 1 + nextInt(rng, 80));
    const n = m + randomBits(rng, nextInt(rng, 81));
    const result = rangeBitwiseAndBigInteger(m, n);
    let ok = result === rangeBitwiseAndKernighanBigInteger(m, n);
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
      `and equals the direct AND when the range is short | Bad: ${bad}`,
  );

  number++;
  const huge =
    rangeBitwiseAndBigInteger(pow2(70) + 5n, pow2(70) + 9n) === pow2(70) &&
    rangeBitwiseAndBigInteger(pow2(70) + 4n, pow2(70) + 5n) === pow2(70) + 4n &&
    rangeBitwiseAndBigInteger(pow2(62) - 3n, pow2(62) + 9n) === 0n &&
    rangeBitwiseAndBigInteger(pow2(100), pow2(100)) === pow2(100) &&
    rangeBitwiseAndBigInteger(1n, 10n ** 30n) === 0n;
  check(
    number,
    huge,
    "huge ranges that cannot be looped over: a shared prefix survives, a range crossing a power of two gives 0",
  );

  number++;
  const badInputs: [bigint, bigint][] = [[5n, 3n], [-1n, 4n], [-5n, -2n]];
  let accepted = 0;
  for (const args2 of badInputs) {
    try {
      rangeBitwiseAnd(args2[0], args2[1]);
      accepted++;
    } catch (e: unknown) {
      if (!(e instanceof IllegalArgumentError)) {
        accepted++;
      }
    }
    try {
      rangeBitwiseAndBigInteger(args2[0], args2[1]);
      accepted++;
    } catch (e: unknown) {
      if (!(e instanceof IllegalArgumentError)) {
        accepted++;
      }
    }
  }
  check(
    number,
    accepted === 0,
    `M > N and negative inputs raise IllegalArgumentException (long and BigInteger) | Accepted: ${accepted}`,
  );

  number++;
  const top = LONG_MAX;
  check(
    number,
    rangeBitwiseAnd(top - 3n, top) === top - 3n &&
      rangeBitwiseAnd(top - 4n, top) === top - 7n &&
      rangeBitwiseAnd(1n << 62n, top) === 1n << 62n &&
      rangeBitwiseAnd(0n, top) === 0n &&
      rangeBitwiseAnd(top, top) === top,
    "long extremes near Long.MAX_VALUE keep their common prefix without overflow",
  );

  number++;
  bad = 0;
  for (let round = 0; round < 2000; round++) {
    const m = ushr64(nextLong(rng), 1 + nextInt(rng, 63));
    let n = BigInt.asIntN(64, m + ushr64(nextLong(rng), 1 + nextInt(rng, 63)));
    if (n < m) {
      n = LONG_MAX;
    }
    const result = rangeBitwiseAnd(m, n);
    if (result !== rangeBitwiseAndKernighan(m, n) || result !== rangeBitwiseAndBigInteger(m, n)) {
      bad++;
    }
  }
  check(
    number,
    bad === 0,
    `2000 seeded random 63-bit ranges: long shift, long Kernighan and BigInteger versions agree | Bad: ${bad}`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
