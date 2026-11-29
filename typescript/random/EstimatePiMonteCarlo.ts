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

export {};

/** Random source: returns a double in [0, 1). */
type Rng = () => number;

/** Division by zero (Java's ArithmeticException). */
class ArithmeticError extends Error {}

/** Invalid argument (Java's IllegalArgumentException). */
class IllegalArgumentError extends Error {}

/** Seeded PRNG (the stream differs from Java's Random). Returns doubles in [0, 1). */
function mulberry32(seed: number): Rng {
  let state = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Throws random (x, y) points into the square [-1, 1] x [-1, 1] and counts how many land inside the
 * inscribed unit circle. The ratio of hits to total samples approximates (pi * r^2) / (2r)^2 = pi / 4.
 *
 * An omitted (or null) rng means Math.random. Zero samples raise ArithmeticError
 * (division by zero, as in Python); a negative count raises IllegalArgumentError (Python would
 * quietly return 0.0). Sample counts are plain numbers (always far below 2^53).
 *
 * Time Complexity: O(numSamples)
 * Space Complexity: O(1)
 */
function estimatePi(numSamples: number, rng: Rng | null = null): number {
  if (numSamples === 0) {
    throw new ArithmeticError("numSamples must not be zero");
  }
  if (numSamples < 0) {
    throw new IllegalArgumentError("numSamples must not be negative");
  }
  const random: Rng = rng !== null ? rng : Math.random;
  let inside = 0;

  for (let i = 0; i < numSamples; i++) {
    const x = -1 + 2 * random(); // uniform in [-1, 1)
    const y = -1 + 2 * random();
    if (x * x + y * y <= 1) {
      inside++;
    }
  }

  return (4.0 * inside) / numSamples;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const rng = mulberry32(42); // seeded for a deterministic, reproducible test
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
    `default (Math.random) generator also converges | Estimate: ${defaultEstimate.toFixed(4)}`,
  );

  let zeroRaises = false;
  let negativeRaises = false;
  try {
    estimatePi(0, rng);
  } catch (e: unknown) {
    zeroRaises = e instanceof ArithmeticError;
  }
  try {
    estimatePi(-5, rng);
  } catch (e: unknown) {
    negativeRaises = e instanceof IllegalArgumentError;
  }
  check(4, zeroRaises && negativeRaises, "zero samples raise ArithmeticError, negative samples IllegalArgumentError");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
