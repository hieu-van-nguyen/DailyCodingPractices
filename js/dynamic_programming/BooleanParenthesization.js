/*
 * This problem was asked by Quantcast.
 *
 * You are presented with an array representing a Boolean expression. The
 * elements are of two kinds:
 *
 * T and F, representing the values True and False.
 * &, |, and ^, representing the bitwise operators for AND, OR, and XOR.
 * Determine the number of ways to group the array elements using parentheses
 * so that the entire expression evaluates to True.
 *
 * For example, suppose the input is ["F", "|", "T", "&", "T"]. In this case,
 * there are two acceptable groupings: (F | T) & T and F | (T & T)
 */

"use strict";

const BAD_TOKENS_MESSAGE = "expected operands T/F alternating with operators &, |, ^";

/** Validates the token array and returns [operands, operators]. */
function split(tokens) {
  if (tokens.length % 2 === 0) {
    throw new RangeError(BAD_TOKENS_MESSAGE);
  }
  const operandCount = Math.trunc(tokens.length / 2) + 1;
  const operands = new Array(operandCount).fill(null);
  const operators = new Array(operandCount - 1).fill(null);
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (i % 2 === 0) {
      if (t !== "T" && t !== "F") {
        throw new RangeError(BAD_TOKENS_MESSAGE);
      }
      operands[i / 2] = t;
    } else {
      if (t !== "&" && t !== "|" && t !== "^") {
        throw new RangeError(BAD_TOKENS_MESSAGE);
      }
      operators[(i - 1) / 2] = t;
    }
  }
  return [operands, operators];
}

/**
 * Interval DP. For the operands i..j (a contiguous part of the expression) let true[i][j] and false[i][j] be
 * the number of ways to parenthesise just that part so it evaluates to True / to False. The LAST operator
 * applied in any grouping of i..j is some operator k splitting it into i..k and k+1..j, each grouped
 * independently. With (lt, lf) and (rt, rf) the counts of the two halves and
 * total = (lt + lf) * (rt + rf) the number of combined groupings:
 * - "&" is True when both sides are True: lt * rt
 * - "|" is True unless both are False: total - lf * rf
 * - "^" is True when exactly one side is True: lt * rf + lf * rt
 * and the rest of total evaluate to False. A single operand has exactly one way: T counts as (1 true,
 * 0 false) and F as (0, 1).
 *
 * `tokens` is an array like ["F", "|", "T", "&", "T"] of operands and operators alternating,
 * starting and ending with an operand (otherwise RangeError; so an empty array is also
 * an error). Counts can be huge (the number of groupings is a Catalan number), so they are BigInt.
 *
 * Time Complexity: O(n^3), n = number of operands
 * Space Complexity: O(n^2)
 */
function countTrueGroupings(tokens) {
  const [operands, operators] = split(tokens);
  const n = operands.length;
  const trueWays = Array.from({ length: n }, () => new Array(n).fill(0n));
  const falseWays = Array.from({ length: n }, () => new Array(n).fill(0n));
  for (let i = 0; i < n; i++) {
    const isTrue = operands[i] === "T";
    trueWays[i][i] = isTrue ? 1n : 0n;
    falseWays[i][i] = isTrue ? 0n : 1n;
  }

  for (let length = 2; length <= n; length++) {
    for (let i = 0; i + length - 1 < n; i++) {
      const j = i + length - 1;
      for (let k = i; k < j; k++) {
        const lt = trueWays[i][k];
        const lf = falseWays[i][k];
        const rt = trueWays[k + 1][j];
        const rf = falseWays[k + 1][j];
        const total = (lt + lf) * (rt + rf);
        const operator = operators[k];
        let waysTrue;
        if (operator === "&") {
          waysTrue = lt * rt;
        } else if (operator === "|") {
          waysTrue = total - lf * rf;
        } else {
          waysTrue = lt * rf + lf * rt;
        }
        trueWays[i][j] += waysTrue;
        falseWays[i][j] += total - waysTrue;
      }
    }
  }
  return trueWays[0][n - 1];
}

/**
 * Independent oracle: literally build every grouping, evaluate it with JavaScript's own boolean operators,
 * and return the list of results (one entry per grouping, so its length is a Catalan number).
 */
function valuesOfAllGroupings(tokens) {
  const [operands, operators] = split(tokens);
  const values = operands.map((o) => o === "T");
  return evaluate(values, operators, 0, values.length - 1);
}

function evaluate(values, operators, i, j) {
  const results = [];
  if (i === j) {
    results.push(values[i]);
    return results;
  }
  for (let k = i; k < j; k++) {
    const lefts = evaluate(values, operators, i, k);
    const rights = evaluate(values, operators, k + 1, j);
    for (const left of lefts) {
      for (const right of rights) {
        const operator = operators[k];
        results.push(operator === "&" ? (left && right) : operator === "|" ? (left || right) : (left !== right));
      }
    }
  }
  return results;
}

function countTrue(values) {
  let count = 0;
  for (const v of values) {
    if (v) {
      count++;
    }
  }
  return count;
}

// --- Test Suite ---

/** Small seeded PRNG (mulberry32) standing in for java.util.Random(seed). */
class Random {
  constructor(seed) {
    let a = seed >>> 0;
    this._next = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  nextDouble() {
    return this._next();
  }

  nextInt(bound) {
    return Math.floor(this._next() * bound);
  }

  nextBoolean() {
    return this._next() < 0.5;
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

const big = (v) => BigInt(v);

/** BigInt -> Number, throwing RangeError when it is not exactly representable (Java: longValueExact). */
function toNumberExact(v) {
  if (v > BigInt(Number.MAX_SAFE_INTEGER) || v < BigInt(Number.MIN_SAFE_INTEGER)) {
    throw new RangeError("BigInteger out of range");
  }
  return Number(v);
}

function runTests() {
  const result = countTrueGroupings(["F", "|", "T", "&", "T"]);
  check(1, result === big(2),
    `prompt example: (F | T) & T and F | (T & T) | Expected: 2, Got: ${result}`);

  check(2, countTrueGroupings(["T"]) === big(1) && countTrueGroupings(["F"]) === big(0),
    "a single operand");

  const testTokens = [
    ["T", "&", "F"],
    ["T", "|", "F"],
    ["T", "^", "T"],
    ["T", "^", "F"],
    ["T", "^", "T", "^", "T"],
    ["F", "^", "F", "^", "F"],
    ["T", "|", "T", "|", "T"],
    ["F", "&", "T", "^", "T"],
  ];
  const testExpected = [0, 1, 0, 1, 2, 0, 2, 1];
  let testNumber = 2;
  for (let c = 0; c < testTokens.length; c++) {
    testNumber++;
    const got = countTrueGroupings(testTokens[c]);
    const oracle = countTrue(valuesOfAllGroupings(testTokens[c]));
    check(testNumber, got === big(testExpected[c]) && oracle === testExpected[c],
      `${testTokens[c].join(" ")} | Expected: ${testExpected[c]}, Got: ${got}, enumeration: ${oracle}`);
  }

  testNumber++;
  const malformed = [
    [], ["T", "&"], ["&", "T"], ["T", "T"], ["T", "+", "F"], ["T", "&", "X"], ["T", "&", "F", "|"],
    [null], ["T", null, "F"],
  ];
  const accepted = [];
  for (const bad of malformed) {
    if (!throwsError(() => countTrueGroupings(bad), RangeError)) {
      accepted.push(`[${bad.map(String).join(", ")}]`);
    }
  }
  check(testNumber, accepted.length === 0,
    `malformed expressions raise RangeError (Java: IllegalArgumentException) | Accepted: [${accepted.join(", ")}]`);

  testNumber++;
  const rng = new Random(123);
  let badCount = 0;
  for (let round = 0; round < 600; round++) {
    const operandCount = 1 + rng.nextInt(8);
    const tokens = new Array(2 * operandCount - 1).fill(null);
    tokens[0] = rng.nextBoolean() ? "T" : "F";
    for (let i = 1; i < operandCount; i++) {
      tokens[2 * i - 1] = "&|^".charAt(rng.nextInt(3));
      tokens[2 * i] = rng.nextBoolean() ? "T" : "F";
    }
    if (countTrueGroupings(tokens) !== big(countTrue(valuesOfAllGroupings(tokens)))) {
      badCount++;
    }
  }
  check(testNumber, badCount === 0,
    `600 seeded random expressions of up to 8 operands match the enumeration of every grouping | Bad: ${badCount}`);

  testNumber++;
  const catalan5 = 42; // C(10, 5) / 6
  const sixOperands = ["T", "|", "T", "&", "F", "^", "T", "|", "F", "&", "T"];
  const trueWays = toNumberExact(countTrueGroupings(sixOperands));
  const allGroupings = valuesOfAllGroupings(sixOperands).length;
  const falseWays = allGroupings - trueWays;
  check(testNumber, trueWays + falseWays === catalan5 && allGroupings === catalan5,
    `a 6-operand expression has Catalan(5) = ${catalan5} groupings in total, split into ${trueWays}`
    + ` true and ${falseWays} false`);

  testNumber++;
  const longExpression = new Array(81).fill(null);
  longExpression[0] = "T";
  for (let i = 0; i < 40; i++) {
    longExpression[1 + 2 * i] = "^";
    longExpression[2 + 2 * i] = "T";
  }
  const longCount = countTrueGroupings(longExpression);
  check(testNumber, longCount > 10n ** 20n,
    `41 operands: the count is an exact big integer (${longCount})`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
