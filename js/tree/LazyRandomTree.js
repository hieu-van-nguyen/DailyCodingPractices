/*
 * This problem was asked by Jane Street.
 *
 * Generate a finite, but an arbitrarily large binary tree quickly in O(1).
 *
 * That is, generate() should return a tree whose size is unbounded but
 * finite.
 */

"use strict";

/**
 * A node that knows only its remaining height and creates its children the first time they are accessed.
 * Nothing below a node exists until someone walks there, which is what lets generate() return in O(1)
 * regardless of how large the tree is going to be.
 */
class LazyNode {
  static _created = 0; // how many nodes have actually been materialized

  constructor(height) {
    LazyNode._created++;
    this._height = height;
    this._left = null;
    this._right = null;
  }

  /** Number of nodes materialized so far (the Python class attribute LazyNode.created). */
  static created() {
    return LazyNode._created;
  }

  static resetCreated() {
    LazyNode._created = 0;
  }

  height() {
    return this._height;
  }

  /** The left child (created and cached on first access), or null for a height-0 leaf. */
  left() {
    if (this._height > 0 && this._left === null) {
      this._left = new LazyNode(this._height - 1);
    }
    return this._left;
  }

  /** The right child (created and cached on first access), or null for a height-0 leaf. */
  right() {
    if (this._height > 0 && this._right === null) {
      this._right = new LazyNode(this._height - 1);
    }
    return this._right;
  }
}

/**
 * Chooses the tree's height by counting consecutive heads from a fair coin, then returns only the root; the
 * tree is a complete binary tree of that height whose nodes are built on demand.
 *
 * Every outcome is a finite integer height, so every tree returned is finite (size 2^(height + 1) - 1),
 * yet no height is impossible, so the size is unbounded. The number of coin flips is geometric, so the
 * expected setup cost is O(1) and independent of the tree's size.
 *
 * Note: the expected size of the tree is infinite (a heavy tail), so fully traversing a tree from
 * the default coin is not safe in general; tests inject a seeded coin.
 *
 * coin is a zero-argument function returning true for heads (defaults to a fair Math.random() coin).
 *
 * Time Complexity: O(1) expected, independent of the tree's size
 * Space Complexity: O(1) until nodes are accessed
 */
function generate(coin = () => Math.random() < 0.5) {
  let height = 0;
  while (coin()) {
    height++;
  }
  return new LazyNode(height);
}

/**
 * Counts the nodes of a (small enough) tree with an explicit stack, materializing them as it goes.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h)
 */
function countNodes(root) {
  let count = 0;
  const stack = [root];
  while (stack.length > 0) {
    const node = stack.pop();
    count++;
    const left = node.left();
    if (left !== null) {
      stack.push(left);
    }
    const right = node.right();
    if (right !== null) {
      stack.push(right);
    }
  }
  return count;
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

/** A scripted coin; like Python's next(iterator) it fails once the flips run out. */
function coinFrom(flips) {
  let position = 0;
  return () => {
    if (position >= flips.length) {
      throw new Error("coin script exhausted"); // NoSuchElementException
    }
    return flips[position++];
  };
}

function runTests() {
  // Height 3: three heads, then a tail.
  LazyNode.resetCreated();
  const root = generate(coinFrom([true, true, true, false]));
  check(1, LazyNode.created() === 1,
    `generate() materializes only the root | Expected: 1, Got: ${LazyNode.created()}`);

  const left = root.left();
  const sameAgain = root.left();
  check(2, LazyNode.created() === 2 && left === sameAgain,
    `children appear on first access and are cached | Expected: created=2, Got: ${LazyNode.created()}`);

  const total = countNodes(root);
  check(3, total === 15 && LazyNode.created() === 15,
    `full traversal of a height-3 tree | Expected: 15 nodes, Got: ${total} (created ${LazyNode.created()})`);

  LazyNode.resetCreated();
  const leaf = generate(coinFrom([false]));
  check(4, leaf.left() === null && leaf.right() === null && countNodes(leaf) === 1,
    "height 0 gives a single leaf");

  // Arbitrarily large: 1000 heads in a row still returns instantly with one node, and the tree is exactly
  // 1000 levels deep when walked.
  LazyNode.resetCreated();
  const flips = new Array(1001).fill(false);
  flips.fill(true, 0, 1000);
  const deep = generate(coinFrom(flips));
  const createdAtStart = LazyNode.created();
  let depth = 0;
  let node = deep;
  while (node.left() !== null) {
    node = node.left();
    depth++;
  }
  check(5, createdAtStart === 1 && depth === 1000 && LazyNode.created() === 1001,
    `height-1000 tree is lazy but finite | Expected: start=1, depth=1000, Got: start=${createdAtStart}, depth=${depth}`);

  // Live generator path with a seeded coin (deterministic, bounded): every tree must be finite and complete,
  // i.e. size + 1 is a power of two.
  const rng = new SeededRandom(7);
  let allComplete = true;
  const sizes = new Set();
  for (let i = 0; i < 50; i++) {
    const size = countNodes(generate(() => rng.nextDouble() < 0.5));
    sizes.add(size);
    allComplete = allComplete && ((BigInt(size) + 1n) & BigInt(size)) === 0n;
  }
  const sortedSizes = [...sizes].sort((a, b) => a - b);
  check(6, allComplete, `50 seeded trees are all finite complete trees | sizes: [${sortedSizes.join(", ")}]`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
