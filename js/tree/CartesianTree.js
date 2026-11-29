/*
 * This problem was asked by Netflix.
 *
 * A Cartesian tree with sequence S is a binary tree defined by the following
 * two properties:
 *
 * - It is heap-ordered, so that each parent value is strictly less than that
 *   of its children.
 * - An in-order traversal of the tree produces nodes with values that
 *   correspond exactly to S.
 *
 * For example, given the sequence [3, 2, 6, 1, 9], the resulting Cartesian
 * tree would be:
 *
 *       1
 *     /   \
 *   2       9
 *  / \
 * 3   6
 *
 * Given a sequence S, construct the corresponding Cartesian tree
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

class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/**
 * Builds the tree in one left-to-right pass with a stack holding the "right spine" of the tree built so far
 * (the path from the root going right), whose values increase from bottom to top. For each new value v:
 * - pop every spine node larger than v. The last one popped (the one highest in the tree) becomes v's LEFT
 *   child: it and its whole subtree come before v in the sequence and are larger than v;
 * - v becomes the RIGHT child of the node now on top of the stack, if any (that node is smaller than v and
 *   nothing between them is);
 * - push v.
 * The bottom of the stack at the end is the root. Every element is pushed and popped at most once, so this is
 * O(n), against O(n log n) or worse for repeatedly splitting at the minimum. No recursion is used, so even a
 * sorted input (a tree as deep as it is long) is fine.
 *
 * Values must be distinct: "strictly less than its children" cannot be satisfied if the minimum of some part
 * appears twice (one copy would have to be a descendant of the other), so duplicates throw
 * RangeError. An empty sequence gives null.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function buildCartesianTree(sequence) {
  const distinct = new Set(sequence);
  if (distinct.size !== sequence.length) {
    throw new RangeError("a Cartesian tree with strict heap order needs distinct values");
  }
  // The stack is a list so the bottom (the root) stays reachable at the end.
  const stack = [];
  for (const value of sequence) {
    const node = new TreeNode(value);
    let lastPopped = null;
    while (stack.length > 0 && stack[stack.length - 1].val > value) {
      lastPopped = stack.pop();
    }
    node.left = lastPopped;
    if (stack.length > 0) {
      stack[stack.length - 1].right = node;
    }
    stack.push(node);
  }
  return stack.length === 0 ? null : stack[0];
}

/**
 * Independent oracle: the definition itself. The minimum is the root; what lies before it forms the left
 * subtree, what lies after it the right one.
 */
function buildBySplitting(sequence) {
  return split(sequence, 0, sequence.length);
}

function split(sequence, from, to) {
  if (from >= to) {
    return null;
  }
  let position = from;
  for (let i = from + 1; i < to; i++) {
    if (sequence[i] < sequence[position]) {
      position = i;
    }
  }
  return new TreeNode(sequence[position], split(sequence, from, position), split(sequence, position + 1, to));
}

/** Nested tuple (value, left, right) of the tree as a string; recursive, for small trees. */
function shape(node) {
  return node === null ? "None" : `(${node.val}, ${shape(node.left)}, ${shape(node.right)})`;
}

/** Iterative in-order traversal (safe for very deep trees). */
function inOrder(root) {
  const values = [];
  const stack = [];
  let node = root;
  while (stack.length > 0 || node !== null) {
    while (node !== null) {
      stack.push(node);
      node = node.left;
    }
    node = stack.pop();
    values.push(node.val);
    node = node.right;
  }
  return values;
}

/** Iterative check that every parent is strictly less than its children. */
function isHeapOrdered(root) {
  const stack = [];
  if (root !== null) {
    stack.push(root);
  }
  while (stack.length > 0) {
    const node = stack.pop();
    for (const child of [node.left, node.right]) {
      if (child !== null) {
        if (!(node.val < child.val)) {
          return false;
        }
        stack.push(child);
      }
    }
  }
  return true;
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function arraysEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function range(from, to, step) {
  const count = Math.max(0, Math.trunc((to - from + step - (step > 0 ? 1 : -1)) / step));
  const result = new Array(count);
  for (let i = 0; i < count; i++) {
    result[i] = from + i * step;
  }
  return result;
}

function runTests() {
  const tree = buildCartesianTree([3, 2, 6, 1, 9]);
  const expected = "(1, (2, (3, None, None), (6, None, None)), (9, None, None))";
  check(1, shape(tree) === expected, `prompt example | Expected: ${expected}, Got: ${shape(tree)}`);

  check(2, buildCartesianTree([]) === null, "empty sequence gives no tree");
  check(3, shape(buildCartesianTree([7])) === "(7, None, None)", "one element");

  let result = shape(buildCartesianTree([1, 2, 3]));
  check(4, result === "(1, None, (2, None, (3, None, None)))",
    `an increasing sequence leans right | Got: ${result}`);

  result = shape(buildCartesianTree([3, 2, 1]));
  check(5, result === "(1, (2, (3, None, None), None), None)",
    `a decreasing sequence leans left | Got: ${result}`);

  result = shape(buildCartesianTree([2, 1, 3]));
  check(6, result === "(1, (2, None, None), (3, None, None))", "a valley: the minimum is the root");

  const errors = [];
  for (const dup of [[1, 1], [3, 2, 3], [5, 4, 5, 4]]) {
    try {
      buildCartesianTree(dup);
      errors.push(`[${dup.join(", ")}]`);
    } catch (e) {
      if (!(e instanceof RangeError)) {
        errors.push(`[${dup.join(", ")}]`);
      }
    }
  }
  check(7, errors.length === 0, `duplicate values raise RangeError | Accepted: [${errors.join(", ")}]`);

  const rng = new Random(137);
  const bad = [];
  for (let round = 0; round < 1000; round++) {
    const pool = [];
    for (let v = -30; v < 60; v++) {
      pool.push(v);
    }
    shuffle(pool, rng);
    const values = pool.slice(0, rng.nextInt(15));
    const built = buildCartesianTree(values);
    if (shape(built) !== shape(buildBySplitting(values)) || !arraysEqual(inOrder(built), values)
      || !isHeapOrdered(built)) {
      bad.push(`[${values.join(", ")}]`);
    }
  }
  check(8, bad.length === 0, `1000 seeded random sequences: same tree as splitting at the minimum, in-order equals the input, heap-ordered | Bad: [${bad.slice(0, 1).join(", ")}]`);

  const n = 100000;
  const ascendingInput = range(0, n, 1);
  const descendingInput = range(n, 0, -1);
  const ascending = buildCartesianTree(ascendingInput);
  const descending = buildCartesianTree(descendingInput);
  const ok = arraysEqual(inOrder(ascending), ascendingInput) && isHeapOrdered(ascending)
    && arraysEqual(inOrder(descending), descendingInput) && isHeapOrdered(descending);
  check(9, ok, "100000 sorted values give trees 100000 deep, built (and checked) without recursion");

  const chosen = new Set(); // Set keeps insertion order, like LinkedHashSet
  while (chosen.size < 200000) {
    chosen.add(rng.nextInt(10000000));
  }
  const big = Array.from(chosen);
  const built = buildCartesianTree(big);
  check(10, arraysEqual(inOrder(built), big) && isHeapOrdered(built),
    "200000 random values in a single linear pass");

  if (failures > 0) process.exitCode = 1;
}

runTests();
