/*
 * This problem was asked by Microsoft.
 *
 * Suppose an arithmetic expression is given as a binary tree. Each leaf is
 * an integer and each internal node is one of '+', '-', '*', or '/'.
 *
 * Given the root to such a tree, write a function to evaluate it.
 *
 * For example, given the following tree:
 *
 *     *
 *    / \
 *   +    +
 *  / \  / \
 * 3  2  4  5
 *
 * You should return 45, as it is (3 + 2) * (4 + 5).
 */

"use strict";

/** Division by zero (Java's ArithmeticException); a RangeError subtype so it can be told apart from bad input. */
class ArithmeticError extends RangeError {}

/** An unknown operator (Java's NoSuchElementException). */
class NoSuchElementError extends Error {}

/**
 * Tree node. A leaf holds an integer (any Number); an internal node holds one of the operator
 * strings "+", "-", "*" or "/" and has both children.
 */
class Node {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/**
 * Post-order recursion: a leaf (no children) evaluates to its own integer value; an internal node evaluates
 * both subtrees first, then applies its operator to the two results.
 *
 * Arithmetic is done in Number (a double; Python's int arithmetic is unbounded and '/' is true division, so
 * 20 / 4 is 5); integer results are therefore exact up to 2^53. Division by zero throws
 * ArithmeticError (a RangeError), an unknown operator throws NoSuchElementError, and a null root,
 * a node with only one child, or a leaf that is not a number throws RangeError.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h), where h is the tree height
 */
function evaluate(root) {
  if (root === null) {
    throw new RangeError("missing operand");
  }
  if (root.left === null && root.right === null) {
    if (typeof root.val !== "number") {
      throw new RangeError("a leaf must hold a number");
    }
    return root.val;
  }

  const leftVal = evaluate(root.left);
  const rightVal = evaluate(root.right);
  if (typeof root.val !== "string") {
    throw new NoSuchElementError("unknown operator: " + root.val);
  }
  switch (root.val) {
    case "+":
      return leftVal + rightVal;
    case "-":
      return leftVal - rightVal;
    case "*":
      return leftVal * rightVal;
    case "/":
      if (rightVal === 0) {
        throw new ArithmeticError("division by zero");
      }
      return leftVal / rightVal;
    default:
      throw new NoSuchElementError("unknown operator: " + root.val);
  }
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
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

function runTests() {
  //     *
  //    / \
  //   +    +
  //  / \  / \
  // 3  2  4  5
  const tree = new Node("*", new Node("+", new Node(3), new Node(2)), new Node("+", new Node(4), new Node(5)));

  const roots = [
    tree,
    new Node(7), // single leaf
    new Node("-", new Node(10), new Node(3)),
    new Node("/", new Node(20), new Node(4)),
    new Node("+", new Node("*", new Node(2), new Node(3)), new Node(4)), // (2*3)+4
  ];
  const expecteds = [45, 7, 7, 5.0, 10];
  let number = 0;
  for (let i = 0; i < roots.length; i++) {
    number++;
    const result = evaluate(roots[i]);
    check(number, result === expecteds[i], "Expected: " + expecteds[i] + ", Got: " + result);
  }

  number++;
  const zeroRejected = throwsError(() => evaluate(new Node("/", new Node(1), new Node(0))), ArithmeticError);
  check(number, zeroRejected, "division by zero throws ArithmeticError");

  number++;
  const unknownRejected = throwsError(() => evaluate(new Node("%", new Node(1), new Node(2))), NoSuchElementError);
  check(number, unknownRejected, "an unknown operator throws NoSuchElementError");

  number++;
  // RangeError for bad input, but not the ArithmeticError subtype used for division by zero.
  let malformedRejected = false;
  try {
    evaluate(new Node("+", new Node(1), null));
  } catch (e) {
    malformedRejected = e instanceof RangeError && !(e instanceof ArithmeticError);
  }
  check(number, malformedRejected, "an operator with a missing operand throws RangeError");

  number++;
  // 1 / 2 = 0.5 stays fractional, as in Python's true division: (1 / 2) * 4 = 2.0
  const fractional = evaluate(new Node("*", new Node("/", new Node(1), new Node(2)), new Node(4)));
  check(number, fractional === 2.0, "division is true division: (1 / 2) * 4 | Expected: 2, Got: " + fractional);

  if (failures > 0) process.exitCode = 1;
}

runTests();
