/*
 * This problem was asked by Apple.
 *
 * Given the root of a binary tree, find the most frequent subtree sum. The
 * subtree sum of a node is the sum of all values under a node, including
 * the node itself.
 *
 * For example, given the following tree:
 *
 *   5
 *  / \
 * 2  -5
 *
 * Return 2 as it occurs twice: once as the left leaf, and once as the sum
 * of 2 + 5 - 5
 */

"use strict";

const INT_MAX = 2147483647; // Java Integer.MAX_VALUE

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
}

class Node {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/**
 * One post-order pass: a node's subtree sum is its value plus its children's subtree sums, so each sum is
 * computed once from already-known child results and tallied in a map (sum -> count). Iterative, so a deeply
 * skewed tree can't overflow the stack. Sums are Numbers (exact for any tree of int-sized values that fits in
 * memory).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function subtreeSumCounts(root) {
  const counts = new Map();
  if (root === null) {
    return counts;
  }

  const sums = new Map(); // node -> its subtree sum (identity keyed)
  const stack = [[root, false]]; // [node, childrenDone]
  while (stack.length > 0) {
    const [node, childrenDone] = stack.pop();
    if (!childrenDone) {
      stack.push([node, true]);
      for (const child of [node.left, node.right]) {
        if (child !== null) {
          stack.push([child, false]);
        }
      }
    } else {
      let total = node.val;
      for (const child of [node.left, node.right]) {
        if (child !== null) {
          total += sums.get(child);
          sums.delete(child);
        }
      }
      sums.set(node, total);
      counts.set(total, (counts.get(total) || 0) + 1);
    }
  }
  return counts;
}

/** All subtree sums tied for the highest frequency, sorted ascending (empty list for an empty tree). */
function mostFrequentSubtreeSums(root) {
  const counts = subtreeSumCounts(root);
  const best = [];
  if (counts.size === 0) {
    return best;
  }
  let top = 0;
  for (const c of counts.values()) {
    top = Math.max(top, c);
  }
  for (const [sum, count] of counts) {
    if (count === top) {
      best.push(sum);
    }
  }
  best.sort((a, b) => a - b);
  return best;
}

/**
 * The most frequent subtree sum; if several sums tie, the smallest is returned (use
 * mostFrequentSubtreeSums for all of them). null for an empty tree.
 */
function mostFrequentSubtreeSum(root) {
  const best = mostFrequentSubtreeSums(root);
  return best.length === 0 ? null : best[0];
}

/** Independent oracle: for every node, re-walk its whole subtree (O(n^2)). Recursive, so for shallow trees. */
function subtreeSumCountsBruteForce(root) {
  const counts = new Map();
  for (const node of nodesOf(root)) {
    let total = 0;
    for (const v of valuesUnder(node)) {
      total += v;
    }
    counts.set(total, (counts.get(total) || 0) + 1);
  }
  return counts;
}

function valuesUnder(node) {
  if (node === null) {
    return [];
  }
  return [node.val, ...valuesUnder(node.left), ...valuesUnder(node.right)];
}

function nodesOf(node) {
  if (node === null) {
    return [];
  }
  return [node, ...nodesOf(node.left), ...nodesOf(node.right)];
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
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

function showMap(m) {
  return "{" + [...m].map(([k, v]) => k + "=" + v).join(", ") + "}";
}

function randomTree(rng, depth) {
  if (depth === 0 || rng.nextDouble() < 0.25) {
    return null;
  }
  const val = rng.nextInt(7) - 3;
  const left = randomTree(rng, depth - 1);
  const right = randomTree(rng, depth - 1);
  return new Node(val, left, right);
}

function runTests() {
  let tree = new Node(5, new Node(2), new Node(-5));
  let result = mostFrequentSubtreeSum(tree);
  check(1, result !== null && result === 2, "prompt example | Expected: 2, Got: " + result);

  let counts = subtreeSumCounts(tree);
  const expectedCounts = new Map();
  expectedCounts.set(2, 2);
  expectedCounts.set(-5, 1);
  check(2, mapsEqual(counts, expectedCounts), "tally is {2: 2, -5: 1} | Got: " + showMap(counts));

  check(3, mostFrequentSubtreeSum(null) === null && mostFrequentSubtreeSums(null).length === 0, "empty tree");
  const single = mostFrequentSubtreeSum(new Node(9));
  check(4, single !== null && single === 9, "single node");

  //      1
  //     / \
  //    2   3        sums: 2, 3, 6 each once -> tie, smallest wins
  const tie = new Node(1, new Node(2), new Node(3));
  const tieSingle = mostFrequentSubtreeSum(tie);
  const tieAll = mostFrequentSubtreeSums(tie);
  const ok = tieAll.length === 3 && tieAll[0] === 2 && tieAll[1] === 3 && tieAll[2] === 6
    && tieSingle !== null && tieSingle === 2;
  check(5, ok, "ties: all returned sorted, single call returns the smallest | Got: [" + tieAll.join(", ") + "]");

  //       3
  //      / \
  //     1   2
  //    /     \
  //   -1      -2     sums: -1, 0, -2, 0, 3 -> 0 twice
  tree = new Node(3, new Node(1, new Node(-1), null), new Node(2, null, new Node(-2)));
  result = mostFrequentSubtreeSum(tree);
  check(6, result !== null && result === 0, "zero sums from two branches | Expected: 0, Got: " + result);

  let chain = null;
  for (let i = 0; i < 5000; i++) {
    chain = new Node(1, chain, null);
  }
  counts = subtreeSumCounts(chain);
  check(7, counts.size === 5000 && counts.get(5000) === 1,
    "5000-deep chain without recursion | distinct sums: " + counts.size);

  const rng = new Random(19);
  let bad = 0;
  for (let round = 0; round < 300; round++) {
    const root = randomTree(rng, 5);
    if (!mapsEqual(subtreeSumCounts(root), subtreeSumCountsBruteForce(root))) {
      bad++;
    }
  }
  check(8, bad === 0, "300 seeded random trees match the O(n^2) oracle | Bad: " + bad);

  // Extra: values near the int limits must not overflow the sums.
  const extreme = new Node(INT_MAX, new Node(INT_MAX), new Node(INT_MAX));
  const extremeCounts = subtreeSumCounts(extreme);
  check(9, extremeCounts.get(INT_MAX) === 2 && extremeCounts.get(3 * INT_MAX) === 1,
    "sums beyond the int range are kept exactly | Got: " + showMap(extremeCounts));

  if (failures > 0) process.exitCode = 1;
}

runTests();
