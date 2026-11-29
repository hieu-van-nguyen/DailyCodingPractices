/*
 * This problem was asked by Morgan Stanley.
 *
 * In Ancient Greece, it was common to write text with the first line going
 * left to right, the second line going right to left, and continuing to go
 * back and forth. This style was called "boustrophedon".
 *
 * Given a binary tree, write an algorithm to print the nodes in
 * boustrophedon order.
 *
 * For example, given the following tree:
 *
 *        1
 *     /     \
 *   2         3
 *  / \       / \
 * 4   5     6   7
 *
 * You should return [1, 3, 2, 4, 5, 6, 7]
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

class Node {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/**
 * Level-order traversal in which every second level is read backwards. Process one whole level at a time
 * from a queue, collecting its values left to right; reverse that level's list when the level number is odd
 * (the first level, number 0, goes left to right; the next goes right to left; and so on). The levels are
 * concatenated into one list. An empty tree gives an empty list.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(w) for the widest level w, plus the output
 */
function boustrophedon(root) {
  const order = [];
  if (root === null) {
    return order;
  }

  let current = [root];
  let level = 0;
  while (current.length > 0) {
    const values = [];
    const next = [];
    for (const node of current) {
      values.push(node.val);
      if (node.left !== null) {
        next.push(node.left);
      }
      if (node.right !== null) {
        next.push(node.right);
      }
    }
    if (level % 2 === 1) {
      values.reverse();
    }
    for (const v of values) {
      order.push(v);
    }
    current = next;
    level++;
  }
  return order;
}

function walk(node, depth, levels) {
  if (node === null) {
    return;
  }
  if (!levels.has(depth)) {
    levels.set(depth, []);
  }
  levels.get(depth).push(node.val);
  walk(node.left, depth + 1, levels);
  walk(node.right, depth + 1, levels);
}

/** Independent oracle: a depth-first walk groups values by depth; odd depths are reversed. */
function boustrophedonByDepth(root) {
  const levels = new Map();
  walk(root, 0, levels);
  const result = [];
  const depths = Array.from(levels.keys()).sort((a, b) => a - b);
  for (const depth of depths) {
    const values = levels.get(depth).slice();
    if (depth % 2 === 1) {
      values.reverse();
    }
    for (const v of values) {
      result.push(v);
    }
  }
  return result;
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

let nextLabel = 0;

function randomTree(rng, depth) {
  if (depth === 0 || rng.nextDouble() < 0.25) {
    return null;
  }
  const label = nextLabel++;
  const left = randomTree(rng, depth - 1);
  const right = randomTree(rng, depth - 1);
  return new Node(label, left, right);
}

function runTests() {
  const tree = new Node(1, new Node(2, new Node(4), new Node(5)), new Node(3, new Node(6), new Node(7)));
  let result = boustrophedon(tree);
  check(1, arraysEqual(result, [1, 3, 2, 4, 5, 6, 7]),
    `prompt example | Expected: [1, 3, 2, 4, 5, 6, 7], Got: ${JSON.stringify(result)}`);

  check(2, boustrophedon(null).length === 0, "empty tree");
  check(3, arraysEqual(boustrophedon(new Node(9)), [9]), "single node");

  // Four levels: level 3 is odd, so it is reversed again.
  const perfect = new Node(1,
    new Node(2, new Node(4, new Node(8), new Node(9)), new Node(5, new Node(10), new Node(11))),
    new Node(3, new Node(6, new Node(12), new Node(13)), new Node(7, new Node(14), new Node(15))));
  result = boustrophedon(perfect);
  const expected = [1, 3, 2, 4, 5, 6, 7, 15, 14, 13, 12, 11, 10, 9, 8];
  check(4, arraysEqual(result, expected),
    `four levels: left-to-right, right-to-left, left-to-right, right-to-left | Got: ${JSON.stringify(result)}`);

  const leftChain = new Node(1, new Node(2, new Node(3, new Node(4), null), null), null);
  const rightChain = new Node(1, null, new Node(2, null, new Node(3)));
  const ok = arraysEqual(boustrophedon(leftChain), [1, 2, 3, 4]) && arraysEqual(boustrophedon(rightChain), [1, 2, 3]);
  check(5, ok, "chains have one node per level, so the order is unchanged");

  const uneven = new Node(1, new Node(2, null, new Node(5)), new Node(3, new Node(6), null));
  result = boustrophedon(uneven);
  check(6, arraysEqual(result, [1, 3, 2, 5, 6]),
    `missing children are skipped, levels stay aligned | Got: ${JSON.stringify(result)}`);

  const rng = new Random(77);
  let bad = 0;
  for (let round = 0; round < 400; round++) {
    const t = randomTree(rng, 6);
    if (!arraysEqual(boustrophedon(t), boustrophedonByDepth(t))) {
      bad++;
    }
  }
  check(7, bad === 0, `400 seeded random trees match the depth-grouped oracle | Bad: ${bad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
