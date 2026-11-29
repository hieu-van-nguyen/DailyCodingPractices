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

export {};

class IllegalArgumentError extends Error {}
class ArithmeticError extends Error {}
class NoSuchElementError extends Error {}

/**
 * Tree node. A leaf holds an integer (any number); an internal node holds one of the operator
 * strings "+", "-", "*" or "/" and has both children.
 */
class Node {
  readonly val: unknown;
  readonly left: Node | null;
  readonly right: Node | null;

  constructor(val: unknown, left: Node | null = null, right: Node | null = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/**
 * Post-order recursion: a leaf (no children) evaluates to its own integer value; an internal node evaluates
 * both subtrees first, then applies its operator to the two results.
 *
 * Arithmetic is done in double precision (Python's int arithmetic is unbounded and '/' is true division, so
 * 20 / 4 is 5.0); integer results are therefore exact up to 2^53. Division by zero throws
 * ArithmeticError, an unknown operator throws NoSuchElementError, and a null root,
 * a node with only one child, or a leaf that is not a number throws IllegalArgumentError.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h), where h is the tree height
 */
function evaluate(root: Node | null): number {
  if (root === null) {
    throw new IllegalArgumentError("missing operand");
  }
  if (root.left === null && root.right === null) {
    if (typeof root.val !== "number") {
      throw new IllegalArgumentError("a leaf must hold a number");
    }
    return root.val;
  }

  const leftVal = evaluate(root.left);
  const rightVal = evaluate(root.right);
  if (typeof root.val !== "string") {
    throw new NoSuchElementError(`unknown operator: ${String(root.val)}`);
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
      throw new NoSuchElementError(`unknown operator: ${root.val}`);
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

/** Java-style double formatting: integral values print with one decimal. */
function fmtDouble(x: number): string {
  return Number.isInteger(x) ? x.toFixed(1) : String(x);
}

function main(): void {
  //     *
  //    / \
  //   +    +
  //  / \  / \
  // 3  2  4  5
  const tree = new Node("*", new Node("+", new Node(3), new Node(2)), new Node("+", new Node(4), new Node(5)));

  const roots: Node[] = [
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
    check(number, result === expecteds[i], `Expected: ${fmtDouble(expecteds[i])}, Got: ${fmtDouble(result)}`);
  }

  number++;
  let zeroRejected = false;
  try {
    evaluate(new Node("/", new Node(1), new Node(0)));
  } catch (e: unknown) {
    zeroRejected = e instanceof ArithmeticError;
  }
  check(number, zeroRejected, "division by zero throws ArithmeticError");

  number++;
  let unknownRejected = false;
  try {
    evaluate(new Node("%", new Node(1), new Node(2)));
  } catch (e: unknown) {
    unknownRejected = e instanceof NoSuchElementError;
  }
  check(number, unknownRejected, "an unknown operator throws NoSuchElementError");

  number++;
  let malformedRejected = false;
  try {
    evaluate(new Node("+", new Node(1), null));
  } catch (e: unknown) {
    malformedRejected = e instanceof IllegalArgumentError;
  }
  check(number, malformedRejected, "an operator with a missing operand throws IllegalArgumentError");

  number++;
  // 1 / 2 = 0.5 stays fractional, as in Python's true division: (1 / 2) * 4 = 2.0
  const fractional = evaluate(new Node("*", new Node("/", new Node(1), new Node(2)), new Node(4)));
  check(number, fractional === 2.0, `division is true division: (1 / 2) * 4 | Expected: 2.0, Got: ${fmtDouble(fractional)}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
