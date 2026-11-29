/*
 * This problem was asked by Google.
 *
 * A unival tree (which stands for "universal value") is a tree where all
 * nodes under it have the same value.
 *
 * Given the root to a binary tree, count the number of unival subtrees.
 *
 * For example, the following tree has 5 unival subtrees:
 *
 *    0
 *   / \
 *  1   0
 *     / \
 *    1   0
 *   / \
 *  1   1
 */

"use strict";

/** A binary tree node. */
class Node {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/**
 * Single post-order pass. For each node, recurse into left/right first, getting back whether each subtree is
 * unival. A node is the root of a unival subtree if both children (when present) are unival and share its
 * value. The running total is accumulated in a single-element array shared by the recursive calls.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h) recursion stack (h = tree height)
 */
function countUnivalSubtrees(root) {
  const count = [0];
  isUnival(root, count);
  return count[0];
}

function isUnival(node, count) {
  if (node === null) {
    return true;
  }

  const leftUnival = isUnival(node.left, count);
  const rightUnival = isUnival(node.right, count);

  if (!(leftUnival && rightUnival)) {
    return false;
  }

  if (node.left !== null && node.left.val !== node.val) {
    return false;
  }
  if (node.right !== null && node.right.val !== node.val) {
    return false;
  }

  count[0]++;
  return true;
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  // Tree from the prompt:
  //    0
  //   / \
  //  1   0
  //     / \
  //    1   0
  //   / \
  //  1   1
  const root = new Node(0,
    new Node(1),
    new Node(0,
      new Node(1, new Node(1), new Node(1)),
      new Node(0)));

  const trees = [
    root,
    null,
    new Node(1),                                            // single node
    new Node(1, new Node(1), new Node(1)),                  // all same value
    new Node(1, new Node(2), new Node(1)),                  // only the two leaves
  ];
  const expected = [5, 0, 1, 3, 2];

  for (let i = 0; i < trees.length; i++) {
    const result = countUnivalSubtrees(trees[i]);
    check(i + 1, result === expected[i], `Expected: ${expected[i]}, Got: ${result}`);
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
