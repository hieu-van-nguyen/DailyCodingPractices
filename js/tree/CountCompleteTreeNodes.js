/*
 * This problem was asked by Amazon.
 *
 * Given a complete binary tree, count the number of nodes in faster than
 * O(n) time. Recall that a complete binary tree has every level filled
 * except the last, and the nodes in the last level are filled starting from
 * the left.
 */

"use strict";

class Node {
  constructor(val = null, left = null, right = null) {
    this.val = val;
    this._left = left;
    this._right = right;
  }

  /** The left child (an accessor so a test subclass can count child reads). */
  left() {
    return this._left;
  }

  right() {
    return this._right;
  }

  setLeft(value) {
    this._left = value;
  }

  setRight(value) {
    this._right = value;
  }
}

/**
 * Compare the heights of the leftmost path and the rightmost path. If they are equal, the tree is perfect,
 * with 2^h - 1 nodes and nothing more to look at. Otherwise count the root plus both subtrees recursively. In
 * a complete tree at most one subtree of any node is not perfect, so only one branch keeps recursing: one
 * O(log n) height walk per level of an O(log n) descent.
 *
 * Time Complexity: O(log^2 n)
 * Space Complexity: O(log n) for the recursion
 */
function countNodes(root) {
  if (root === null) {
    return 0;
  }

  let leftHeight = 0;
  let node = root;
  while (node !== null) {
    leftHeight++;
    node = node.left();
  }
  let rightHeight = 0;
  node = root;
  while (node !== null) {
    rightHeight++;
    node = node.right();
  }

  if (leftHeight === rightHeight) {
    return 2 ** leftHeight - 1;
  }
  return 1 + countNodes(root.left()) + countNodes(root.right());
}

/** A complete tree with n nodes: node i has children 2i and 2i + 1 (heap numbering). */
function buildCompleteTree(n, nodeFactory = (i) => new Node(i)) {
  const nodes = new Array(n + 1).fill(null);
  for (let i = 1; i <= n; i++) {
    nodes[i] = nodeFactory(i);
  }
  for (let i = 1; i <= n; i++) {
    if (2 * i <= n) {
      nodes[i].setLeft(nodes[2 * i]);
    }
    if (2 * i + 1 <= n) {
      nodes[i].setRight(nodes[2 * i + 1]);
    }
  }
  return n > 0 ? nodes[1] : null;
}

// --- Test Suite ---

/** Counts how many times a child pointer is read. */
class CountingNode extends Node {
  static reads = 0;

  constructor(val) {
    super(val);
  }

  left() {
    CountingNode.reads++;
    return super.left();
  }

  right() {
    CountingNode.reads++;
    return super.right();
  }
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  check(1, countNodes(null) === 0, "empty tree | Expected: 0");
  check(2, countNodes(new Node(1)) === 1, "single node | Expected: 1");

  // Hand-built: root with two children and one grandchild on the left.
  const tree = new Node(1, new Node(2, new Node(4), null), new Node(3));
  let result = countNodes(tree);
  check(3, result === 4, "last level only partly filled | Expected: 4, Got: " + result);

  let bad = "";
  let badCount = 0;
  for (let n = 0; n < 300; n++) {
    if (countNodes(buildCompleteTree(n)) !== n) {
      if (badCount < 5) {
        bad += (bad.length > 0 ? ", " : "") + n;
      }
      badCount++;
    }
  }
  check(4, badCount === 0, "complete trees of every size from 0 to 299 | Bad: [" + bad + "]");

  // Prove sub-linear work: count how many times child pointers are read.
  const n = 100000;
  const big = buildCompleteTree(n, (i) => new CountingNode(i));
  CountingNode.reads = 0;
  result = countNodes(big);
  const reads = CountingNode.reads;
  const ok = result === n && reads < 2000;
  check(5, ok, n + " nodes counted with far fewer than n child reads | Got: " + result + ", reads: " + reads);

  const perfect = buildCompleteTree(1023);
  check(6, countNodes(perfect) === 1023, "perfect tree is answered from its height | Expected: 1023");

  if (failures > 0) process.exitCode = 1;
}

runTests();
