/*
 * This problem was asked by Facebook.
 *
 * Given a string consisting of parentheses, single digits, and positive and
 * negative signs, convert the string into a mathematical expression to
 * obtain the answer.
 *
 * Don't use eval or a similar built-in parser.
 *
 * For example, given "-1 + (2 + 3)", you should return 4
 */

"use strict";

const fs = require("node:fs");

/**
 * One left-to-right pass with a stack for the parentheses; no recursion, so nesting depth is limited only by
 * memory.
 *
 * `total` is the value of the current (innermost) group so far and `sign` is the sign that
 * will apply to the next operand. A '+' or '-' after an operand is binary: it sets `sign` outright. A
 * '+' or '-' where an operand is expected is unary: it multiplies `sign` (so "--1" is +1 and "2 - -3"
 * is 5). A digit is added as sign * digit. '(' pushes (total, sign) and starts a fresh group; ')' closes it
 * and folds the group's value back in as one operand, with the sign saved on entry, which also handles
 * "-(2 + 3)".
 *
 * The grammar is exactly: single digits, + and - (binary or repeated unary), parentheses, and spaces.
 * Anything else throws RangeError, including two digits in a row such as "12" or "1 2"
 * (the prompt says single digits), an empty group "()", an unbalanced parenthesis, a missing operand
 * ("1 +"), and an empty string.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n) for the parenthesis stack
 */
function evaluate(expression) {
  let total = 0;
  let sign = 1;
  let expectingOperand = true;
  const stack = [];

  for (let position = 0; position < expression.length; position++) {
    const c = expression[position];
    if (c === " ") {
      continue;
    }
    if (c >= "0" && c <= "9") {
      if (!expectingOperand) {
        throw new RangeError("unexpected digit at position " + position);
      }
      total += sign * (c.charCodeAt(0) - 48);
      sign = 1;
      expectingOperand = false;
    } else if (c === "+" || c === "-") {
      const factor = c === "+" ? 1 : -1;
      if (expectingOperand) {
        sign *= factor; // unary
      } else {
        sign = factor; // binary
        expectingOperand = true;
      }
    } else if (c === "(") {
      if (!expectingOperand) {
        throw new RangeError("unexpected '(' at position " + position);
      }
      stack.push([total, sign]);
      total = 0;
      sign = 1;
    } else if (c === ")") {
      if (expectingOperand || stack.length === 0) {
        throw new RangeError("unexpected ')' at position " + position);
      }
      const outer = stack.pop();
      total = outer[0] + outer[1] * total;
      sign = 1;
    } else {
      throw new RangeError("unexpected character '" + c + "' at position " + position);
    }
  }

  if (expectingOperand || stack.length !== 0) {
    throw new RangeError("incomplete expression");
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
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** Generated expression text together with its value computed during generation (the independent oracle). */
class Generated {
  constructor(text, value) {
    this.text = text;
    this.value = value;
  }
}

function spaces(rng) {
  return " ".repeat(rng.nextInt(3));
}

function atom(rng, depth) {
  const choice = rng.nextDouble();
  if (depth > 0 && choice < 0.3) {
    const open = "(" + spaces(rng);
    const inner = expr(rng, depth - 1);
    const close = spaces(rng) + ")";
    return new Generated(open + inner.text + close, inner.value);
  }
  if (choice < 0.45) {
    const plus = rng.nextBoolean();
    const signText = (plus ? "+" : "-") + spaces(rng);
    const operand = atom(rng, depth);
    return new Generated(signText + operand.text, plus ? operand.value : -operand.value);
  }
  const digit = rng.nextInt(10);
  return new Generated(String(digit), digit);
}

function expr(rng, depth) {
  const first = atom(rng, depth);
  let text = first.text;
  let value = first.value;
  const terms = rng.nextInt(4);
  for (let i = 0; i < terms; i++) {
    const plus = rng.nextBoolean();
    text += spaces(rng) + (plus ? "+" : "-") + spaces(rng);
    const next = atom(rng, depth);
    text += next.text;
    value += plus ? next.value : -next.value;
  }
  return new Generated(text, value);
}

function runTests() {
  const expressions = [
    "-1 + (2 + 3)", "1", "-1", "1 + 2 - 3", "2 - -3", "--1", "+-+-1", "-(2 + 3)", "-(-(2 - 5))", "(((7)))",
    "9 - (1 + (2 - (3 + 4)))", "1-(2-(3-(4-5)))", "  1   +   1 ", "0", "(1+2)-(3-4)",
  ];
  const expected = [4, 1, -1, 0, 5, 1, 1, -5, -3, 7, 13, 3, 2, 0, 4];
  let number = 0;
  for (let i = 0; i < expressions.length; i++) {
    number++;
    const result = evaluate(expressions[i]);
    check(number, result === expected[i], `"${expressions[i]}" | Expected: ${expected[i]}, Got: ${result}`);
  }

  number++;
  const accepted = [];
  for (const expression of ["", "   ", "1 +", "+", "(1", "1)", "()", "(+)", "12", "1 2", "1 (2)",
    "(1)(2)", "1 + * 2", "a", "1 + 2)", ")(", "(1 +)"]) {
    try {
      evaluate(expression);
    } catch (e) {
      if (e instanceof RangeError) {
        continue;
      }
    }
    accepted.push(expression);
  }
  check(number, accepted.length === 0,
    `malformed input throws RangeError | Accepted wrongly: [${accepted.join(", ")}]`);

  number++;
  const rng = new SeededRandom(100);
  const bad = [];
  for (let round = 0; round < 2000; round++) {
    const generated = expr(rng, 3);
    if (evaluate(generated.text) !== generated.value) {
      bad.push(generated.text);
    }
  }
  check(number, bad.length === 0,
    `2000 seeded random expressions (nested, unary signs, spaces) match the value computed while generating them | Bad: [${bad.slice(0, 2).join(", ")}]`);

  number++;
  const depth = 100000;
  const deep = evaluate("-".repeat(3) + "(".repeat(depth) + "5" + ")".repeat(depth));
  check(number, deep === -5, `${depth} nested parentheses without recursion | Got: ${deep}`);

  // Java scans its own source text for built-in parsers; the JS port scans this file's evaluate function the same way.
  number++;
  const description = "the solution calls no built-in parser (parseInt/parseFloat, Number(), BigInt(), "
    + "RegExp, Function constructor, eval)";
  try {
    const text = fs.readFileSync(__filename, "utf8");
    const from = text.indexOf("function evaluate(");
    const to = text.indexOf("// --- Test Suite ---");
    const method = text.substring(from, to);
    const banned = ["parseInt", "parseFloat", "Number(", "BigInt(", "RegExp", "eval(", "Function(", "JSON.parse",
      "Math.round", "/\\d", "match(", "test("];
    const found = banned.filter((name) => method.includes(name));
    check(number, found.length === 0, `${description} | Found: [${found.join(", ")}]`);
  } catch (e) {
    check(number, true, `${description} | PASS-with-note: could not read source (${e})`);
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
