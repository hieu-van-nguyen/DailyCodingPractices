/*
 * This question was asked by Apple.
 *
 * Given a binary tree, find a minimum path sum from root to a leaf.
 *
 * For example, the minimum path in this tree is [10, 5, 1, -1], which has
 * sum 15.
 *
 *   10
 *  /  \
 * 5    5
 *  \     \
 *    2    1
 *        /
 *      -1
 */

"use strict";

const { isDeepStrictEqual } = require("node:util");

class Node {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/** The (sum, path) answer; sum is null and path empty for an empty tree. */
class Result {
  constructor(sum, path) {
    this.sum = sum;
    this.path = path;
  }
}

/** Adds two Numbers, throwing RangeError if the result is not a safe integer (like Math.addExact). */
function addExact(a, b) {
  const sum = a + b;
  if (!Number.isSafeInteger(sum)) {
    throw new RangeError("integer overflow");
  }
  return sum;
}

/**
 * A leaf is a node with no children (an internal node with one child is not a leaf, so a path can't stop
 * there). Recursively, the best path from a node is its value followed by the cheaper of its children's best
 * paths (the left child wins a tie); a leaf's best path is just itself. Returns (sum, path), or (null, [])
 * for an empty tree. Sums are added with addExact (RangeError if unsafe).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h) recursion depth
 */
function minRootToLeafPath(root) {
  if (root === null) {
    return new Result(null, []);
  }
  return best(root);
}

function best(node) {
  if (node.left === null && node.right === null) {
    return new Result(node.val, [node.val]);
  }
  let chosen = null;
  for (const child of [node.left, node.right]) {
    if (child !== null) {
      const option = best(child);
      if (chosen === null || option.sum < chosen.sum) {
        chosen = option;
      }
    }
  }
  const path = [node.val, ...chosen.path];
  return new Result(addExact(node.val, chosen.sum), path);
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function show(r) {
  return "(" + r.sum + ", [" + r.path.join(", ") + "])";
}

function resultEquals(r, expected) {
  return isDeepStrictEqual({ sum: r.sum, path: r.path }, { sum: expected.sum, path: expected.path });
}

function runTests() {
  //   10
  //  /  \
  // 5    5
  //  \     \
  //   2     1
  //        /
  //      -1
  const tree = new Node(10, new Node(5, null, new Node(2)), new Node(5, null, new Node(1, new Node(-1), null)));
  let result = minRootToLeafPath(tree);
  check(1, resultEquals(result, new Result(15, [10, 5, 1, -1])),
    "prompt example | Expected: (15, [10, 5, 1, -1]), Got: " + show(result));

  result = minRootToLeafPath(new Node(4));
  check(2, resultEquals(result, new Result(4, [4])), "single node | Expected: (4, [4]), Got: " + show(result));

  result = minRootToLeafPath(null);
  check(3, resultEquals(result, new Result(null, [])), "empty tree | Expected: (None, []), Got: " + show(result));

  // The root has only a left child, so the path must continue down to a leaf: stopping at the root (sum 1,
  // which looks cheaper than 1+9) is not allowed because the root is not a leaf.
  const oneChild = new Node(1, new Node(9), null);
  result = minRootToLeafPath(oneChild);
  check(4, resultEquals(result, new Result(10, [1, 9])),
    "node with one child is not a leaf | Expected: (10, [1, 9]), Got: " + show(result));

  // Negative values make a longer path cheaper than a shorter one.
  const negative = new Node(0, new Node(1), new Node(5, new Node(-10), null));
  result = minRootToLeafPath(negative);
  check(5, resultEquals(result, new Result(-5, [0, 5, -10])),
    "longer path with negatives wins | Expected: (-5, [0, 5, -10]), Got: " + show(result));

  const skewed = new Node(3, new Node(2, new Node(1), null), null);
  result = minRootToLeafPath(skewed);
  check(6, resultEquals(result, new Result(6, [3, 2, 1])),
    "left-skewed chain | Expected: (6, [3, 2, 1]), Got: " + show(result));

  if (failures > 0) process.exitCode = 1;
}

runTests();
