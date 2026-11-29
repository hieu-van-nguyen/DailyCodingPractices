/*
 * This problem was asked by Google.
 *
 * Given a binary tree of integers, find the maximum path sum between two
 * nodes. The path must go through at least one node, and does not need to
 * go through the root.
 */

"use strict";

const INT_MAX = 2147483647; // Java Integer.MAX_VALUE
const LONG_MIN = -(2 ** 63); // Java Long.MIN_VALUE (exactly representable as a Number)

class Node {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/**
 * Post-order: for each node, compute the best sum obtainable by continuing a path downward from it
 * through at most one child (needed by its parent to extend a path further up). While computing that, also
 * check the best path that bends at this node, using both children -- that candidate can't be extended
 * further by the parent, but it's a valid standalone path and a candidate for the global answer.
 * Negative-sum branches are clipped to 0 so a path can simply skip a child subtree that would only hurt it.
 *
 * Sums stay well inside the safe-integer range for int-sized node values. An empty tree has no path at all:
 * the Python version returns -infinity, and here the sentinel Long.MIN_VALUE (-(2 ** 63)) is returned instead.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h), recursion depth
 */
function maxPathSum(root) {
  const best = [LONG_MIN];
  downward(root, best);
  return best[0];
}

function downward(node, best) {
  if (node === null) {
    return 0;
  }

  const leftGain = Math.max(downward(node.left, best), 0);
  const rightGain = Math.max(downward(node.right, best), 0);

  best[0] = Math.max(best[0], node.val + leftGain + rightGain);

  return node.val + Math.max(leftGain, rightGain);
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  // Single node.
  const result1 = maxPathSum(new Node(5));
  check(1, result1 === 5, "Single node | Expected: 5, Got: " + result1);

  //    1
  //   / \
  //  2   3
  // Best path: 2 -> 1 -> 3 = 6 (goes through the root).
  const throughRoot = new Node(1, new Node(2), new Node(3));
  const result2 = maxPathSum(throughRoot);
  check(2, result2 === 6, "Path through root | Expected: 6, Got: " + result2);

  //      -10
  //      /  \
  //     9    20
  //         /  \
  //        15   7
  // Best path: 15 -> 20 -> 7 = 42, doesn't touch the root at all.
  const notThroughRoot = new Node(-10, new Node(9), new Node(20, new Node(15), new Node(7)));
  const result3 = maxPathSum(notThroughRoot);
  check(3, result3 === 42, "Best path skips the root | Expected: 42, Got: " + result3);

  // All-negative tree: the best "path" is just the single least negative node (a path must include at least
  // one node).
  const allNegative = new Node(-3, new Node(-5), new Node(-1));
  const result4 = maxPathSum(allNegative);
  check(4, result4 === -1, "All-negative tree | Expected: -1, Got: " + result4);

  // Linear chain (no branching) -- the whole chain is the best path.
  const chain = new Node(1, new Node(2, new Node(3), null), null);
  const result5 = maxPathSum(chain);
  check(5, result5 === 6, "Linear chain | Expected: 6, Got: " + result5);

  // Extra (Java): an empty tree has no path, so the sentinel comes back.
  check(6, maxPathSum(null) === LONG_MIN,
    "Empty tree returns the Long.MIN_VALUE sentinel (Python: -infinity)");

  // Extra (Java): sums beyond the int range stay exact (Numbers are exact up to 2^53).
  const huge = new Node(INT_MAX, new Node(INT_MAX), new Node(INT_MAX));
  const expected = 3 * INT_MAX;
  const result7 = maxPathSum(huge);
  check(7, result7 === expected, "Values near Integer.MAX_VALUE | Expected: " + expected + ", Got: " + result7);

  if (failures > 0) process.exitCode = 1;
}

runTests();
