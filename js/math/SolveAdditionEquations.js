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

"use strict";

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
 * role of Python's fractions.Fraction. A whole value prints as a plain integer ("3"), others as
 * "3/2". (Python returned an int for whole values and a Fraction otherwise; here every value is a Fraction,
 * and isInteger() tells the two apart.)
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

  /** Fraction.of(value) for a whole number (Number or BigInt), or Fraction.of(numerator, denominator). */
  static of(numerator, denominator) {
    if (denominator === undefined) {
      return new Fraction(BigInt(numerator), 1n);
    }
    if (denominator === 0 || denominator === 0n) {
      throw new RangeError("zero denominator");
    }
    return new Fraction(BigInt(numerator), BigInt(denominator));
  }

  minus(other) {
    return new Fraction(this.num * other.den - other.num * this.den, this.den * other.den);
  }

  times(other) {
    return new Fraction(this.num * other.num, this.den * other.den);
  }

  divide(other) {
    if (other.num === 0n) {
      throw new RangeError("division by zero");
    }
    return new Fraction(this.num * other.den, this.den * other.num);
  }

  isZero() {
    return this.num === 0n;
  }

  isInteger() {
    return this.den === 1n;
  }

  equals(o) {
    return o instanceof Fraction && this.num === o.num && this.den === o.den;
  }

  toString() {
    return this.isInteger() ? this.num.toString() : `${this.num}/${this.den}`;
  }
}

Fraction.ZERO = new Fraction(0n, 1n);

/** One parsed side of an equation: variable coefficients plus a constant. */
function makeSide(coefficients, constant) {
  return { coefficients, constant };
}

function isLetter(c) {
  return /^\p{L}$/u.test(c);
}

function isLetterOrDigit(c) {
  return /^[\p{L}\p{Nd}]$/u.test(c);
}

function isIdentifier(term) {
  if (term.length === 0 || !(isLetter(term[0]) || term[0] === "_")) {
    return false;
  }
  for (let i = 1; i < term.length; i++) {
    if (!(isLetterOrDigit(term[i]) || term[i] === "_")) {
      return false;
    }
  }
  return true;
}

function isIntegerTerm(term) {
  const start = term.startsWith("-") || term.startsWith("+") ? 1 : 0;
  if (term.length === start) {
    return false;
  }
  for (let i = start; i < term.length; i++) {
    if (term[i] < "0" || term[i] > "9") {
      return false;
    }
  }
  return true;
}

/** Parses 'a + b + 3' into coefficients and a constant. */
function parseSide(side) {
  const coefficients = new Map();
  let constant = 0n;
  for (const raw of side.split("+")) {
    const term = raw.trim();
    if (term.length === 0) {
      throw new RangeError("empty term");
    }
    if (isIntegerTerm(term)) {
      constant += BigInt(term.startsWith("+") ? term.substring(1) : term);
    } else if (isIdentifier(term)) {
      coefficients.set(term, (coefficients.get(term) || 0) + 1);
    } else {
      throw new RangeError(`invalid term '${term}'`);
    }
  }
  return makeSide(coefficients, constant);
}

function nonBlankLines(text) {
  const lines = [];
  for (const line of text.split(/\r\n|[\n\r\u000B\u000C\u0085\u2028\u2029]/)) {
    if (line.trim().length !== 0) {
      lines.push(line);
    }
  }
  return lines;
}

/**
 * Every line 'left = right' is a linear equation. Moving all variables to the left and constants to the
 * right gives a row of coefficients and a right-hand side; a variable repeated in a line (x + x) gets
 * coefficient 2 and one on both sides cancels. The rows are reduced with exact Gaussian elimination over
 * Fractions (no rounding):
 * - a row 0 = nonzero means the equations contradict each other: null;
 * - after elimination every variable needs its own pivot, otherwise its value is not determined
 *   (x + y = 3 alone): null.
 * Otherwise return {variable: value} sorted by name (a Map built in key order, like Java's TreeMap); a value
 * is a Fraction that prints as an integer when whole (2x = 3 gives 3/2). Blank lines are ignored; a line that
 * is not 'sum = sum' throws RangeError. An input with no equations has no variables and returns an empty map.
 *
 * Time Complexity: O(E * V^2) for E equations and V variables
 * Space Complexity: O(E * V)
 */
function solveEquations(text) {
  const rowCoefficients = [];
  const rowConstants = [];
  const names = new Set();
  for (const line of nonBlankLines(text)) {
    let equalsSigns = 0;
    for (let i = 0; i < line.length; i++) {
      if (line[i] === "=") {
        equalsSigns++;
      }
    }
    if (equalsSigns !== 1) {
      throw new RangeError(`expected exactly one '=' in '${line}'`);
    }
    const at = line.indexOf("=");
    const left = parseSide(line.substring(0, at));
    const right = parseSide(line.substring(at + 1));
    const coefficients = new Map(left.coefficients);
    for (const [key, value] of right.coefficients) {
      coefficients.set(key, (coefficients.get(key) || 0) - value);
    }
    rowCoefficients.push(coefficients);
    rowConstants.push(right.constant - left.constant);
    for (const key of left.coefficients.keys()) names.add(key);
    for (const key of right.coefficients.keys()) names.add(key);
  }

  const order = [...names].sort();
  const width = order.length;
  const rowCount = rowCoefficients.length;
  const matrix = Array.from({ length: rowCount }, () => new Array(width + 1).fill(null));
  for (let r = 0; r < rowCount; r++) {
    for (let c = 0; c < width; c++) {
      matrix[r][c] = Fraction.of(rowCoefficients[r].get(order[c]) || 0);
    }
    matrix[r][width] = Fraction.of(rowConstants[r]);
  }

  let pivotRow = 0;
  const pivotColumns = [];
  for (let column = 0; column < width; column++) {
    let pivot = -1;
    for (let r = pivotRow; r < rowCount; r++) {
      if (!matrix[r][column].isZero()) {
        pivot = r;
        break;
      }
    }
    if (pivot < 0) {
      continue;
    }
    const swap = matrix[pivotRow];
    matrix[pivotRow] = matrix[pivot];
    matrix[pivot] = swap;
    const divisor = matrix[pivotRow][column];
    for (let c = 0; c <= width; c++) {
      matrix[pivotRow][c] = matrix[pivotRow][c].divide(divisor);
    }
    for (let r = 0; r < rowCount; r++) {
      if (r !== pivotRow && !matrix[r][column].isZero()) {
        const factor = matrix[r][column];
        for (let c = 0; c <= width; c++) {
          matrix[r][c] = matrix[r][c].minus(factor.times(matrix[pivotRow][c]));
        }
      }
    }
    pivotColumns.push(column);
    pivotRow++;
  }
  for (let r = pivotRow; r < rowCount; r++) {
    if (!matrix[r][width].isZero()) {
      return null; // 0 = nonzero: contradiction
    }
  }
  if (pivotColumns.length < width) {
    return null; // some variable is not determined
  }
  const result = new Map();
  for (let index = 0; index < pivotColumns.length; index++) {
    result.set(order[pivotColumns[index]], matrix[index][width]);
  }
  return result;
}

/**
 * Independent oracle for small systems: try every assignment of integers in [low, high] and return the
 * mapping if exactly one satisfies every equation, null if none or several do.
 */
function solveByBruteForce(text, low = -8, high = 8) {
  const equations = [];
  const names = new Set();
  for (const line of nonBlankLines(text)) {
    const at = line.indexOf("=");
    const left = parseSide(line.substring(0, at));
    const right = parseSide(line.substring(at + 1));
    equations.push([left, right]);
    for (const key of left.coefficients.keys()) names.add(key);
    for (const key of right.coefficients.keys()) names.add(key);
  }
  const order = [...names].sort();
  const values = new Array(order.length).fill(low);
  let found = null;
  while (true) {
    const assignment = new Map();
    for (let i = 0; i < values.length; i++) {
      assignment.set(order[i], values[i]);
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
      found = new Map();
      for (let i = 0; i < values.length; i++) {
        found.set(order[i], Fraction.of(values[i]));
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
    values[position]++;
  }
}

function evaluate(side, assignment) {
  let total = side.constant;
  for (const [key, value] of side.coefficients) {
    total += BigInt(value) * BigInt(assignment.get(key));
  }
  return total;
}

// --- Test Suite ---

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
class SeededRandom {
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

  /** Fisher-Yates shuffle in place (like Collections.shuffle). */
  shuffle(list) {
    for (let i = list.length; i > 1; i--) {
      const j = this.nextInt(i);
      [list[i - 1], list[j]] = [list[j], list[i - 1]];
    }
  }
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

/** Map equality: same keys, equal Fractions (null only equals null). */
function mapsEqual(a, b) {
  if (a === null || b === null) {
    return a === b;
  }
  if (a.size !== b.size) {
    return false;
  }
  for (const [key, value] of a) {
    if (!b.has(key) || !value.equals(b.get(key))) {
      return false;
    }
  }
  return true;
}

function showMap(map) {
  if (map === null) {
    return "null";
  }
  return `{${[...map].map(([k, v]) => `${k}=${v}`).join(", ")}}`;
}

/** Builds an expected map from alternating name, value pairs (whole numbers or Fractions). */
function expectMap(...pairs) {
  const map = new Map();
  for (let i = 0; i < pairs.length; i += 2) {
    const value = pairs[i + 1];
    map.set(pairs[i], value instanceof Fraction ? value : Fraction.of(value));
  }
  return map;
}

function show(text) {
  return `'${text.replaceAll("\n", "\\n")}'`;
}

function runTests() {
  const prompt = "y = x + 1\n5 = x + 3\n10 = z + y + 2";
  let result = solveEquations(prompt);
  check(1, mapsEqual(expectMap("x", 2, "y", 3, "z", 5), result), `prompt example | Expected: {x=2, y=3, z=5}, Got: ${showMap(result)}`);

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
  const expecteds = [
    expectMap("x", 4),
    expectMap("x", 4),
    expectMap("x", 3),
    expectMap("x", Fraction.of(2, 3)),
    null,
    null,
    null,
    null,
    expectMap("x", 6, "y", 4),
    expectMap("a", 3, "b", 1, "c", 2),
    null,
    expectMap(),
    null,
    expectMap(),
    expectMap("x", 0),
  ];
  let number = 1;
  for (let i = 0; i < texts.length; i++) {
    number++;
    result = solveEquations(texts[i]);
    const expected = expecteds[i];
    const ok = mapsEqual(expected, result);
    check(number, ok, `${show(texts[i])} | Expected: ${showMap(expected)}, Got: ${showMap(result)}`);
  }

  number++;
  const malformed = ["x", "x = ", " = 3", "x == 3", "x = 3 = 4", "x + = 3", "x * 2 = 4", "3x = 6", "x = -", "x y = 3"];
  const accepted = [];
  for (const text of malformed) {
    if (!throwsError(() => solveEquations(text), RangeError)) {
      accepted.push(text);
    }
  }
  check(number, accepted.length === 0, `malformed lines raise RangeError | Accepted: [${accepted.join(", ")}]`);

  number++;
  const rng = new SeededRandom(180);
  const bad = [];
  let solved = 0;
  let unsolved = 0;
  for (let round = 0; round < 300; round++) {
    const pool = ["a", "b", "c", "d"];
    rng.shuffle(pool);
    const names = pool.slice(0, 1 + rng.nextInt(3));
    const hidden = new Map();
    for (const name of names) {
      hidden.set(name, rng.nextInt(7));
    }
    const lines = [];
    const equationCount = 1 + rng.nextInt(4);
    for (let e = 0; e < equationCount; e++) {
      const termCount = 1 + rng.nextInt(3);
      const terms = [];
      let total = 0;
      for (let t = 0; t < termCount; t++) {
        const term = names[rng.nextInt(names.length)];
        terms.push(term);
        total += hidden.get(term);
      }
      const extra = rng.nextInt(4);
      const sum = terms.join(" + ");
      lines.push(
        rng.nextDouble() < 0.5 ? `${total + extra} = ${sum} + ${extra}` : `${sum} + ${extra} = ${total + extra}`
      );
    }
    const text = lines.join("\n");
    const ours = solveEquations(text);
    const theirs = solveByBruteForce(text);
    const mentioned = new Set();
    for (const name of names) {
      if (text.includes(name)) {
        mentioned.add(name);
      }
    }
    if (ours === null) {
      unsolved++;
    } else {
      solved++;
      const truth = new Map();
      for (const name of mentioned) {
        truth.set(name, Fraction.of(hidden.get(name)));
      }
      if (!mapsEqual(ours, truth)) {
        bad.push(text);
      }
    }
    if (ours === null ? theirs !== null : !mapsEqual(ours, theirs)) {
      // unique-in-range search must agree with the exact solver
      bad.push(text);
    }
  }
  check(
    number,
    bad.length === 0 && solved > 30 && unsolved > 30,
    `300 seeded random systems built from a hidden solution (${solved} determined, ${unsolved} not): the exact solver ` +
      "returns the hidden solution (or null) and agrees with the unique-solution search over -8..8 | Bad: " +
      (bad.length === 0 ? "[]" : show(bad[0]))
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
