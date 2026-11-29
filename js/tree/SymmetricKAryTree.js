/*
 * This problem was asked by Amazon.
 *
 * A tree is symmetric if its data and shape remain unchanged when it is
 * reflected about the root node. The following tree is an example:
 *
 *         4
 *       / | \
 *     3   5   3
 *   /           \
 * 9              9
 *
 * Given a k-ary tree, determine whether it is symmetric
 */

"use strict";

/** A k-ary tree node: a value and an ordered list of children. */
class Node {
  constructor(val, children = null) {
    this.val = val;
    this.children = children !== null ? children : [];
  }
}

/**
 * Reflecting a tree reverses the order of every node's children, at every level. The tree is symmetric when
 * that reflection gives back an equal tree, which means: the first child's subtree mirrors the last child's,
 * the second mirrors the second-to-last, and so on (a middle child must mirror itself). Walk matching pairs of
 * nodes with a stack: a pair must have the same value and the same number of children, and then child i of one
 * pairs with child (m - 1 - i) of the other. The root is paired with itself.
 *
 * A node's children are an ordered list, so a lone child has no left or right side; the prompt's picture
 * (one 9 on the left of one 3 and one on the right of the other) is therefore a symmetric tree. An empty tree
 * (null) is symmetric.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n) worst case for the stack
 */
function isSymmetric(root) {
  if (root === null) {
    return true;
  }

  const stack = [[root, root]];
  while (stack.length > 0) {
    const [a, b] = stack.pop();
    if (a.val !== b.val || a.children.length !== b.children.length) {
      return false;
    }
    const count = a.children.length;
    for (let i = 0; i < count; i++) {
      stack.push([a.children[i], b.children[count - 1 - i]]);
    }
  }
  return true;
}

/** Independent oracle: the reflected tree as a string, value(children reflected in reverse order). */
function mirrorShape(node) {
  if (node === null) {
    return "None";
  }
  let sb = `(${node.val}, (`;
  for (let i = node.children.length - 1; i >= 0; i--) {
    sb += mirrorShape(node.children[i]) + ",";
  }
  return sb + "))";
}

function plainShape(node) {
  if (node === null) {
    return "None";
  }
  let sb = `(${node.val}, (`;
  for (const child of node.children) {
    sb += plainShape(child) + ",";
  }
  return sb + "))";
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

function n(val, ...kids) {
  return new Node(val, [...kids]);
}

function reflect(node) {
  const kids = [];
  for (let i = node.children.length - 1; i >= 0; i--) {
    kids.push(reflect(node.children[i]));
  }
  return new Node(node.val, kids);
}

function randomTree(rng, depth, symmetric) {
  const count = depth > 0 ? rng.nextInt(4) : 0;
  let kids = [];
  for (let i = 0; i < count; i++) {
    kids.push(randomTree(rng, depth - 1, false));
  }
  if (symmetric && kids.length > 0) {
    const half = kids.slice(0, Math.floor(kids.length / 2));
    const combined = [...half];
    if (kids.length % 2 === 1) {
      combined.push(new Node(rng.nextInt(3), []));
    }
    for (let i = half.length - 1; i >= 0; i--) {
      combined.push(reflect(half[i]));
    }
    kids = combined;
  }
  return new Node(rng.nextInt(3), kids);
}

function runTests() {
  const promptTree = n(4, n(3, n(9)), n(5), n(3, n(9)));
  check(1, isSymmetric(promptTree), "prompt example | Expected: true");

  check(2, isSymmetric(null) && isSymmetric(n(1)), "empty tree and a single node");

  const differentValue = n(4, n(3, n(9)), n(5), n(3, n(8)));
  check(3, !isSymmetric(differentValue), "mirrored positions hold different data | Expected: false");

  const differentShape = n(4, n(3, n(9)), n(5), n(3));
  check(4, !isSymmetric(differentShape), "mirrored nodes have different shapes | Expected: false");

  let ok = isSymmetric(n(4, n(3), n(5, n(1), n(1)), n(3))) && !isSymmetric(n(4, n(3), n(5, n(1), n(2)), n(3)));
  check(5, ok, "the middle child must itself be symmetric (5[1,1] yes, 5[1,2] no)");

  check(6, !isSymmetric(n(1, n(2), n(3))), "children 2 and 3 do not mirror each other | Expected: false");
  check(7, isSymmetric(n(1, n(2), n(2), n(2), n(2))), "four equal children | Expected: true");

  const chain = n(0);
  let node = chain;
  for (let i = 1; i < 5000; i++) {
    const child = n(i);
    node.children.push(child);
    node = child;
  }
  check(8, isSymmetric(chain), "a 5000-deep chain of single children needs no recursion");

  const rng = new Random(56);
  const bad = [];
  const outcomes = new Set();
  for (let round = 0; round < 400; round++) {
    const tree = randomTree(rng, 3, rng.nextDouble() < 0.5);
    const result = isSymmetric(tree);
    outcomes.add(result);
    if (result !== (mirrorShape(tree) === plainShape(tree))) {
      bad.push(plainShape(tree));
    }
  }
  ok = bad.length === 0 && outcomes.size === 2;
  check(
    9,
    ok,
    `400 seeded random trees equal the compare-with-reflected-copy oracle (both outcomes occur) | Bad: [${bad.slice(0, 1).join(", ")}]`
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
