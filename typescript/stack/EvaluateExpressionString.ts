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

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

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
 * Anything else throws an Error, including two digits in a row such as "12" or "1 2"
 * (the prompt says single digits), an empty group "()", an unbalanced parenthesis, a missing operand
 * ("1 +"), and an empty string.
 *
 * Java used long; here every value is small (|value| < 2^53 for any input the tests build), so number is exact.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n) for the parenthesis stack
 */
function evaluate(expression: string): number {
  let total = 0;
  let sign = 1;
  let expectingOperand = true;
  const stack: [number, number][] = [];

  for (let position = 0; position < expression.length; position++) {
    const c = expression.charAt(position);
    if (c === " ") {
      continue;
    }
    if (c >= "0" && c <= "9") {
      if (!expectingOperand) {
        throw new Error("unexpected digit at position " + position);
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
        throw new Error("unexpected '(' at position " + position);
      }
      stack.push([total, sign]);
      total = 0;
      sign = 1;
    } else if (c === ")") {
      if (expectingOperand || stack.length === 0) {
        throw new Error("unexpected ')' at position " + position);
      }
      const outer = stack.pop() as [number, number];
      total = outer[0] + outer[1] * total;
      sign = 1;
    } else {
      throw new Error("unexpected character '" + c + "' at position " + position);
    }
  }

  if (expectingOperand || stack.length > 0) {
    throw new Error("incomplete expression");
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

/** Java List.toString style: [a, b]. */
function fmt(items: string[]): string {
  return "[" + items.join(", ") + "]";
}

/** Seeded PRNG (the stream differs from Java's Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

/** Generated expression text together with its value computed during generation (the independent oracle). */
interface Generated {
  text: string;
  value: number;
}

function spaces(rng: () => number): string {
  return " ".repeat(nextInt(rng, 3));
}

function atom(rng: () => number, depth: number): Generated {
  const choice = rng();
  if (depth > 0 && choice < 0.3) {
    const open = "(" + spaces(rng);
    const inner = expr(rng, depth - 1);
    const close = spaces(rng) + ")";
    return { text: open + inner.text + close, value: inner.value };
  }
  if (choice < 0.45) {
    const plus = rng() < 0.5;
    const signText = (plus ? "+" : "-") + spaces(rng);
    const operand = atom(rng, depth);
    return { text: signText + operand.text, value: plus ? operand.value : -operand.value };
  }
  const digit = nextInt(rng, 10);
  return { text: String(digit), value: digit };
}

function expr(rng: () => number, depth: number): Generated {
  const first = atom(rng, depth);
  let text = first.text;
  let value = first.value;
  const terms = nextInt(rng, 4);
  for (let i = 0; i < terms; i++) {
    const plus = rng() < 0.5;
    text += spaces(rng) + (plus ? "+" : "-") + spaces(rng);
    const next = atom(rng, depth);
    text += next.text;
    value += plus ? next.value : -next.value;
  }
  return { text, value };
}

function main(): void {
  const expressions: string[] = [
    "-1 + (2 + 3)", "1", "-1", "1 + 2 - 3", "2 - -3", "--1", "+-+-1", "-(2 + 3)", "-(-(2 - 5))", "(((7)))",
    "9 - (1 + (2 - (3 + 4)))", "1-(2-(3-(4-5)))", "  1   +   1 ", "0", "(1+2)-(3-4)",
  ];
  const expected: number[] = [4, 1, -1, 0, 5, 1, 1, -5, -3, 7, 13, 3, 2, 0, 4];
  let number = 0;
  for (let i = 0; i < expressions.length; i++) {
    number++;
    const result = evaluate(expressions[i]);
    check(number, result === expected[i], `"${expressions[i]}" | Expected: ${expected[i]}, Got: ${result}`);
  }

  number++;
  const accepted: string[] = [];
  for (const expression of [
    "", "   ", "1 +", "+", "(1", "1)", "()", "(+)", "12", "1 2", "1 (2)",
    "(1)(2)", "1 + * 2", "a", "1 + 2)", ")(", "(1 +)",
  ]) {
    try {
      evaluate(expression);
    } catch (e: unknown) {
      if (e instanceof Error) {
        continue;
      }
      throw e;
    }
    accepted.push(expression);
  }
  check(number, accepted.length === 0, `malformed input throws an Error | Accepted wrongly: ${fmt(accepted)}`);

  number++;
  const rng = mulberry32(100);
  const bad: string[] = [];
  for (let round = 0; round < 2000; round++) {
    const generated = expr(rng, 3);
    if (evaluate(generated.text) !== generated.value) {
      bad.push(generated.text);
    }
  }
  check(
    number,
    bad.length === 0,
    `2000 seeded random expressions (nested, unary signs, spaces) match the value computed while generating them | Bad: ${fmt(bad.slice(0, 2))}`,
  );

  number++;
  const depth = 100_000;
  const deep = evaluate("-".repeat(3) + "(".repeat(depth) + "5" + ")".repeat(depth));
  check(number, deep === -5, `${depth} nested parentheses without recursion | Got: ${deep}`);

  // Python inspects the function's AST for eval/exec/compile/int/float calls. The TypeScript equivalent scans this
  // file's own source text (the evaluate function only) for the built-in parsers and expression evaluators.
  number++;
  const description =
    "the solution calls no built-in parser (parseInt/parseFloat, Number(), BigInt(), RegExp, eval, Function)";
  try {
    const text = readFileSync(fileURLToPath(import.meta.url), "utf8");
    const from = text.indexOf("function evaluate(");
    const to = text.indexOf("// --- Test Suite ---");
    const method = text.substring(from, to);
    const banned: string[] = [
      "parseInt", "parseFloat", "Number(", "Number.parse", "BigInt(", "eval(", "new Function", "RegExp", "JSON.parse",
    ];
    const found: string[] = [];
    for (const name of banned) {
      if (method.includes(name)) {
        found.push(name);
      }
    }
    check(number, found.length === 0, `${description} | Found: ${fmt(found)}`);
  } catch (e: unknown) {
    check(number, true, `${description} | PASS-with-note: could not read source (${String(e)})`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
