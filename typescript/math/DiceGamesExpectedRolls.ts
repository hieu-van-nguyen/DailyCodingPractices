/*
 * This problem was asked by Two Sigma.
 *
 * Alice wants to join her school's Probability Student Club. Membership
 * dues are computed via one of two simple probabilistic games.
 *
 * The first game: roll a die repeatedly. Stop rolling once you get a five
 * followed by a six. Your number of rolls is the amount you pay, in
 * dollars.
 *
 * The second game: same, except that the stopping condition is a five
 * followed by a five.
 *
 * Which of the two games should Alice elect to play? Does it even matter?
 * Write a program to simulate the two games and calculate their expected
 * value.
 *
 * Answer: it matters. Game 1 (five then six) costs 36 dollars on average;
 * game 2 (five then five) costs 42. Alice should choose the first game.
 * Both patterns occur at the same long-run rate (one position in 36), but
 * "55" can overlap itself (555 contains it twice) so its matches arrive in
 * clumps and the first one takes longer. Concretely, after rolling a 5, a
 * miss in game 1 can still be a 5, which keeps the partial match alive; a
 * miss in game 2 is never a 5, so progress always resets to zero.
 */

export {};

const LONG_MIN = -(2n ** 63n);
const LONG_MAX = 2n ** 63n - 1n;

/** Math.multiplyExact / Math.addExact for 64-bit longs (bigint), throwing RangeError on overflow. */
function exact64(x: bigint): bigint {
  if (x < LONG_MIN || x > LONG_MAX) {
    throw new RangeError("long overflow");
  }
  return x;
}

function gcd(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    [x, y] = [y, x % y];
  }
  return x;
}

/**
 * Exact rational number (bigint numerator / positive denominator, always in lowest terms), playing the
 * role of Python's fractions.Fraction for the Gaussian elimination below.
 */
class Fraction {
  static readonly ZERO: Fraction = new Fraction(0n, 1n);
  static readonly ONE: Fraction = new Fraction(1n, 1n);

  readonly num: bigint;
  readonly den: bigint;

  private constructor(numerator: bigint, denominator: bigint) {
    if (denominator === 0n) {
      throw new Error("zero denominator");
    }
    let n = numerator;
    let d = denominator;
    if (d < 0n) {
      n = -n;
      d = -d;
    }
    const g = gcd(n, d);
    if (g !== 0n && g !== 1n) {
      n = n / g;
      d = d / g;
    }
    this.num = n;
    this.den = d;
  }

  static of(numerator: bigint | number, denominator: bigint | number): Fraction {
    return new Fraction(BigInt(numerator), BigInt(denominator));
  }

  plus(o: Fraction): Fraction {
    return new Fraction(this.num * o.den + o.num * this.den, this.den * o.den);
  }

  minus(o: Fraction): Fraction {
    return new Fraction(this.num * o.den - o.num * this.den, this.den * o.den);
  }

  times(o: Fraction): Fraction {
    return new Fraction(this.num * o.num, this.den * o.den);
  }

  dividedBy(o: Fraction): Fraction {
    return new Fraction(this.num * o.den, this.den * o.num);
  }

  isZero(): boolean {
    return this.num === 0n;
  }

  equals(o: unknown): boolean {
    return o instanceof Fraction && this.num === o.num && this.den === o.den;
  }

  toString(): string {
    return this.den === 1n ? this.num.toString() : `${this.num}/${this.den}`;
  }
}

function arraysEqual(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      return false;
    }
  }
  return true;
}

/**
 * Closed form for the expected number of rolls until `pattern` first appears as a consecutive run: the
 * sum of faces^k over every k for which the pattern's first k symbols equal its last k symbols (including
 * k = len(pattern) itself). Self-overlap adds terms, which is exactly why "55" takes longer than "56".
 * The result is a long (bigint); a RangeError is thrown if it would overflow 64 bits.
 *
 * Time Complexity: O(len(pattern)^2)
 * Space Complexity: O(1)
 */
function expectedRollsFormula(pattern: readonly number[], faces: number = 6): bigint {
  const n = pattern.length;
  let total = 0n;
  let power = 1n;
  for (let k = 1; k <= n; k++) {
    power = exact64(power * BigInt(faces));
    if (arraysEqual(pattern.slice(0, k), pattern.slice(n - k, n))) {
      total = exact64(total + power);
    }
  }
  return total;
}

/**
 * Independent exact computation, by solving the linear equations of the pattern-matching automaton: state i
 * means "the last i rolls match the first i symbols of the pattern". E[i] = 1 + sum over each face of
 * (1/faces) * E[next state], with E[len(pattern)] = 0. The system is solved with Gaussian elimination in exact
 * fractions. All faces that do not occur in the pattern behave identically and are lumped into one "other"
 * symbol that always resets the state to 0.
 */
function expectedRollsExact(pattern: readonly number[], faces: number = 6): Fraction {
  const n = pattern.length;
  if (n === 0) {
    throw new Error("pattern must not be empty");
  }
  const distinct: number[] = [...new Set(pattern)].sort((a, b) => a - b);
  const otherFaces = faces - distinct.length;

  // Equations: E[i] - sum_s w[s] * E[next(i, s)] = 1 for i < n; E[n] = 0.
  const matrix: Fraction[][] = [];
  for (let i = 0; i < n; i++) {
    matrix.push(new Array<Fraction>(n + 1).fill(Fraction.ZERO));
  }
  for (let i = 0; i < n; i++) {
    matrix[i][i] = matrix[i][i].plus(Fraction.ONE);
    for (const symbol of distinct) {
      const j = nextState(pattern, i, symbol);
      if (j < n) {
        matrix[i][j] = matrix[i][j].minus(Fraction.of(1, faces));
      }
    }
    // the "other" symbol always resets to state 0
    matrix[i][0] = matrix[i][0].minus(Fraction.of(otherFaces, faces));
    matrix[i][n] = Fraction.ONE;
  }

  for (let col = 0; col < n; col++) {
    let pivot = -1;
    for (let r = col; r < n; r++) {
      if (!matrix[r][col].isZero()) {
        pivot = r;
        break;
      }
    }
    if (pivot < 0) {
      throw new Error("singular system");
    }
    const tmp = matrix[col];
    matrix[col] = matrix[pivot];
    matrix[pivot] = tmp;
    const scale = matrix[col][col];
    for (let c = 0; c <= n; c++) {
      matrix[col][c] = matrix[col][c].dividedBy(scale);
    }
    for (let r = 0; r < n; r++) {
      if (r !== col && !matrix[r][col].isZero()) {
        const factor = matrix[r][col];
        for (let c = 0; c <= n; c++) {
          matrix[r][c] = matrix[r][c].minus(factor.times(matrix[col][c]));
        }
      }
    }
  }
  return matrix[0][n];
}

/** Automaton transition: longest prefix of the pattern that is a suffix of (first `state` symbols + symbol). */
function nextState(pattern: readonly number[], state: number, symbol: number): number {
  const n = pattern.length;
  const text: number[] = pattern.slice(0, state + 1);
  while (text.length < state + 1) {
    text.push(0);
  }
  text[state] = symbol;
  for (let length = Math.min(text.length, n); length >= 1; length--) {
    let matches = true;
    for (let i = 0; i < length && matches; i++) {
      matches = text[text.length - length + i] === pattern[i];
    }
    if (matches) {
      return length;
    }
  }
  return 0;
}

/** Seeded PRNG (mulberry32) returning doubles in [0, 1). Stream differs from java.util.Random. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

/** Plays one game and returns the number of rolls it took. */
function simulateGame(pattern: readonly number[], rng: () => number, faces: number): number {
  const recent: number[] = new Array<number>(pattern.length).fill(0); // the last pattern.length rolls, oldest first
  let rolls = 0;
  while (true) {
    recent.copyWithin(0, 1);
    recent[recent.length - 1] = nextInt(rng, faces) + 1;
    rolls++;
    if (rolls >= pattern.length && arraysEqual(recent, pattern)) {
      return rolls;
    }
  }
}

function simulateExpectedRolls(pattern: readonly number[], trials: number, rng: () => number): number {
  let total = 0; // number is exact here: sums stay far below 2^53
  for (let t = 0; t < trials; t++) {
    total += simulateGame(pattern, rng, 6);
  }
  return total / trials;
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
  const game1 = [5, 6];
  const game2 = [5, 5];

  const result1 = expectedRollsFormula(game1);
  const result2 = expectedRollsFormula(game2);
  check(1, result1 === 36n, `game 1 (five then six), formula | Expected: 36, Got: ${result1}`);
  check(2, result2 === 42n, `game 2 (five then five), formula | Expected: 42, Got: ${result2}`);

  const exact1 = expectedRollsExact(game1);
  const exact2 = expectedRollsExact(game2);
  check(
    3,
    exact1.equals(Fraction.of(36, 1)) && exact2.equals(Fraction.of(42, 1)),
    `exact automaton solve agrees: 36 and 42 | Got: ${exact1}, ${exact2}`,
  );

  const others = [[1], [1, 2], [1, 1], [1, 2, 1], [3, 3, 3], [1, 2, 3], [2, 1, 2, 1], [4, 4, 5]];
  let ok = true;
  for (const p of others) {
    ok = Fraction.of(expectedRollsFormula(p), 1).equals(expectedRollsExact(p)) && ok;
  }
  check(4, ok, "formula equals the exact solver on 8 other patterns, incl. overlapping ones");

  check(5, result1 < result2, "game 1 is cheaper, so Alice should pick it");

  // Single-symbol check with a known answer: waiting for one specific face takes 6 rolls on average.
  check(6, expectedRollsFormula([3]) === 6n, "one specific face: 6 rolls");

  // Seeded Monte Carlo: deterministic, loose tolerance against the exact answers.
  const rng = mulberry32(2026);
  const sim1 = simulateExpectedRolls(game1, 30000, rng);
  const sim2 = simulateExpectedRolls(game2, 30000, rng);
  ok = Math.abs(sim1 - 36) < 1.5 && Math.abs(sim2 - 42) < 1.5 && sim1 < sim2;
  check(7, ok, `seeded simulation (30000 games each) is near 36 and 42 | Got: ${sim1.toFixed(2)}, ${sim2.toFixed(2)}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
