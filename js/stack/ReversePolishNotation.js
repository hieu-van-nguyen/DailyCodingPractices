/*
 * This problem was asked by Jane Street.
 *
 * Given an arithmetic expression in Reverse Polish Notation, write a
 * program to evaluate it.
 *
 * The expression is given as a list of numbers and operands. For example:
 * [5, 3, '+'] should return 5 + 3 = 8.
 *
 * For example, [15, 7, 1, 1, '+', '-', '/', 3, '*', 2, 1, 1, '+', '+', '-']
 * should return 5, since it is equivalent to
 * ((15 / (7 - (1 + 1))) * 3) - (2 + (1 + 1)) = 5.
 *
 * You can assume the given expression is always valid.
 */

"use strict";

class NoSuchElementError extends Error {}

/**
 * Scan left to right with a stack: a number (typeof "number") is pushed; an operator (one of the strings
 * "+", "-", "*", "/") pops the top two values (the right operand first, then the left), applies itself, and
 * pushes the result. The single value left at the end is the answer. Division is true division, so 7 2 / gives
 * 3.5 (Python's ints and floats collapse to one numeric type; 5.0 equals 5).
 *
 * The expression is assumed valid, as in the prompt; malformed input fails with
 * NoSuchElementError (operator without two operands, empty expression) or
 * RangeError (a token that is neither a number nor an operator). Dividing by zero
 * throws RangeError, like Python's ZeroDivisionError. The token array is not modified.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function evaluateRpn(tokens) {
  const stack = [];
  for (const token of tokens) {
    if (typeof token === "number") {
      stack.push(token);
    } else if (token === "+" || token === "-" || token === "*" || token === "/") {
      if (stack.length < 2) {
        throw new NoSuchElementError("operator without two operands");
      }
      const right = stack.pop();
      const left = stack.pop();
      stack.push(apply(token, left, right));
    } else {
      throw new RangeError(`unexpected token ${token}`);
    }
  }
  if (stack.length === 0) {
    throw new NoSuchElementError("empty expression");
  }
  return stack[0];
}

function apply(operator, left, right) {
  switch (operator) {
    case "+":
      return left + right;
    case "-":
      return left - right;
    case "*":
      return left * right;
    default:
      if (right === 0) {
        throw new RangeError("division by zero");
      }
      return left / right;
  }
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  const tokenLists = [
    [5, 3, "+"],
    [15, 7, 1, 1, "+", "-", "/", 3, "*", 2, 1, 1, "+", "+", "-"],
    [42],
    [2, 3, "-"], // operand order matters for '-'
    [8, 2, "/"], // ... and for '/'
    [7, 2, "/"],
    [3, 4, "*", 5, "+"],
    [5, 1, 2, "+", 4, "*", "+", 3, "-"],
    [-3, 2, "*"], // negative numbers
    [1.5, 2, "*"], // float operands
  ];
  const expecteds = [8, 5, 42, -1, 4, 3.5, 17, 14, -6, 3.0];

  for (let i = 0; i < tokenLists.length; i++) {
    const tokens = tokenLists[i];
    const snapshot = tokens.slice();
    let result = NaN;
    let ok = false;
    try {
      result = evaluateRpn(tokens);
      ok = result === expecteds[i] && tokens.length === snapshot.length && tokens.every((t, k) => t === snapshot[k]);
    } catch (e) {
      console.error(e);
    }
    check(i + 1, ok, `[${tokens.join(", ")}] | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
