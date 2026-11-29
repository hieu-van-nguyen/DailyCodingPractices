/*
 * This problem was asked by Google.
 *
 * Invert a binary tree.
 *
 * For example, given the following tree:
 *
 *     a
 *    / \
 *   b   c
 *  / \  /
 * d   e f
 *
 * should become:
 *
 *   a
 *  / \
 *  c  b
 *  \  / \
 *   f e  d
 */

"use strict";

/** Binary tree node; the children are mutable because inversion swaps them in place. */
class Node {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/**
 * Recursively swap each node's left and right children, then invert both (now-swapped) subtrees. Mutates the
 * tree in place and returns the (unchanged) root for convenience; a null tree returns null.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h), recursion depth
 */
function invertTree(root) {
  if (root === null) {
    return null;
  }

  const swap = root.left;
  root.left = root.right;
  root.right = swap;
  invertTree(root.left);
  invertTree(root.right);

  return root;
}

function toPreorder(root) {
  const values = [];
  preorder(root, values);
  return values;
}

function preorder(node, out) {
  if (node === null) {
    return;
  }
  out.push(node.val);
  preorder(node.left, out);
  preorder(node.right, out);
}

// --- Test Suite ---

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  //     a            a
  //    / \          / \
  //   b   c   ->   c   b
  //  / \  /         \ / \
  // d   e f          f e d
  const d = new Node("d");
  const e = new Node("e");
  const f = new Node("f");
  const b = new Node("b", d, e);
  const c = new Node("c", f, null);
  const a = new Node("a", b, c);

  invertTree(a);
  const result = toPreorder(a);
  // After inversion: a -> (c -> (None, f)) , (b -> (e, d))
  const expected = ["a", "c", "f", "b", "e", "d"];
  check(1, arraysEqual(result, expected), `Expected preorder: [${expected.join(", ")}], Got: [${result.join(", ")}]`);

  // Inverting twice should restore the original shape.
  invertTree(a);
  const result2 = toPreorder(a);
  const originalExpected = ["a", "b", "d", "e", "c", "f"];
  check(2, arraysEqual(result2, originalExpected),
    `Double inversion restores original | Expected: [${originalExpected.join(", ")}], Got: [${result2.join(", ")}]`);

  // Single node and empty tree.
  const single = new Node("x");
  invertTree(single);
  check(3, single.left === null && single.right === null && single.val === "x", "Single node unchanged");

  const result4 = invertTree(null);
  check(4, result4 === null, `Empty tree | Expected: null, Got: ${result4}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
