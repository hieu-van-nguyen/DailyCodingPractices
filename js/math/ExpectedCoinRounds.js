/*
 * This problem was asked by Microsoft.
 *
 * You have n fair coins and you flip them all at the same time. Any that
 * come up tails you set aside.
 *
 * The ones that come up heads you flip again. How many rounds do you
 * expect to play before only one coin remains?
 *
 * Write a function that, given n, returns the number of rounds you'd
 * expect to play until one coin remains.
 */

"use strict";

/**
 * Small seeded PRNG (mulberry32) standing in for java.util.Random(seed); the streams differ from Java's.
 */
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

/**
 * Exact expectation by recursion on the number of coins left.
 *
 * Interpretation: play stops as soon as AT MOST ONE coin remains. (A round can knock out every
 * remaining coin, e.g. two coins both landing tails; the prompt doesn't say what happens then, and "stop when
 * no more than one coin is left" is the simplest consistent reading.) So E(0) = E(1) = 0.
 *
 * For m >= 2 coins, each round leaves k of them with probability C(m, k) / 2^m, so
 * E(m) = 1 + sum_k C(m, k) / 2^m * E(k). The k = m term is E(m) itself (no coin was removed), so solving for
 * E(m) gives E(m) = (1 + sum_{k=1}^{m-1} C(m, k) / 2^m * E(k)) / (1 - 2^-m). Binomial weights are computed
 * with logarithms of factorials (a table of ln(i!) built by summation is used) so large
 * n doesn't overflow. The result grows like log2(n), matching the intuition that each round roughly halves
 * the coins.
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(n)
 *
 * Throws RangeError if n is negative.
 */
function expectedRounds(n) {
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError("n must be non-negative");
  }
  const logFactorial = new Array(n + 2).fill(0); // logFactorial[i] = ln(i!)
  for (let i = 2; i <= n + 1; i++) {
    logFactorial[i] = logFactorial[i - 1] + Math.log(i);
  }

  const expected = new Array(n + 1).fill(0);
  const ln2 = Math.log(2);
  for (let m = 2; m <= n; m++) {
    let total = 0.0;
    for (let k = 1; k < m; k++) {
      const weight = Math.exp(logFactorial[m] - logFactorial[k] - logFactorial[m - k] - m * ln2);
      total += weight * expected[k];
    }
    expected[m] = (1 + total) / (1 - Math.pow(2.0, -m));
  }
  return expected[n];
}

/** Direct simulation, used only as an independent cross-check. */
function simulateRounds(n, rng) {
  let rounds = 0;
  while (n > 1) {
    let heads = 0;
    for (let i = 0; i < n; i++) {
      if (rng.nextDouble() < 0.5) {
        heads++;
      }
    }
    n = heads;
    rounds++;
  }
  return rounds;
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

function close(a, b) {
  return Math.abs(a - b) <= 1e-9;
}

function runTests() {
  let result = expectedRounds(1);
  check(1, result === 0, `one coin needs no rounds | Expected: 0, Got: ${result}`);

  result = expectedRounds(0);
  check(2, result === 0, `no coins | Expected: 0, Got: ${result}`);

  // Two coins: play ends unless both land heads (prob 1/4), so the expected number of rounds is 1 / (3/4) = 4/3.
  result = expectedRounds(2);
  check(3, close(result, 4.0 / 3), `n=2 | Expected: ${4.0 / 3}, Got: ${result}`);

  // Hand-derived: E(3) = (1 + 3 * (4/3) / 8) / (7/8) = 12/7.
  result = expectedRounds(3);
  check(4, close(result, 12.0 / 7), `n=3 | Expected: ${12.0 / 7}, Got: ${result}`);

  check(5, throwsError(() => expectedRounds(-1), RangeError), "n=-1 raises IllegalArgumentException (RangeError)");

  result = expectedRounds(1024);
  check(6, 9.5 < result && result < 10.5, `n=1024 is about log2(1024)=10 | Expected: 9.5 < E < 10.5, Got: ${result}`);

  // Cross-check the recursion against an independent Monte Carlo simulation. The generator is seeded, so this
  // is deterministic.
  const rng = new Random(12345);
  const trials = 20000;
  let totalRounds = 0;
  for (let t = 0; t < trials; t++) {
    totalRounds += simulateRounds(8, rng);
  }
  const simulated = totalRounds / trials;
  const exact = expectedRounds(8);
  check(7, Math.abs(simulated - exact) < 0.05, `n=8 simulation (seeded) vs recursion | Exact: ${exact.toFixed(4)}, Simulated: ${simulated.toFixed(4)}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
