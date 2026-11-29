/*
 * This problem was asked by Salesforce.
 *
 * Write a program to merge two binary trees. Each node in the new tree should
 * hold a value equal to the sum of the values of the corresponding nodes of
 * the input trees.
 *
 * If only one input tree has a node in a given position, the corresponding
 * node in the new tree should match that input node.
 */

"use strict";

const { isDeepStrictEqual } = require("node:util");

/** Seeded PRNG (mulberry32); Java's Random streams cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

/** Binary tree node; sums are checked with addExact, so an unsafe (imprecise) result is never silent. */
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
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

/** Iterative deep copy of a whole subtree. */
function copy(node) {
  if (node === null) {
    return null;
  }
  const root = new TreeNode(node.val);
  const stack = [[node, root]];
  while (stack.length > 0) {
    const [original, duplicate] = stack.pop();
    if (original.left !== null) {
      duplicate.left = new TreeNode(original.left.val);
      stack.push([original.left, duplicate.left]);
    }
    if (original.right !== null) {
      duplicate.right = new TreeNode(original.right.val);
      stack.push([original.right, duplicate.right]);
    }
  }
  return root;
}

/**
 * Walk both trees together, position by position. Where both have a node, create a new node holding the sum
 * of the two values and continue into each pair of children. Where only one tree has a node, the merged tree
 * gets a copy of that node's entire subtree (nothing in the other tree to add to it).
 *
 * The result is a brand-new tree: it shares no nodes with either input, and the inputs are left unchanged.
 * An explicit stack replaces recursion so that very deep trees cannot overflow it.
 *
 * Time Complexity: O(min(n, m)) to combine, plus O(size of the larger leftover subtrees) to copy them:
 * O(n + m) in the worst case
 * Space Complexity: O(h) for the stack, plus the output
 */
function mergeTrees(first, second) {
  if (first === null || second === null) {
    return copy(first !== null ? first : second);
  }
  const root = new TreeNode(addExact(first.val, second.val));
  const stack = [[first, second, root]];
  while (stack.length > 0) {
    const [a, b, merged] = stack.pop();

    if (a.left !== null && b.left !== null) {
      merged.left = new TreeNode(addExact(a.left.val, b.left.val));
      stack.push([a.left, b.left, merged.left]);
    } else if (a.left !== null || b.left !== null) {
      merged.left = copy(a.left !== null ? a.left : b.left);
    }

    if (a.right !== null && b.right !== null) {
      merged.right = new TreeNode(addExact(a.right.val, b.right.val));
      stack.push([a.right, b.right, merged.right]);
    } else if (a.right !== null || b.right !== null) {
      merged.right = copy(a.right !== null ? a.right : b.right);
    }
  }
  return root;
}

/**
 * Independent view of a tree: {path: value}, where a path is a string of 'L' and 'R' moves from the root
 * ("" is the root itself).
 */
function valuesByPath(root) {
  const mapping = new Map();
  const stack = [];
  if (root !== null) {
    stack.push(["", root]);
  }
  while (stack.length > 0) {
    const [path, node] = stack.pop();
    mapping.set(path, node.val);
    if (node.left !== null) {
      stack.push([path + "L", node.left]);
    }
    if (node.right !== null) {
      stack.push([path + "R", node.right]);
    }
  }
  return mapping;
}

/**
 * Builds a tree from nested arrays [value, left, right] (value a Number, left/right an array or null for an
 * empty side). Meant for small test trees (recursive).
 */
function fromNested(spec) {
  if (spec === null) {
    return null;
  }
  return new TreeNode(spec[0], fromNested(spec[1]), fromNested(spec[2]));
}

/** The inverse of fromNested: nested [value, left, right] arrays, comparable with deep equality. */
function toNested(root) {
  return root === null ? null : [root.val, toNested(root.left), toNested(root.right)];
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** Shorthand for a nested spec [value, left, right]. */
function n(value, left, right) {
  return [value, left, right];
}

function same(x, y) {
  return isDeepStrictEqual(x, y);
}

function show(nested) {
  return nested === null ? "None" : "(" + nested[0] + ", " + show(nested[1]) + ", " + show(nested[2]) + ")";
}

function collect(root) {
  const nodes = [];
  const stack = [];
  if (root !== null) {
    stack.push(root);
  }
  while (stack.length > 0) {
    const node = stack.pop();
    nodes.push(node);
    if (node.left !== null) {
      stack.push(node.left);
    }
    if (node.right !== null) {
      stack.push(node.right);
    }
  }
  return nodes;
}

function randomTree(rng, size) {
  if (size === 0) {
    return null;
  }
  const root = new TreeNode(rng.nextInt(19) - 9);
  const nodes = [root];
  for (let i = 0; i < size - 1; i++) {
    while (true) {
      const parent = nodes[rng.nextInt(nodes.length)];
      const goLeft = rng.nextBoolean();
      if ((goLeft ? parent.left : parent.right) === null) {
        const node = new TreeNode(rng.nextInt(19) - 9);
        if (goLeft) {
          parent.left = node;
        } else {
          parent.right = node;
        }
        nodes.push(node);
        break;
      }
    }
  }
  return root;
}

function mapsEqual(x, y) {
  if (x.size !== y.size) {
    return false;
  }
  for (const [k, v] of x) {
    if (!y.has(k) || y.get(k) !== v) {
      return false;
    }
  }
  return true;
}

function runTests() {
  const a = fromNested(n(1, n(3, n(5, null, null), null), n(2, null, null)));
  const b = fromNested(n(2, n(1, null, n(4, null, null)), n(3, null, n(7, null, null))));
  let merged = mergeTrees(a, b);
  const expected = n(3, n(4, n(5, null, null), n(4, null, null)), n(5, null, n(7, null, null)));
  check(1, same(toNested(merged), expected),
    "overlapping trees: values add, one-sided positions are copied | Expected: " + show(expected)
    + ", Got: " + show(toNested(merged)));

  check(2, mergeTrees(null, null) === null, "two empty trees");
  const only = fromNested(n(4, n(2, null, null), null));
  const ok = same(toNested(mergeTrees(only, null)), toNested(only))
    && same(toNested(only), toNested(mergeTrees(null, only)));
  check(3, ok, "merging with an empty tree gives a copy of the other");

  const leftOnly = fromNested(n(1, n(2, n(3, null, null), null), null));
  const rightOnly = fromNested(n(10, null, n(20, null, n(30, null, null))));
  let result = toNested(mergeTrees(leftOnly, rightOnly));
  check(4, same(result, n(11, n(2, n(3, null, null), null), n(20, null, n(30, null, null)))),
    "trees that only overlap at the root keep each other's branches | Got: " + show(result));

  const snapshotA = toNested(a);
  const snapshotB = toNested(b);
  merged = mergeTrees(a, b);
  const inputNodes = new Set(); // identity-keyed
  for (const node of collect(a)) inputNodes.add(node);
  for (const node of collect(b)) inputNodes.add(node);
  let shared = 0;
  for (const node of collect(merged)) {
    if (inputNodes.has(node)) {
      shared++;
    }
  }
  check(5, same(toNested(a), snapshotA) && same(toNested(b), snapshotB) && shared === 0,
    "the inputs are unchanged and no node is shared with them | Shared: " + shared);

  const mutating = mergeTrees(only, null);
  mutating.val = 999;
  check(6, only.val === 4, "even a one-sided merge returns a copy: editing it does not touch the input");

  const sameTree = fromNested(n(1, n(2, null, null), n(3, null, null)));
  result = toNested(mergeTrees(sameTree, sameTree));
  check(7, same(result, n(2, n(4, null, null), n(6, null, null))),
    "merging a tree with itself doubles every value | Got: " + show(result));

  const rng = new Random(138);
  let bad = 0;
  for (let round = 0; round < 800; round++) {
    const first = randomTree(rng, rng.nextInt(13));
    const second = randomTree(rng, rng.nextInt(13));
    const pathsA = valuesByPath(first);
    const pathsB = valuesByPath(second);
    const expectedPaths = new Map();
    const allPaths = new Set(pathsA.keys());
    for (const p of pathsB.keys()) allPaths.add(p);
    for (const path of allPaths) {
      expectedPaths.set(path, (pathsA.has(path) ? pathsA.get(path) : 0) + (pathsB.has(path) ? pathsB.get(path) : 0));
    }
    if (!mapsEqual(valuesByPath(mergeTrees(first, second)), expectedPaths)) {
      bad++;
    }
  }
  check(8, bad === 0, "800 seeded random pairs: the merged tree has a node at every position either input has, "
    + "holding the sum | Bad: " + bad);

  const length = 60000;
  const chainA = new TreeNode(1);
  const chainB = new TreeNode(2);
  let nodeA = chainA;
  let nodeB = chainB;
  for (let i = 0; i < length; i++) {
    nodeA.left = new TreeNode(1);
    nodeB.left = new TreeNode(2);
    nodeA = nodeA.left;
    nodeB = nodeB.left;
  }
  merged = mergeTrees(chainA, chainB);
  let depth = 0;
  let walker = merged;
  while (walker.left !== null) {
    depth++;
    walker = walker.left;
  }
  check(9, depth === length && walker.val === 3, "two chains of 60000 nodes merge without recursion");

  if (failures > 0) process.exitCode = 1;
}

runTests();
