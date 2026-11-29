/*
 * This problem was asked by PayPal.
 *
 * Given a binary tree, determine whether or not it is height-balanced. A
 * height-balanced binary tree can be defined as one in which the heights of
 * the two subtrees of any node never differ by more than one.
 */

"use strict";

class Node {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/**
 * One post-order pass that computes every node's height from its children's heights and checks the balance
 * rule on the way, instead of recomputing heights at every node (which would cost O(n^2) on a long chain).
 * The first node whose subtrees differ in height by more than one ends the search with false. The traversal
 * uses an explicit stack, so a very deep tree cannot overflow the call stack. An empty tree (null) has
 * height 0 and is balanced.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function isBalanced(root) {
  const heights = new Map(); // node -> height, filled children-first (identity keys)
  const stack = [{ node: root, childrenDone: false }];
  while (stack.length > 0) {
    const frame = stack.pop();
    const node = frame.node;
    if (node === null) {
      continue;
    }
    if (!frame.childrenDone) {
      stack.push({ node, childrenDone: true });
      stack.push({ node: node.right, childrenDone: false });
      stack.push({ node: node.left, childrenDone: false });
    } else {
      const left = heightOf(heights, node.left);
      const right = heightOf(heights, node.right);
      if (Math.abs(left - right) > 1) {
        return false;
      }
      heights.set(node, 1 + Math.max(left, right));
    }
  }
  return true;
}

function heightOf(heights, child) {
  return child !== null ? heights.get(child) : 0;
}

/**
 * Independent oracle: the textbook recursion that recomputes heights at every node.
 *
 * Time Complexity: O(n * h)
 * Space Complexity: O(h)
 */
function isBalancedNaive(node) {
  if (node === null) {
    return true;
  }
  return Math.abs(height(node.left) - height(node.right)) <= 1
    && isBalancedNaive(node.left) && isBalancedNaive(node.right);
}

function height(n) {
  return n === null ? 0 : 1 + Math.max(height(n.left), height(n.right));
}

// --- Test Suite ---

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
class SeededRandom {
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

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function randomTree(rng, depth) {
  if (depth === 0 || rng.nextDouble() < 0.2) {
    return null;
  }
  const left = randomTree(rng, depth - 1);
  const right = randomTree(rng, depth - 1);
  return new Node(0, left, right);
}

function runTests() {
  check(1, isBalanced(null), "empty tree | Expected: true");
  check(2, isBalanced(new Node(1)), "single node | Expected: true");
  check(3, isBalanced(new Node(1, new Node(2), null)), "a child on one side only: heights 1 and 0 | Expected: true");
  check(4, !isBalanced(new Node(1, new Node(2, new Node(3), null), null)),
    "a chain of three: heights 2 and 0 | Expected: false");
  check(5, isBalanced(new Node(1, new Node(2, new Node(4), new Node(5)), new Node(3, new Node(6), new Node(7)))),
    "perfect tree | Expected: true");

  // The root's two subtrees both have height 3, but the left one is itself unbalanced:
  // node 2 has a chain of height 2 on the left and nothing on the right.
  const unbalancedInside = new Node(1, new Node(2, new Node(4, new Node(8), null), null),
    new Node(3, new Node(5, new Node(9), null), new Node(6)));
  check(6, !isBalanced(unbalancedInside), "balanced at the root but not deeper down | Expected: false");

  let chain = null;
  for (let i = 0; i < 5000; i++) {
    chain = new Node(i, chain, null);
  }
  check(7, !isBalanced(chain), "a 5000-deep chain is handled without recursion | Expected: false");

  const rng = new SeededRandom(66);
  let bad = 0;
  const outcomes = new Set();
  for (let round = 0; round < 400; round++) {
    const tree = randomTree(rng, 5);
    const result = isBalanced(tree);
    outcomes.add(result);
    if (result !== isBalancedNaive(tree)) {
      bad++;
    }
  }
  check(8, bad === 0 && outcomes.size === 2,
    `400 seeded random trees match the naive recursion (both outcomes occur) | Bad: ${bad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
