/*
 * This problem was asked by Adobe.
 *
 * You are given a tree with an even number of nodes. Consider each connection
 * between a parent and child node to be an "edge". You would like to remove
 * some of these edges, such that the disconnected subtrees that remain each
 * have an even number of nodes.
 *
 * For example, suppose your input was the following tree:
 *
 *    1
 *   / \
 *  2   3
 *     / \
 *    4   5
 *  / | \
 * 6  7  8
 *
 * In this case, removing the edge (3, 4) satisfies our requirement.
 *
 * Write a function that returns the maximum number of edges you can remove
 * while still satisfying this requirement.
 */

"use strict";

/** Tree node with any number of children (the prompt's node 4 has three). */
class Node {
  constructor(val, children = []) {
    this.val = val;
    this.children = [...children];
  }
}

/**
 * Removing the edge between a node and its parent cuts off that node's entire subtree, so the piece is even
 * exactly when the subtree size is even. The remaining part is then even too (the total is even), and the
 * argument repeats inside each piece. So an edge may be removed exactly when the subtree below it has an even
 * number of nodes, and ALL such edges can be removed together: every piece left is the subtree of an "even"
 * node minus the subtrees of the even nodes beneath it, which is even minus even. The answer is therefore the
 * number of non-root nodes with an even subtree size.
 *
 * Subtree sizes come from one iterative post-order pass. Throws RangeError if the
 * tree has an odd number of nodes (no valid removal exists at all). An empty tree (null) has 0 removable
 * edges.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function maxRemovableEdges(root) {
  if (root === null) {
    return 0;
  }
  const order = [];
  const stack = [root];
  while (stack.length > 0) {
    const node = stack.pop();
    order.push(node);
    for (const child of node.children) {
      stack.push(child);
    }
  }
  const size = new Map(); // identity-keyed: node -> subtree size
  for (let i = order.length - 1; i >= 0; i--) { // children before parents
    const node = order[i];
    let total = 1;
    for (const child of node.children) {
      total += size.get(child);
    }
    size.set(node, total);
  }
  if (size.get(root) % 2 !== 0) {
    throw new RangeError("the tree must have an even number of nodes");
  }
  let count = 0;
  for (const node of order) {
    if (node !== root && size.get(node) % 2 === 0) {
      count++;
    }
  }
  return count;
}

/**
 * Independent oracle for small trees: try every subset of edges to remove and keep the biggest one for which
 * every remaining piece has an even number of nodes.
 */
function maxRemovableEdgesBySubsets(root) {
  const nodes = [];
  const edges = [];
  const stack = [];
  if (root !== null) {
    stack.push(root);
  }
  while (stack.length > 0) {
    const node = stack.pop();
    nodes.push(node);
    for (const child of node.children) {
      edges.push([node, child]);
      stack.push(child);
    }
  }
  if (nodes.length % 2 !== 0) {
    throw new RangeError("odd");
  }
  const index = new Map();
  for (let i = 0; i < nodes.length; i++) {
    index.set(nodes[i], i);
  }
  let best = 0;
  const total = 2 ** edges.length;
  for (let mask = 0; mask < total; mask++) {
    const parent = Array.from({ length: nodes.length }, (_, i) => i);
    for (let i = 0; i < edges.length; i++) {
      if (((mask >> i) & 1) === 0) { // edge kept
        parent[find(parent, index.get(edges[i][0]))] = find(parent, index.get(edges[i][1]));
      }
    }
    const pieces = new Array(nodes.length).fill(0);
    for (let i = 0; i < nodes.length; i++) {
      pieces[find(parent, i)]++;
    }
    let allEven = true;
    for (const count of pieces) {
      if (count % 2 !== 0) {
        allEven = false;
        break;
      }
    }
    if (allEven) {
      best = Math.max(best, bitCount(mask));
    }
  }
  return best;
}

function bitCount(x) {
  let count = 0;
  while (x !== 0) {
    count += x & 1;
    x >>>= 1;
  }
  return count;
}

function find(parent, x) {
  let current = x;
  while (parent[current] !== current) {
    parent[current] = parent[parent[current]];
    current = parent[current];
  }
  return current;
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

function show(list) {
  return "[" + list.join(", ") + "]";
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

function randomTree(rng, size) {
  const nodes = [new Node(0)];
  for (let value = 1; value < size; value++) {
    const child = new Node(value);
    nodes[rng.nextInt(nodes.length)].children.push(child);
    nodes.push(child);
  }
  return nodes[0];
}

function runTests() {
  const n6 = new Node(6);
  const n7 = new Node(7);
  const n8 = new Node(8);
  const n4 = new Node(4, [n6, n7, n8]);
  const n5 = new Node(5);
  const n2 = new Node(2);
  const n3 = new Node(3, [n4, n5]);
  const root = new Node(1, [n2, n3]);
  const result = maxRemovableEdges(root);
  check(1, result === 2 && maxRemovableEdgesBySubsets(root) === 2,
    "prompt tree: the edges (3, 4) AND (1, 3) can both go (the prompt only mentions the first) | Expected: 2, Got: "
    + result);

  check(2, maxRemovableEdges(new Node(1, [new Node(2)])) === 0,
    "two nodes: the single edge would leave two odd pieces");
  check(3, maxRemovableEdges(null) === 0, "empty tree");

  const path = new Node(1, [new Node(2, [new Node(3, [new Node(4)])])]);
  check(4, maxRemovableEdges(path) === 1 && maxRemovableEdgesBySubsets(path) === 1,
    "a path of four: cut it in the middle");

  const leaves = [];
  for (let i = 1; i <= 5; i++) {
    leaves.push(new Node(i));
  }
  const star = new Node(0, leaves);
  check(5, maxRemovableEdges(star) === 0, "a star with five leaves (6 nodes): no edge leaves two even pieces");

  const rejected = throwsError(() => maxRemovableEdges(new Node(1, [new Node(2), new Node(3)])), RangeError);
  check(6, rejected, "an odd number of nodes throws RangeError");

  const rng = new Random(151);
  const sizes = [2, 4, 6, 8, 10];
  const bad = [];
  let positive = 0;
  for (let round = 0; round < 300; round++) {
    const tree = randomTree(rng, sizes[rng.nextInt(sizes.length)]);
    const got = maxRemovableEdges(tree);
    if (got > 0) {
      positive++;
    }
    if (got !== maxRemovableEdgesBySubsets(tree)) {
      bad.push(got);
    }
  }
  check(7, bad.length === 0 && positive > 100,
    "300 seeded random trees of 2-10 nodes match trying every subset of edges (" + positive
    + " allow at least one removal) | Bad: " + show(bad.slice(0, 3)));

  const deep = new Node(0);
  let walker = deep;
  for (let value = 1; value < 100000; value++) {
    const next = new Node(value);
    walker.children.push(next);
    walker = next;
  }
  const deepResult = maxRemovableEdges(deep);
  check(8, deepResult === 49999, "a 100000-node chain (no recursion): every second edge, 49999 of them | Got: "
    + deepResult);

  if (failures > 0) process.exitCode = 1;
}

runTests();
