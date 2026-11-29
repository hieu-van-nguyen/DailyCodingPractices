/*
 * This problem was asked by Two Sigma.
 *
 * A knight is placed on a given square on an 8 x 8 chessboard. It is then
 * moved randomly several times, where each move is a standard knight move. If
 * the knight jumps off the board at any point, however, it is not allowed to
 * jump back on.
 *
 * After k moves, what is the probability that the knight remains on the
 * board?
 */

"use strict";

const KNIGHT_MOVES = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];

function bigGcd(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b !== 0n) {
    [a, b] = [b, a % b];
  }
  return a;
}

/**
 * Exact rational number (BigInt numerator / positive denominator, always in lowest terms); it plays the
 * role of Python's fractions.Fraction.
 */
class Fraction {
  constructor(numerator, denominator) {
    let n = numerator;
    let d = denominator;
    if (d < 0n) {
      n = -n;
      d = -d;
    }
    const g = bigGcd(n, d);
    if (g !== 0n && g !== 1n) {
      n /= g;
      d /= g;
    }
    this.num = n;
    this.den = d;
  }

  /** Builds numerator / denominator (BigInt or Number); a zero denominator throws RangeError. */
  static of(numerator, denominator) {
    const d = BigInt(denominator);
    if (d === 0n) {
      throw new RangeError("zero denominator");
    }
    return new Fraction(BigInt(numerator), d);
  }

  plus(other) {
    return new Fraction(this.num * other.den + other.num * this.den, this.den * other.den);
  }

  dividedBy(divisor) {
    if (divisor === 0) {
      throw new RangeError("division by zero");
    }
    return new Fraction(this.num, this.den * BigInt(divisor));
  }

  isZero() {
    return this.num === 0n;
  }

  denominator() {
    return this.den;
  }

  compareTo(other) {
    const left = this.num * other.den;
    const right = other.num * this.den;
    return left < right ? -1 : left > right ? 1 : 0;
  }

  equals(other) {
    return other instanceof Fraction && this.num === other.num && this.den === other.den;
  }

  doubleValue() {
    // Both parts stay far below the double range here (8^100 is about 1e90).
    return Number(this.num) / Number(this.den);
  }

  toString() {
    return this.den === 1n ? this.num.toString() : `${this.num}/${this.den}`;
  }
}
Fraction.ZERO = new Fraction(0n, 1n);
Fraction.ONE = new Fraction(1n, 1n);

function zeros(size) {
  return Array.from({ length: size }, () => new Array(size).fill(Fraction.ZERO));
}

/**
 * Each move picks one of the 8 knight jumps with probability 1/8 (jumps that leave the board are still
 * chosen, they just end the knight's time on the board for good, since it may not return). So the
 * probability of still being on the board after k moves is the probability mass that has never left.
 *
 * DP over moves: mass[r][c] is the probability that after j moves the knight is on the board AND
 * standing on (r, c). One more move sends 1/8 of each square's mass to every jump that lands on the board;
 * the mass sent off the board is dropped. The answer is the total mass left after k moves. Fractions keep it
 * exact (the answer is always a multiple of 1/8^k).
 *
 * The start is a (row, col) on the size x size board (default 8 x 8, default start the corner (0, 0)), and
 * k >= 0 (RangeError otherwise). With k = 0 the answer is 1.
 *
 * Time Complexity: O(k * size^2 * 8)
 * Space Complexity: O(size^2)
 */
function knightStayProbability(k, row = 0, col = 0, size = 8) {
  if (k < 0) {
    throw new RangeError("k must not be negative");
  }
  if (!(0 <= row && row < size && 0 <= col && col < size)) {
    throw new RangeError("the start square must be on the board");
  }

  let mass = zeros(size);
  mass[row][col] = Fraction.ONE;
  for (let move = 0; move < k; move++) {
    const after = zeros(size);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!mass[r][c].isZero()) {
          const share = mass[r][c].dividedBy(8);
          for (const d of KNIGHT_MOVES) {
            const nr = r + d[0];
            const nc = c + d[1];
            if (0 <= nr && nr < size && 0 <= nc && nc < size) {
              after[nr][nc] = after[nr][nc].plus(share);
            }
          }
        }
      }
    }
    mass = after;
  }
  let total = Fraction.ZERO;
  for (const line of mass) {
    for (const value of line) {
      total = total.plus(value);
    }
  }
  return total;
}

function count(r, c, movesLeft, size) {
  if (movesLeft === 0) {
    return 1;
  }
  let total = 0;
  for (const d of KNIGHT_MOVES) {
    const nr = r + d[0];
    const nc = c + d[1];
    if (0 <= nr && nr < size && 0 <= nc && nc < size) {
      total += count(nr, nc, movesLeft - 1, size);
    }
  }
  return total;
}

/** Independent oracle: count the move sequences (out of 8^k) that never leave the board. */
function knightStayProbabilityByPaths(k, row, col, size = 8) {
  return Fraction.of(BigInt(count(row, col, k, size)), 8n ** BigInt(k));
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

// Java's %.3e prints a two-digit exponent (e.g. 1.234e-07).
function formatExp3(x) {
  const [mantissa, exponent] = x.toExponential(3).split("e");
  const sign = exponent[0];
  const digits = exponent.slice(1).padStart(2, "0");
  return `${mantissa}e${sign}${digits}`;
}

function runTests() {
  check(1, knightStayProbability(0, 3, 4).equals(Fraction.ONE),
    "with no moves the knight is certainly still on the board");
  check(2, knightStayProbability(1, 0, 0).equals(Fraction.of(1, 4)),
    "one move from a corner: only 2 of 8 jumps stay on the board");
  check(3, knightStayProbability(1, 3, 3).equals(Fraction.ONE),
    "one move from a central square: all 8 jumps stay on");
  check(4, knightStayProbability(1, 0, 3).equals(Fraction.of(1, 2)),
    `one move from the middle of an edge: 4 of 8 stay | Got: ${knightStayProbability(1, 0, 3)}`);

  const starts = [[0, 0], [0, 3], [1, 1], [3, 3], [2, 5], [7, 7]];
  let bad = [];
  for (let k = 0; k < 6; k++) {
    for (const s of starts) {
      if (!knightStayProbability(k, s[0], s[1]).equals(knightStayProbabilityByPaths(k, s[0], s[1]))) {
        bad.push(`(${k}, ${s[0]},${s[1]})`);
      }
    }
  }
  check(5, bad.length === 0,
    `k up to 5 from six different squares: equals counting all 8^k move sequences | Bad: [${bad.join(", ")}]`);

  const values = [];
  for (let k = 0; k < 12; k++) {
    values.push(knightStayProbability(k, 0, 0));
  }
  let nonIncreasing = true;
  for (let i = 0; i + 1 < values.length; i++) {
    nonIncreasing = nonIncreasing && values[i].compareTo(values[i + 1]) >= 0;
  }
  check(6, nonIncreasing && values[11].compareTo(values[1]) < 0, "the probability never increases as k grows");

  const symmetric = knightStayProbability(4, 0, 0).equals(knightStayProbability(4, 0, 7))
    && knightStayProbability(4, 0, 0).equals(knightStayProbability(4, 7, 0))
    && knightStayProbability(4, 0, 0).equals(knightStayProbability(4, 7, 7));
  const m = knightStayProbability(5, 2, 6);
  const mirrored = m.equals(knightStayProbability(5, 5, 1)) && m.equals(knightStayProbability(5, 2, 1))
    && m.equals(knightStayProbability(5, 5, 6));
  check(7, symmetric && mirrored, "the four corners (and mirror-image squares) give identical answers");

  const result = knightStayProbability(7, 4, 4);
  const denominatorOk = (8n ** 7n) % result.denominator() === 0n;
  check(8, denominatorOk && result.compareTo(Fraction.ZERO) > 0 && result.compareTo(Fraction.ONE) < 0,
    `exact result for k = 7: a fraction with denominator dividing 8^7 | Got: ${result}`);

  const after100 = knightStayProbability(100, 3, 3).doubleValue();
  check(9, 0 < after100 && after100 < 1e-6,
    `after 100 moves the knight has almost surely fallen off (${formatExp3(after100)})`);

  bad = [];
  for (let size = 3; size <= 5; size++) {
    const sizeStarts = [[0, 0], [1, 1], [size - 1, 1]];
    for (let k = 0; k < 5; k++) {
      for (const s of sizeStarts) {
        if (!knightStayProbability(k, s[0], s[1], size).equals(knightStayProbabilityByPaths(k, s[0], s[1], size))) {
          bad.push(`(${size}, ${k}, ${s[0]},${s[1]})`);
        }
      }
    }
  }
  const ok = bad.length === 0 && knightStayProbability(1, 1, 1, 3).equals(Fraction.ZERO)
    && knightStayProbability(1, 0, 0, 5).equals(Fraction.of(1, 4));
  check(10, ok,
    `other board sizes (3, 4, 5) match path counting; on a 3 x 3 board no jump from the centre stays on | Bad: [${bad.join(", ")}]`);

  const invalid = [[-1, 0, 0], [1, 8, 0], [1, 0, -1]];
  const errors = [];
  for (const a of invalid) {
    if (!throwsError(() => knightStayProbability(a[0], a[1], a[2]), RangeError)) {
      errors.push(`(${a[0]}, ${a[1]},${a[2]})`);
    }
  }
  check(11, errors.length === 0, `negative k or an off-board start raises RangeError | Accepted: [${errors.join(", ")}]`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
