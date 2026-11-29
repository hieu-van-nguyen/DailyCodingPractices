/*
 * This problem was asked by Google.
 *
 * Given the sequence of keys visited by a postorder traversal of a binary
 * search tree, reconstruct the tree.
 *
 * For example, given the sequence 2, 4, 3, 8, 7, 5, you should construct
 * the following tree:
 *
 *     5
 *    / \
 *   3   7
 *  / \   \
 * 2   4   8
 */

"use strict";

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextUint32() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextDouble() {
    return this.nextUint32() / 4294967296;
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

/** Fisher-Yates shuffle, same shape as Java's Collections.shuffle(list, rnd). */
function shuffle(list, rng) {
  for (let i = list.length; i > 1; i--) {
    const j = rng.nextInt(i);
    const tmp = list[i - 1];
    list[i - 1] = list[j];
    list[j] = tmp;
  }
}

class Node {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/**
 * Postorder is left, right, root, so the LAST key is the root. Read the sequence backwards (root, then right
 * subtree, then left subtree) and keep an open interval (low, high) that the next key must fall in: a key
 * outside it belongs to some ancestor's other side, so the current subtree ends there. Going right first is
 * essential, because reversed postorder visits the right subtree before the left one.
 *
 * Keys are assumed distinct. If the sequence is not the postorder of any BST (a key out of range is left
 * over, or a key repeats), RangeError is thrown. An empty sequence returns null.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h) recursion, h up to n for a skewed tree
 */
function buildBstFromPostorder(postorder) {
  const index = [postorder.length - 1];
  const root = build(postorder, index, -Infinity, Infinity);
  if (index[0] !== -1) {
    throw new RangeError("sequence is not the postorder traversal of a BST");
  }
  return root;
}

// low and high are exclusive bounds; -Infinity / Infinity stand in for the unbounded sides.
function build(postorder, index, low, high) {
  if (index[0] < 0 || !(low < postorder[index[0]] && postorder[index[0]] < high)) {
    return null;
  }
  const node = new Node(postorder[index[0]]);
  index[0]--;
  node.right = build(postorder, index, node.val, high);
  node.left = build(postorder, index, low, node.val);
  return node;
}

function postorderOf(node) {
  const result = [];
  collectPostorder(node, result);
  return result;
}

function collectPostorder(node, out) {
  if (node === null) {
    return;
  }
  collectPostorder(node.left, out);
  collectPostorder(node.right, out);
  out.push(node.val);
}

/** Structure as (val, left, right) tuples, None for an empty child (rendered as a string). */
function toTuple(node) {
  if (node === null) {
    return "None";
  }
  return `(${node.val}, ${toTuple(node.left)}, ${toTuple(node.right)})`;
}

function insert(root, val) {
  if (root === null) {
    return new Node(val);
  }
  if (val < root.val) {
    root.left = insert(root.left, val);
  } else {
    root.right = insert(root.right, val);
  }
  return root;
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function throwsIllegalArgument(bad) {
  try {
    buildBstFromPostorder(bad);
    return false;
  } catch (e) {
    return e instanceof RangeError;
  }
}

function runTests() {
  let result = toTuple(buildBstFromPostorder([2, 4, 3, 8, 7, 5]));
  let expected = "(5, (3, (2, None, None), (4, None, None)), (7, None, (8, None, None)))";
  check(1, result === expected, `prompt example | Expected: ${expected}, Got: ${result}`);

  check(2, buildBstFromPostorder([]) === null, "empty sequence -> None");

  result = toTuple(buildBstFromPostorder([7]));
  check(3, result === "(7, None, None)", `single key | Got: ${result}`);

  result = toTuple(buildBstFromPostorder([1, 2, 3]));
  expected = "(3, (2, (1, None, None), None), None)";
  check(4, result === expected, `left-skewed chain | Got: ${result}`);

  result = toTuple(buildBstFromPostorder([3, 2, 1]));
  expected = "(1, None, (2, None, (3, None, None)))";
  check(5, result === expected, `right-skewed chain | Got: ${result}`);

  // Round trip against independently built trees: insert a random permutation, take its postorder, rebuild,
  // and compare structure.
  const rng = new Random(11);
  const mismatches = [];
  for (let round = 0; round < 300; round++) {
    const pool = [];
    for (let i = 0; i < 100; i++) {
      pool.push(i);
    }
    shuffle(pool, rng);
    const count = 1 + rng.nextInt(12);
    const keys = pool.slice(0, count);
    let original = null;
    for (const key of keys) {
      original = insert(original, key);
    }
    const post = postorderOf(original);
    const rebuilt = buildBstFromPostorder(post);
    if (toTuple(rebuilt) !== toTuple(original)) {
      mismatches.push(`[${keys.join(", ")}]`);
    }
  }
  check(6, mismatches.length === 0,
    `300 seeded random BSTs round-trip with identical structure | Mismatches: [${mismatches.slice(0, 2).join(", ")}]`);

  const bads = [[3, 1, 2], [1, 1]];
  const names = ["not a BST postorder", "duplicate key"];
  for (let i = 0; i < bads.length; i++) {
    check(7 + i, throwsIllegalArgument(bads[i]),
      `${names[i]} [${bads[i].join(", ")}] raises RangeError`);
  }

  const sequence = [2, 4, 3, 8, 7, 5];
  const ok = arraysEqual(postorderOf(buildBstFromPostorder(sequence)), [2, 4, 3, 8, 7, 5]);
  check(9, ok, "the rebuilt tree's postorder is the input");

  if (failures > 0) process.exitCode = 1;
}

runTests();
