/*
 * This problem was asked by Google.
 *
 * The area of a circle is defined as pi*r^2. Estimate pi to 3 decimal places
 * using a Monte Carlo method.
 *
 * Hint: The basic equation of a circle is x^2 + y^2 = r^2.
 *
 * Note on precision: Monte Carlo error shrinks with roughly 1/sqrt(n), so
 * reliably nailing pi to 3 decimal places (error < 0.0005) needs on the order
 * of 1e7-1e8 samples, which is too slow for a quick inline test. The test
 * below uses a seeded RNG and a looser tolerance (~0.01) at a smaller, fast
 * sample size, which is enough to confirm the method converges correctly.
 */

"use strict";

/** Small seeded PRNG (mulberry32) standing in for java.util.Random(seed). */
class SeededRandom {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  /** Uniform double in [0, 1). */
  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Uniform integer in [0, bound). */
  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

/**
 * Throws random (x, y) points into the square [-1, 1] x [-1, 1] and counts how many land inside the
 * inscribed unit circle. The ratio of hits to total samples approximates (pi * r^2) / (2r)^2 = pi / 4.
 *
 * A null rng means Math.random(). Zero samples raise RangeError (Java: ArithmeticException, division by
 * zero, as in Python); a negative count raises RangeError (Java: IllegalArgumentException; Python would
 * quietly return 0.0).
 *
 * Time Complexity: O(numSamples)
 * Space Complexity: O(1)
 *
 * @param {number} numSamples
 * @param {{nextDouble: function(): number}|null} [rng]
 * @returns {number}
 */
function estimatePi(numSamples, rng = null) {
  if (numSamples === 0) {
    throw new RangeError("numSamples must not be zero");
  }
  if (numSamples < 0) {
    throw new RangeError("numSamples must not be negative");
  }
  const nextDouble = rng !== null ? () => rng.nextDouble() : Math.random;
  let inside = 0;

  for (let i = 0; i < numSamples; i++) {
    const x = -1 + 2 * nextDouble(); // uniform in [-1, 1)
    const y = -1 + 2 * nextDouble();
    if (x * x + y * y <= 1) {
      inside++;
    }
  }

  return (4.0 * inside) / numSamples;
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** True if fn throws an instance of ErrorClass. */
function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

function runTests() {
  const rng = new SeededRandom(42); // seeded for a deterministic, reproducible test
  const estimate = estimatePi(1_000_000, rng);

  const tolerance = 0.01;
  const passed = Math.abs(estimate - 3.14159) < tolerance;
  check(1, passed, `Estimate: ${estimate.toFixed(4)} | Expected: ~3.14159 (+/- ${tolerance})`);

  // Sanity check: a small sample should still land in a plausible range (loose regression guard, not a
  // strict convergence proof).
  const smallEstimate = estimatePi(1_000, rng);
  const reasonable = 2.5 < smallEstimate && smallEstimate < 3.8;
  check(2, reasonable, `Small-sample estimate in plausible range: ${smallEstimate.toFixed(4)}`);

  // Extra checks: the default generator path, and the invalid sample counts.
  const defaultEstimate = estimatePi(200_000);
  check(
    3,
    Math.abs(defaultEstimate - Math.PI) < 0.05,
    `default (Math.random) generator also converges | Estimate: ${defaultEstimate.toFixed(4)}`
  );

  const zeroRaises = throwsError(() => estimatePi(0, rng), RangeError);
  const negativeRaises = throwsError(() => estimatePi(-5, rng), RangeError);
  check(4, zeroRaises && negativeRaises, "zero samples raise RangeError, negative samples RangeError");

  if (failures > 0) process.exitCode = 1;
}

runTests();
