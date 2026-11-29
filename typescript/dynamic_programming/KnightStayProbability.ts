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

export {};

const KNIGHT_MOVES: number[][] = [
  [-2, -1],
  [-2, 1],
  [-1, -2],
  [-1, 2],
  [1, -2],
  [1, 2],
  [2, -1],
  [2, 1],
];

function bigAbs(x: bigint): bigint {
  return x < 0n ? -x : x;
}

function bigGcd(a: bigint, b: bigint): bigint {
  let x = bigAbs(a);
  let y = bigAbs(b);
  while (y !== 0n) {
    [x, y] = [y, x % y];
  }
  return x;
}

/**
 * Exact rational number (bigint numerator / positive denominator, always in lowest terms); it plays the
 * role of Python's `fractions.Fraction`.
 */
class Fraction {
  static readonly ZERO: Fraction = new Fraction(0n, 1n);
  static readonly ONE: Fraction = new Fraction(1n, 1n);

  private readonly num: bigint;
  private readonly den: bigint;

  private constructor(numerator: bigint, denominator: bigint) {
    let n = numerator;
    let d = denominator;
    if (d < 0n) {
      n = -n;
      d = -d;
    }
    const g = bigGcd(n, d);
    if (g !== 0n && g !== 1n) {
      n = n / g;
      d = d / g;
    }
    this.num = n;
    this.den = d;
  }

  /** Builds numerator / denominator; a zero denominator throws an Error (Java: ArithmeticException). */
  static of(numerator: bigint | number, denominator: bigint | number): Fraction {
    const n = BigInt(numerator);
    const d = BigInt(denominator);
    if (d === 0n) {
      throw new Error("zero denominator");
    }
    return new Fraction(n, d);
  }

  plus(other: Fraction): Fraction {
    return new Fraction(this.num * other.den + other.num * this.den, this.den * other.den);
  }

  dividedBy(divisor: number): Fraction {
    if (divisor === 0) {
      throw new Error("division by zero");
    }
    return new Fraction(this.num, this.den * BigInt(divisor));
  }

  isZero(): boolean {
    return this.num === 0n;
  }

  denominator(): bigint {
    return this.den;
  }

  compareTo(other: Fraction): number {
    const left = this.num * other.den;
    const right = other.num * this.den;
    return left < right ? -1 : left > right ? 1 : 0;
  }

  equals(o: unknown): boolean {
    return o instanceof Fraction && this.num === o.num && this.den === o.den;
  }

  doubleValue(): number {
    // Scaled integer division keeps precision even when both parts are far beyond 2^53.
    const scale = 10n ** 60n;
    return Number((this.num * scale) / this.den) / 1e60;
  }

  toString(): string {
    return this.den === 1n ? this.num.toString() : `${this.num}/${this.den}`;
  }
}

function zeros(size: number): Fraction[][] {
  const grid: Fraction[][] = [];
  for (let r = 0; r < size; r++) {
    grid.push(new Array<Fraction>(size).fill(Fraction.ZERO));
  }
  return grid;
}

/**
 * Each move picks one of the 8 knight jumps with probability 1/8 (jumps that leave the board are still
 * chosen, they just end the knight's time on the board for good, since it may not return). So the
 * probability of still being on the board after k moves is the probability mass that has never left.
 *
 * DP over moves: `mass[r][c]` is the probability that after j moves the knight is on the board AND
 * standing on (r, c). One more move sends 1/8 of each square's mass to every jump that lands on the board;
 * the mass sent off the board is dropped. The answer is the total mass left after k moves. Fractions keep it
 * exact (the answer is always a multiple of 1/8^k).
 *
 * The start is a (row, col) on the size x size board, and k >= 0 (Error otherwise). With k = 0 the answer
 * is 1. Defaults: the 8 x 8 board, start (0, 0).
 *
 * Time Complexity: O(k * size^2 * 8)
 * Space Complexity: O(size^2)
 */
function knightStayProbability(k: number, row: number = 0, col: number = 0, size: number = 8): Fraction {
  if (k < 0) {
    throw new Error("k must not be negative");
  }
  if (!(0 <= row && row < size && 0 <= col && col < size)) {
    throw new Error("the start square must be on the board");
  }

  let mass: Fraction[][] = zeros(size);
  mass[row][col] = Fraction.ONE;
  for (let move = 0; move < k; move++) {
    const after: Fraction[][] = zeros(size);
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

/** Independent oracle: count the move sequences (out of 8^k) that never leave the board. */
function knightStayProbabilityByPaths(k: number, row: number, col: number, size: number = 8): Fraction {
  return Fraction.of(BigInt(count(row, col, k, size)), 8n ** BigInt(k));
}

// Path counts are at most 8^5 in the tests, far below 2^53 (Java used long).
function count(r: number, c: number, movesLeft: number, size: number): number {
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

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function fmt(items: string[]): string {
  return `[${items.join(", ")}]`;
}

/** Java-style String.format("%.3e", x): two-digit minimum exponent. */
function formatExp3(x: number): string {
  const [mantissa, exponent] = x.toExponential(3).split("e");
  const sign = exponent.startsWith("-") ? "-" : "+";
  const digits = exponent.replace(/^[+-]/, "").padStart(2, "0");
  return `${mantissa}e${sign}${digits}`;
}

function main(): void {
  check(
    1,
    knightStayProbability(0, 3, 4).equals(Fraction.ONE),
    "with no moves the knight is certainly still on the board",
  );
  check(
    2,
    knightStayProbability(1, 0, 0).equals(Fraction.of(1, 4)),
    "one move from a corner: only 2 of 8 jumps stay on the board",
  );
  check(
    3,
    knightStayProbability(1, 3, 3).equals(Fraction.ONE),
    "one move from a central square: all 8 jumps stay on",
  );
  check(
    4,
    knightStayProbability(1, 0, 3).equals(Fraction.of(1, 2)),
    `one move from the middle of an edge: 4 of 8 stay | Got: ${knightStayProbability(1, 0, 3)}`,
  );

  const starts: number[][] = [
    [0, 0],
    [0, 3],
    [1, 1],
    [3, 3],
    [2, 5],
    [7, 7],
  ];
  let bad: string[] = [];
  for (let k = 0; k < 6; k++) {
    for (const s of starts) {
      if (!knightStayProbability(k, s[0], s[1]).equals(knightStayProbabilityByPaths(k, s[0], s[1]))) {
        bad.push(`(${k}, ${s[0]},${s[1]})`);
      }
    }
  }
  check(
    5,
    bad.length === 0,
    `k up to 5 from six different squares: equals counting all 8^k move sequences | Bad: ${fmt(bad)}`,
  );

  const values: Fraction[] = [];
  for (let k = 0; k < 12; k++) {
    values.push(knightStayProbability(k, 0, 0));
  }
  let nonIncreasing = true;
  for (let i = 0; i + 1 < values.length; i++) {
    nonIncreasing = nonIncreasing && values[i].compareTo(values[i + 1]) >= 0;
  }
  check(6, nonIncreasing && values[11].compareTo(values[1]) < 0, "the probability never increases as k grows");

  const symmetric =
    knightStayProbability(4, 0, 0).equals(knightStayProbability(4, 0, 7)) &&
    knightStayProbability(4, 0, 0).equals(knightStayProbability(4, 7, 0)) &&
    knightStayProbability(4, 0, 0).equals(knightStayProbability(4, 7, 7));
  const m = knightStayProbability(5, 2, 6);
  const mirrored =
    m.equals(knightStayProbability(5, 5, 1)) &&
    m.equals(knightStayProbability(5, 2, 1)) &&
    m.equals(knightStayProbability(5, 5, 6));
  check(7, symmetric && mirrored, "the four corners (and mirror-image squares) give identical answers");

  const result = knightStayProbability(7, 4, 4);
  const denominatorOk = 8n ** 7n % result.denominator() === 0n;
  check(
    8,
    denominatorOk && result.compareTo(Fraction.ZERO) > 0 && result.compareTo(Fraction.ONE) < 0,
    `exact result for k = 7: a fraction with denominator dividing 8^7 | Got: ${result}`,
  );

  const after100 = knightStayProbability(100, 3, 3).doubleValue();
  check(
    9,
    0 < after100 && after100 < 1e-6,
    `after 100 moves the knight has almost surely fallen off (${formatExp3(after100)})`,
  );

  bad = [];
  for (let size = 3; size <= 5; size++) {
    const sizeStarts: number[][] = [
      [0, 0],
      [1, 1],
      [size - 1, 1],
    ];
    for (let k = 0; k < 5; k++) {
      for (const s of sizeStarts) {
        if (!knightStayProbability(k, s[0], s[1], size).equals(knightStayProbabilityByPaths(k, s[0], s[1], size))) {
          bad.push(`(${size}, ${k}, ${s[0]},${s[1]})`);
        }
      }
    }
  }
  const ok =
    bad.length === 0 &&
    knightStayProbability(1, 1, 1, 3).equals(Fraction.ZERO) &&
    knightStayProbability(1, 0, 0, 5).equals(Fraction.of(1, 4));
  check(
    10,
    ok,
    `other board sizes (3, 4, 5) match path counting; on a 3 x 3 board no jump from the centre stays on | Bad: ${fmt(bad)}`,
  );

  const invalid: number[][] = [
    [-1, 0, 0],
    [1, 8, 0],
    [1, 0, -1],
  ];
  const errors: string[] = [];
  for (const a of invalid) {
    try {
      knightStayProbability(a[0], a[1], a[2]);
      errors.push(`(${a[0]}, ${a[1]},${a[2]})`);
    } catch (e: unknown) {
      // expected
      if (!(e instanceof Error)) {
        errors.push(`(${a[0]}, ${a[1]},${a[2]})`);
      }
    }
  }
  check(11, errors.length === 0, `negative k or an off-board start raises IllegalArgumentException | Accepted: ${fmt(errors)}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
