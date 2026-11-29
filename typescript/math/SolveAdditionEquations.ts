/*
 * This problem was asked by Google.
 *
 * You are given a series of arithmetic equations as a string, such as:
 *
 * ```
 * y = x + 1
 * 5 = x + 3
 * 10 = z + y + 2
 * ```
 *
 * The equations use addition only and are separated by newlines. Return a mapping of all variables to their values. If it's not possible, then return null.
 *
 * In this example, you should return:
 *
 * ```
 * {
 *   x: 2,
 *   y: 3,
 *   z: 5
 * }
 * ```
 */

export {};

function bigGcd(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

/**
 * Exact rational number (bigint numerator / positive denominator, always in lowest terms); it plays the
 * role of Python's `fractions.Fraction`. A whole value prints as a plain integer ("3"), others as
 * "3/2". (Python returned an int for whole values and a Fraction otherwise; here every value is a Fraction,
 * and isInteger() tells the two apart.)
 */
class Fraction {
  static readonly ZERO: Fraction = new Fraction(0n, 1n);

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

  static of(value: bigint | number): Fraction {
    return new Fraction(typeof value === "bigint" ? value : BigInt(value), 1n);
  }

  /** Builds numerator / denominator; a zero denominator throws an Error. */
  static ratio(numerator: number, denominator: number): Fraction {
    if (denominator === 0) {
      throw new Error("zero denominator");
    }
    return new Fraction(BigInt(numerator), BigInt(denominator));
  }

  minus(other: Fraction): Fraction {
    return new Fraction(this.num * other.den - other.num * this.den, this.den * other.den);
  }

  times(other: Fraction): Fraction {
    return new Fraction(this.num * other.num, this.den * other.den);
  }

  divide(other: Fraction): Fraction {
    if (other.num === 0n) {
      throw new Error("division by zero");
    }
    return new Fraction(this.num * other.den, this.den * other.num);
  }

  isZero(): boolean {
    return this.num === 0n;
  }

  isInteger(): boolean {
    return this.den === 1n;
  }

  equals(o: unknown): boolean {
    return o instanceof Fraction && this.num === o.num && this.den === o.den;
  }

  toString(): string {
    return this.isInteger() ? this.num.toString() : `${this.num}/${this.den}`;
  }
}

/** One parsed side of an equation: variable coefficients plus a constant. */
interface Side {
  coefficients: Map<string, number>;
  constant: bigint;
}

function isIdentifier(term: string): boolean {
  if (term.length === 0 || !(/^\p{L}$/u.test(term.charAt(0)) || term.charAt(0) === "_")) {
    return false;
  }
  for (let i = 1; i < term.length; i++) {
    if (!(/^[\p{L}\p{Nd}]$/u.test(term.charAt(i)) || term.charAt(i) === "_")) {
      return false;
    }
  }
  return true;
}

function isInteger(term: string): boolean {
  const start = term.startsWith("-") || term.startsWith("+") ? 1 : 0;
  if (term.length === start) {
    return false;
  }
  for (let i = start; i < term.length; i++) {
    if (term.charAt(i) < "0" || term.charAt(i) > "9") {
      return false;
    }
  }
  return true;
}

/** Parses 'a + b + 3' into coefficients and a constant. */
function parseSide(side: string): Side {
  const coefficients = new Map<string, number>();
  let constant = 0n;
  for (const raw of side.split("+")) {
    const term = raw.trim();
    if (term.length === 0) {
      throw new Error("empty term");
    }
    if (isInteger(term)) {
      constant += BigInt(term.startsWith("+") ? term.substring(1) : term);
    } else if (isIdentifier(term)) {
      coefficients.set(term, (coefficients.get(term) ?? 0) + 1);
    } else {
      throw new Error(`invalid term '${term}'`);
    }
  }
  return { coefficients, constant };
}

function nonBlankLines(text: string): string[] {
  const lines: string[] = [];
  for (const line of text.split(/\r\n|[\n\u000B\u000C\r\u0085\u2028\u2029]/)) {
    if (line.trim().length > 0) {
      lines.push(line);
    }
  }
  return lines;
}

/** Sorted set of names (Java TreeSet<String>): UTF-16 code unit order, like Array.sort(). */
function sortedNames(sets: Iterable<string>[]): string[] {
  const names = new Set<string>();
  for (const s of sets) {
    for (const name of s) {
      names.add(name);
    }
  }
  return [...names].sort();
}

/**
 * Every line 'left = right' is a linear equation. Moving all variables to the left and constants to the
 * right gives a row of coefficients and a right-hand side; a variable repeated in a line (x + x) gets
 * coefficient 2 and one on both sides cancels. The rows are reduced with exact Gaussian elimination over
 * Fractions (no rounding):
 * - a row 0 = nonzero means the equations contradict each other: null;
 * - after elimination every variable needs its own pivot, otherwise its value is not determined
 *   (x + y = 3 alone): null.
 *
 * Otherwise return {variable: value} sorted by name (a Map built in sorted key order); a value is a
 * Fraction that prints as an integer when whole (2x = 3 gives 3/2). Blank lines are ignored; a line that is
 * not 'sum = sum' throws an Error. An input with no equations has no variables and returns an empty map.
 *
 * Time Complexity: O(E * V^2) for E equations and V variables
 * Space Complexity: O(E * V)
 */
function solveEquations(text: string): Map<string, Fraction> | null {
  const rowCoefficients: Array<Map<string, number>> = [];
  const rowConstants: bigint[] = [];
  const nameSets: Array<Iterable<string>> = [];
  for (const line of nonBlankLines(text)) {
    let equalsSigns = 0;
    for (let i = 0; i < line.length; i++) {
      if (line.charAt(i) === "=") {
        equalsSigns++;
      }
    }
    if (equalsSigns !== 1) {
      throw new Error(`expected exactly one '=' in '${line}'`);
    }
    const at = line.indexOf("=");
    const left = parseSide(line.substring(0, at));
    const right = parseSide(line.substring(at + 1));
    const coefficients = new Map<string, number>(left.coefficients);
    for (const [key, value] of right.coefficients) {
      coefficients.set(key, (coefficients.get(key) ?? 0) - value);
    }
    rowCoefficients.push(coefficients);
    rowConstants.push(right.constant - left.constant);
    nameSets.push(left.coefficients.keys());
    nameSets.push(right.coefficients.keys());
  }

  const order = sortedNames(nameSets);
  const width = order.length;
  const rowCount = rowCoefficients.length;
  const matrix: Fraction[][] = [];
  for (let r = 0; r < rowCount; r++) {
    const row: Fraction[] = [];
    for (let c = 0; c < width; c++) {
      row.push(Fraction.of(rowCoefficients[r]!.get(order[c]!) ?? 0));
    }
    row.push(Fraction.of(rowConstants[r]!));
    matrix.push(row);
  }

  let pivotRow = 0;
  const pivotColumns: number[] = [];
  for (let column = 0; column < width; column++) {
    let pivot = -1;
    for (let r = pivotRow; r < rowCount; r++) {
      if (!matrix[r]![column]!.isZero()) {
        pivot = r;
        break;
      }
    }
    if (pivot < 0) {
      continue;
    }
    const swap = matrix[pivotRow]!;
    matrix[pivotRow] = matrix[pivot]!;
    matrix[pivot] = swap;
    const divisor = matrix[pivotRow]![column]!;
    for (let c = 0; c <= width; c++) {
      matrix[pivotRow]![c] = matrix[pivotRow]![c]!.divide(divisor);
    }
    for (let r = 0; r < rowCount; r++) {
      if (r !== pivotRow && !matrix[r]![column]!.isZero()) {
        const factor = matrix[r]![column]!;
        for (let c = 0; c <= width; c++) {
          matrix[r]![c] = matrix[r]![c]!.minus(factor.times(matrix[pivotRow]![c]!));
        }
      }
    }
    pivotColumns.push(column);
    pivotRow++;
  }
  for (let r = pivotRow; r < rowCount; r++) {
    if (!matrix[r]![width]!.isZero()) {
      return null; // 0 = nonzero: contradiction
    }
  }
  if (pivotColumns.length < width) {
    return null; // some variable is not determined
  }
  const result = new Map<string, Fraction>();
  for (let index = 0; index < pivotColumns.length; index++) {
    result.set(order[pivotColumns[index]!]!, matrix[index]![width]!);
  }
  return result;
}

function evaluate(side: Side, assignment: Map<string, number>): bigint {
  let total = side.constant;
  for (const [name, coefficient] of side.coefficients) {
    total += BigInt(coefficient) * BigInt(assignment.get(name)!);
  }
  return total;
}

/**
 * Independent oracle for small systems: try every assignment of integers in [low, high] and return the
 * mapping if exactly one satisfies every equation, null if none or several do.
 */
function solveByBruteForce(text: string, low: number = -8, high: number = 8): Map<string, Fraction> | null {
  const equations: Array<[Side, Side]> = [];
  const nameSets: Array<Iterable<string>> = [];
  for (const line of nonBlankLines(text)) {
    const at = line.indexOf("=");
    const left = parseSide(line.substring(0, at));
    const right = parseSide(line.substring(at + 1));
    equations.push([left, right]);
    nameSets.push(left.coefficients.keys());
    nameSets.push(right.coefficients.keys());
  }
  const order = sortedNames(nameSets);
  const values: number[] = new Array<number>(order.length).fill(low);
  let found: Map<string, Fraction> | null = null;
  while (true) {
    const assignment = new Map<string, number>();
    for (let i = 0; i < values.length; i++) {
      assignment.set(order[i]!, values[i]!);
    }
    let all = true;
    for (const equation of equations) {
      if (evaluate(equation[0], assignment) !== evaluate(equation[1], assignment)) {
        all = false;
        break;
      }
    }
    if (all) {
      if (found !== null) {
        return null;
      }
      found = new Map<string, Fraction>();
      for (let i = 0; i < values.length; i++) {
        found.set(order[i]!, Fraction.of(values[i]!));
      }
    }
    let position = values.length - 1; // odometer increment, last variable fastest
    while (position >= 0 && values[position] === high) {
      values[position] = low;
      position--;
    }
    if (position < 0) {
      return found;
    }
    values[position]!++;
  }
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Order-insensitive map equality (Java Map.equals); keys compared by value, values via Fraction.equals. */
function mapsEqual(a: Map<string, Fraction>, b: Map<string, Fraction>): boolean {
  if (a.size !== b.size) {
    return false;
  }
  for (const [key, value] of a) {
    const other = b.get(key);
    if (other === undefined || !value.equals(other)) {
      return false;
    }
  }
  return true;
}

/** Java TreeMap.toString style: {x=2, y=3}; null prints as "null". */
function fmtMap(map: Map<string, Fraction> | null): string {
  if (map === null) {
    return "null";
  }
  const keys = [...map.keys()].sort();
  return `{${keys.map((k) => `${k}=${map.get(k)!.toString()}`).join(", ")}}`;
}

/** Builds an expected map from alternating name, value pairs (whole numbers or Fractions). */
function expect(...pairs: Array<string | number | Fraction>): Map<string, Fraction> {
  const map = new Map<string, Fraction>();
  for (let i = 0; i < pairs.length; i += 2) {
    const value = pairs[i + 1]!;
    map.set(pairs[i] as string, value instanceof Fraction ? value : Fraction.of(value as number));
  }
  return map;
}

function show(text: string): string {
  return `'${text.replaceAll("\n", "\\n")}'`;
}

/** Small deterministic PRNG (stands in for java.util.Random(seed)). */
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

/** Fisher-Yates shuffle (stands in for Collections.shuffle(list, rng)). */
function shuffle<T>(items: T[], rng: () => number): void {
  for (let i = items.length; i > 1; i--) {
    const j = nextInt(rng, i);
    const tmp = items[i - 1]!;
    items[i - 1] = items[j]!;
    items[j] = tmp;
  }
}

function main(): void {
  const prompt = "y = x + 1\n5 = x + 3\n10 = z + y + 2";
  let result = solveEquations(prompt);
  check(
    1,
    result !== null && mapsEqual(expect("x", 2, "y", 3, "z", 5), result),
    `prompt example | Expected: {x=2, y=3, z=5}, Got: ${fmtMap(result)}`,
  );

  const texts = [
    "x = 4",
    "4 = x",
    "x + x = 6",
    "2 = x + x + x",
    "x + 3 = x + 5", // contradiction
    "x = 1\nx = 2",
    "x + y = 3", // undetermined
    "x = y + 1\ny = x + 1",
    "x + y = 10\nx = y + 2",
    "a = b + c\nb = 1\nc = 2\n\n",
    "x = x", // x never constrained
    "5 = 5",
    "5 = 6",
    "",
    "x + 1 = 1",
  ];
  const expecteds: Array<Map<string, Fraction> | null> = [
    expect("x", 4),
    expect("x", 4),
    expect("x", 3),
    expect("x", Fraction.ratio(2, 3)),
    null,
    null,
    null,
    null,
    expect("x", 6, "y", 4),
    expect("a", 3, "b", 1, "c", 2),
    null,
    expect(),
    null,
    expect(),
    expect("x", 0),
  ];
  let number = 1;
  for (let i = 0; i < texts.length; i++) {
    number++;
    result = solveEquations(texts[i]!);
    const expected = expecteds[i]!;
    const ok = expected === null ? result === null : result !== null && mapsEqual(expected, result);
    check(number, ok, `${show(texts[i]!)} | Expected: ${fmtMap(expected)}, Got: ${fmtMap(result)}`);
  }

  number++;
  const malformed = ["x", "x = ", " = 3", "x == 3", "x = 3 = 4", "x + = 3", "x * 2 = 4", "3x = 6", "x = -", "x y = 3"];
  const accepted: string[] = [];
  for (const text of malformed) {
    try {
      solveEquations(text);
      accepted.push(text);
    } catch (e: unknown) {
      // expected
    }
  }
  check(number, accepted.length === 0, `malformed lines raise an Error | Accepted: [${accepted.join(", ")}]`);

  number++;
  const rng = mulberry32(180);
  const bad: string[] = [];
  let solved = 0;
  let unsolved = 0;
  for (let round = 0; round < 300; round++) {
    const pool = ["a", "b", "c", "d"];
    shuffle(pool, rng);
    const names = pool.slice(0, 1 + nextInt(rng, 3));
    const hidden = new Map<string, number>();
    for (const name of names) {
      hidden.set(name, nextInt(rng, 7));
    }
    const lines: string[] = [];
    const equationCount = 1 + nextInt(rng, 4);
    for (let e = 0; e < equationCount; e++) {
      const termCount = 1 + nextInt(rng, 3);
      const terms: string[] = [];
      let total = 0;
      for (let t = 0; t < termCount; t++) {
        const term = names[nextInt(rng, names.length)]!;
        terms.push(term);
        total += hidden.get(term)!;
      }
      const extra = nextInt(rng, 4);
      const sum = terms.join(" + ");
      lines.push(rng() < 0.5 ? `${total + extra} = ${sum} + ${extra}` : `${sum} + ${extra} = ${total + extra}`);
    }
    const text = lines.join("\n");
    const ours = solveEquations(text);
    const theirs = solveByBruteForce(text);
    const mentioned = new Set<string>();
    for (const name of names) {
      if (text.includes(name)) {
        mentioned.add(name);
      }
    }
    if (ours === null) {
      unsolved++;
    } else {
      solved++;
      const truth = new Map<string, Fraction>();
      for (const name of mentioned) {
        truth.set(name, Fraction.of(hidden.get(name)!));
      }
      if (!mapsEqual(ours, truth)) {
        bad.push(text);
      }
    }
    // unique-in-range search must agree with the exact solver
    if (ours === null ? theirs !== null : theirs === null || !mapsEqual(ours, theirs)) {
      bad.push(text);
    }
  }
  check(
    number,
    bad.length === 0 && solved > 30 && unsolved > 30,
    `300 seeded random systems built from a hidden solution (${solved} determined, ${unsolved} not): the exact solver returns the hidden solution (or null) and agrees with the unique-solution search over -8..8 | Bad: ${bad.length === 0 ? "[]" : show(bad[0]!)}`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
