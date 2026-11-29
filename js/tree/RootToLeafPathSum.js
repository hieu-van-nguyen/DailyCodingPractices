/*
 * This problem was asked by Uber.
 *
 * Given a binary tree and an integer k, return whether there exists a root-to-leaf path that sums up to k.
 *
 * For example, given k = 18 and the following binary tree:
 *
 * ```
 *     8
 *    / \
 *   4   13
 *  / \   \
 * 2   6   19
 * ```
 *
 * Return True since the path 8 -> 4 -> 6 sums to 18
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
 * Depth-first search carrying the sum of the path so far (iteratively, so a very deep tree cannot overflow the
 * stack). The sum is only tested at a LEAF, a node with no children, because the path must run all the way
 * from the root down to a leaf: for [8, 4] with k = 12, 8 -> 4 is a path to the node 4, but 4 is not a leaf if
 * it has children. Values may be negative, so a partial sum above k proves nothing and nothing is pruned. An
 * empty tree has no paths, so false. Path sums are accumulated in a Number (exact up to 2^53).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h) for height h
 */
function hasPathSum(root, k) {
  if (root === null) {
    return false;
  }
  const stack = [{ node: root, total: root.val }];
  while (stack.length > 0) {
    const { node, total } = stack.pop();
    if (node.left === null && node.right === null) {
      if (total === k) {
        return true;
      }
      continue;
    }
    if (node.left !== null) {
      stack.push({ node: node.left, total: total + node.left.val });
    }
    if (node.right !== null) {
      stack.push({ node: node.right, total: total + node.right.val });
    }
  }
  return false;
}

/** Independent oracle: recursively list the sum of every root-to-leaf path (for shallow trees). */
function leafPathSums(root) {
  const sums = [];
  if (root === null) {
    return sums;
  }
  if (root.left === null && root.right === null) {
    sums.push(root.val);
    return sums;
  }
  for (const child of [root.left, root.right]) {
    for (const s of leafPathSums(child)) {
      sums.push(root.val + s);
    }
  }
  return sums;
}

// --- Test Suite ---

// Seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced.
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

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function randomTree(rng, depth) {
  if (depth === 0 || rng.nextDouble() < 0.2) {
    return null;
  }
  const val = rng.nextInt(15) - 5;
  const left = randomTree(rng, depth - 1);
  const right = randomTree(rng, depth - 1);
  return new Node(val, left, right);
}

function runTests() {
  let tree = new Node(8, new Node(4, new Node(2), new Node(6)), new Node(13, null, new Node(19)));
  const ks = [18, 14, 40, 8, 12, 21, 0, 27];
  const expected = [true, true, true, false, false, false, false, false];
  let allMatch = true;
  let got = "";
  for (let i = 0; i < ks.length; i++) {
    const r = hasPathSum(tree, ks[i]);
    allMatch = allMatch && r === expected[i];
    got += `${ks[i]}=${r} `;
  }
  check(1, hasPathSum(tree, 18), `prompt example: 8 -> 4 -> 6 sums to 18 | Got: ${hasPathSum(tree, 18)}`);
  const sorted = leafPathSums(tree).sort((a, b) => a - b);
  check(
    2,
    allMatch && JSON.stringify(sorted) === JSON.stringify([14, 18, 40]),
    `the root-to-leaf sums are exactly 14, 18, 40; partial paths (8, 12, 21, 27) do not count | Got: ${got}`
  );

  check(3, !hasPathSum(null, 0), "an empty tree has no path");
  check(4, hasPathSum(new Node(5), 5) && !hasPathSum(new Node(5), 4), "a single node is a root-to-leaf path");

  tree = new Node(1, new Node(-2, new Node(1), new Node(3)), new Node(-3, new Node(-2), null));
  check(
    5,
    hasPathSum(tree, -4) && hasPathSum(tree, 2) && !hasPathSum(tree, -1),
    "negative values: 1 + -3 + -2 = -4 and 1 + -2 + 3 = 2 (no pruning on partial sums)"
  );

  const lopsided = new Node(10, new Node(5), null);
  check(
    6,
    hasPathSum(lopsided, 15) && !hasPathSum(lopsided, 10),
    "a node with one child is not a leaf, so 10 alone does not count"
  );

  let testNumber = 6;
  const rng = new Random(194);

  testNumber++;
  let bad = 0;
  let firstBad = "";
  for (let round = 0; round < 1500; round++) {
    const random = randomTree(rng, rng.nextInt(7));
    const sums = new Set(leafPathSums(random));
    for (let k = -20; k < 40; k += 3) {
      if (hasPathSum(random, k) !== sums.has(k)) {
        if (bad === 0) {
          firstBad = `k=${k} sums=[${[...sums].sort((a, b) => a - b).join(", ")}]`;
        }
        bad++;
      }
    }
  }
  check(
    testNumber,
    bad === 0,
    `1500 seeded random trees x 20 targets agree with the set of all path sums | Bad: ${bad} ${firstBad}`
  );

  testNumber++;
  const n = 100000;
  const root = new Node(1);
  let node = root;
  for (let i = 0; i < n - 1; i++) {
    node.left = new Node(1);
    node = node.left;
  }
  check(
    testNumber,
    hasPathSum(root, n) && !hasPathSum(root, n - 1),
    `a chain ${n} nodes deep (no recursion limit)`
  );

  // Extra: sums beyond the int range are handled exactly.
  testNumber++;
  const big = new Node(2147483647, new Node(2147483647), null);
  check(
    testNumber,
    hasPathSum(big, 2 * 2147483647) && !hasPathSum(big, -2),
    "path sums beyond the int range do not wrap around"
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
