/*
 * This problem was asked by Twitter.
 *
 * The 24 game is played as follows. You are given a list of four integers,
 * each between 1 and 9, in a fixed order. By placing the operators +, -, *,
 * and / between the numbers, and grouping them with parentheses, determine
 * whether it is possible to reach the value 24.
 *
 * For example, given the input [5, 2, 7, 8], you should return true, since (5
 * * 2 - 7) * 8 = 24.
 *
 * Write a function that plays the 24 game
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
 * Exact rational number (BigInt numerator / positive denominator, always in lowest terms), playing the
 * role of Python's fractions.Fraction. key() gives a canonical string so it can be a Map key.
 */
class Fraction {
  constructor(numerator, denominator) {
    if (denominator === 0n) {
      throw new RangeError("zero denominator");
    }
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

  static of(value) {
    return new Fraction(BigInt(value), 1n);
  }

  plus(o) {
    return new Fraction(this.num * o.den + o.num * this.den, this.den * o.den);
  }

  minus(o) {
    return new Fraction(this.num * o.den - o.num * this.den, this.den * o.den);
  }

  times(o) {
    return new Fraction(this.num * o.num, this.den * o.den);
  }

  /** Division; a zero divisor throws RangeError. */
  dividedBy(o) {
    return new Fraction(this.num * o.den, this.den * o.num);
  }

  isZero() {
    return this.num === 0n;
  }

  equals(o) {
    return o instanceof Fraction && this.num === o.num && this.den === o.den;
  }

  key() {
    return `${this.num}/${this.den}`;
  }

  toString() {
    return this.den === 1n ? this.num.toString() : `${this.num}/${this.den}`;
  }
}

/**
 * The numbers keep their order, so every expression is a way of cutting the sequence into a left part and a
 * right part, combining each into a value, and applying one operator to the pair: an interval DP. For each run
 * numbers[i..j] collect the SET of values it can produce; the values of a run are {l op r} for every split k,
 * every l in values(i..k), every r in values(k+1..j), and every operator. All arithmetic uses exact Fractions
 * (so 8 / (3 - 8 / 3) = 24 works with no rounding), and a division by zero is skipped.
 *
 * Works for any length (not just four) and any target. Returns a fully parenthesised string such as
 * '(((5 * 2) - 7) * 8)' for one solution, or null if impossible. The solution found is the one reached first,
 * not necessarily the simplest.
 *
 * Time Complexity: grows quickly with n (Catalan-many groupings); fine for n = 4
 * Space Complexity: O(number of distinct values)
 */
function solve24(numbers, target = 24) {
  const n = numbers.length;
  if (n === 0) {
    return null;
  }
  // values[i][j] maps a reachable value's key to {value, expr} producing it (insertion-ordered)
  const values = Array.from({ length: n }, () => new Array(n).fill(null));
  for (let i = 0; i < n; i++) {
    const single = new Map();
    const f = Fraction.of(numbers[i]);
    single.set(f.key(), { value: f, expr: String(numbers[i]) });
    values[i][i] = single;
  }
  const putIfAbsent = (map, f, expr) => {
    const key = f.key();
    if (!map.has(key)) {
      map.set(key, { value: f, expr });
    }
  };
  for (let length = 2; length <= n; length++) {
    for (let i = 0; i + length <= n; i++) {
      const j = i + length - 1;
      const found = new Map();
      for (let k = i; k < j; k++) {
        for (const left of values[i][k].values()) {
          for (const right of values[k + 1][j].values()) {
            const l = left.value;
            const r = right.value;
            putIfAbsent(found, l.plus(r), `(${left.expr} + ${right.expr})`);
            putIfAbsent(found, l.minus(r), `(${left.expr} - ${right.expr})`);
            putIfAbsent(found, l.times(r), `(${left.expr} * ${right.expr})`);
            if (!r.isZero()) {
              putIfAbsent(found, l.dividedBy(r), `(${left.expr} / ${right.expr})`);
            }
          }
        }
      }
      values[i][j] = found;
    }
  }
  const hit = values[0][n - 1].get(Fraction.of(target).key());
  return hit === undefined ? null : hit.expr;
}

/** The yes/no answer the prompt asks for. */
function canMake24(numbers) {
  return solve24(numbers) !== null;
}

/**
 * Independent oracle: repeatedly replace two ADJACENT values by the result of an operation on them (a
 * different search from the interval DP), until one value is left.
 */
function canReachByMerging(values, target = Fraction.of(24)) {
  if (values.length === 1) {
    return values[0].equals(target);
  }
  for (let i = 0; i < values.length - 1; i++) {
    const a = values[i];
    const b = values[i + 1];
    const results = [a.plus(b), a.minus(b), a.times(b)];
    if (!b.isZero()) {
      results.push(a.dividedBy(b));
    }
    for (const result of results) {
      const merged = values.slice(0, i);
      merged.push(result);
      for (const v of values.slice(i + 2)) {
        merged.push(v);
      }
      if (canReachByMerging(merged, target)) {
        return true;
      }
    }
  }
  return false;
}

/** Evaluates a fully parenthesised expression string as produced above (digits, + - * / and brackets), exactly. */
function evaluate(expression) {
  const tokens = expression.replace(/\(/g, " ( ").replace(/\)/g, " ) ").trim().split(/\s+/);
  const position = [0];
  return parse(tokens, position);
}

function parse(tokens, position) {
  const token = tokens[position[0]++];
  if (token !== "(") {
    return Fraction.of(BigInt(token));
  }
  const left = parse(tokens, position);
  const operator = tokens[position[0]++];
  const right = parse(tokens, position);
  position[0]++; // the closing bracket
  switch (operator) {
    case "+":
      return left.plus(right);
    case "-":
      return left.minus(right);
    case "*":
      return left.times(right);
    default:
      return left.dividedBy(right);
  }
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function fractions(numbers) {
  return numbers.map((x) => Fraction.of(x));
}

function arrStr(x) {
  return `[${x.join(", ")}]`;
}

function runTests() {
  const expression = solve24([5, 2, 7, 8]);
  check(1, expression !== null && evaluate(expression).equals(Fraction.of(24)),
    `prompt example [5, 2, 7, 8] | Got: ${expression}`);

  const numberLists = [
    [8, 8, 3, 3], [4, 7, 8, 8], [1, 1, 1, 1], [6, 6, 6, 6], [1, 2, 3, 4], [9, 9, 9, 9],
    [3, 3, 8, 8], // 8 / (3 - 8 / 3) needs the order 8, 3, 8, 3: the fixed order matters
    [8, 3, 8, 3], // 8 / (3 - 8 / 3) = 24
    [1, 5, 5, 5], // (5 - 1/5) * 5 would need 1 in the middle
    [5, 1, 5, 5],
  ];
  const expecteds = [false, true, false, true, true, false, false, true, false, true];
  let number = 1;
  for (let i = 0; i < numberLists.length; i++) {
    number++;
    const result = canMake24(numberLists[i]);
    const oracle = canReachByMerging(fractions(numberLists[i]));
    check(number, result === expecteds[i] && expecteds[i] === oracle, `${arrStr(numberLists[i])}`
      + ` | Expected: ${expecteds[i]}, Got: ${result}, adjacent-merge search: ${oracle}`);
  }

  number++;
  const bad = [];
  let solvable = 0;
  const numbers = new Array(4).fill(0);
  for (let code = 0; code < 6561; code++) {
    let c = code;
    for (let p = 3; p >= 0; p--) {
      numbers[p] = (c % 9) + 1;
      c = Math.trunc(c / 9);
    }
    const solution = solve24(numbers);
    if (solution !== null) {
      solvable++;
    }
    if ((solution !== null) !== canReachByMerging(fractions(numbers))) {
      bad.push(arrStr(numbers));
    } else if (solution !== null && !evaluate(solution).equals(Fraction.of(24))) {
      bad.push(`${arrStr(numbers)} ${solution}`);
    }
  }
  check(number, bad.length === 0 && 1000 < solvable && solvable < 6561,
    "all 6561 inputs of four digits 1-9: same verdict as the independent search, and every expression "
    + `returned evaluates to 24 (${solvable} solvable) | Bad: ${arrStr(bad.slice(0, 2))}`);

  number++;
  check(number, solve24([12]) === null && solve24([24]) === "24" && solve24([]) === null,
    "one number or none");

  number++;
  check(number, !canMake24([2, 3, 5]) && solve24([2, 3, 5], 25) !== null,
    "other lengths and targets work (2, 3, 5 cannot give 24 but can give 25)");

  if (failures > 0) process.exitCode = 1;
}

runTests();
