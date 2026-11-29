/*
 * This problem was asked by Uber.
 *
 * Given a tree where each edge has a weight, compute the length of the
 * longest path in the tree.
 *
 * For example, given the following tree:
 *
 *    a
 *   /|\
 *  b c d
 *     / \
 *    e   f
 *   / \
 *  g   h
 *
 * and the weights: a-b: 3, a-c: 5, a-d: 8, d-e: 2, d-f: 4, e-g: 1, e-h: 1,
 * the longest path would be c -> a -> d -> f, with a length of 17.
 *
 * The path does not have to pass through the root, and each node can have
 * any amount of children
 *
 * (Unlike `MaxPathSumTwoNodes.js`, this tree is n-ary and the weights
 * sit on the edges, not the nodes.)
 */

"use strict";

/** An n-ary tree node; each child hangs off an edge with a weight. */
class Node {
  constructor(name) {
    this.name = name;
    this.children = []; // (child node, edge weight) pairs
  }

  add(child, weight) {
    this.children.push(new Edge(child, weight));
    return this;
  }
}

/** A weighted edge to a child node. */
class Edge {
  constructor(child, weight) {
    this.child = child;
    this.weight = weight;
  }
}

/** A (parent, child, weight) triple used by build. */
class EdgeSpec {
  constructor(parent, child, weight) {
    this.parent = parent;
    this.child = child;
    this.weight = weight;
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

/**
 * The longest path in a tree bends at exactly one "top" node, where it joins the two deepest branches hanging
 * below that node. So for each node, compute the longest downward path from it, and consider
 * (largest branch + second-largest branch) as a candidate for the global answer, where a branch's length is its
 * edge weight plus the child's own longest downward path. The best candidate over all nodes is the answer.
 *
 * Edge weights must be non-negative (with negative weights the longest path may be a single node, which this
 * does not model); a negative weight throws RangeError. An empty tree (null) or a single
 * node has length 0. Iterative post-order, so deep trees don't overflow the stack. Lengths are summed with
 * addExact, so an unsafe result throws RangeError instead of losing precision.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function longestPath(root) {
  if (root === null) {
    return 0;
  }

  const down = new Map(); // node -> longest downward path starting at it (identity keyed)
  let best = 0;
  const order = [];
  const stack = [root];
  while (stack.length > 0) {
    const node = stack.pop();
    order.push(node);
    for (const edge of node.children) {
      if (edge.weight < 0) {
        throw new RangeError("edge weights must be non-negative");
      }
      stack.push(edge.child);
    }
  }

  for (let i = order.length - 1; i >= 0; i--) { // children are processed before parents
    const node = order[i];
    let largest = 0;
    let second = 0;
    for (const edge of node.children) {
      const branch = addExact(edge.weight, down.get(edge.child));
      if (branch > largest) {
        second = largest;
        largest = branch;
      } else if (branch > second) {
        second = branch;
      }
    }
    down.set(node, largest);
    best = Math.max(best, addExact(largest, second));
  }
  return best;
}

/** Builds a tree from (parent, child, weight) triples. */
function build(edges, rootName) {
  const nodes = new Map();
  nodes.set(rootName, new Node(rootName));
  for (const edge of edges) {
    if (!nodes.has(edge.child)) {
      nodes.set(edge.child, new Node(edge.child));
    }
    nodes.get(edge.parent).add(nodes.get(edge.child), edge.weight);
  }
  return nodes.get(rootName);
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

function e(parent, child, weight) {
  return new EdgeSpec(parent, child, weight);
}

function runTests() {
  const promptEdges = [e("a", "b", 3), e("a", "c", 5), e("a", "d", 8), e("d", "e", 2),
    e("d", "f", 4), e("e", "g", 1), e("e", "h", 1)];
  let result = longestPath(build(promptEdges, "a"));
  check(1, result === 17, "prompt example (c -> a -> d -> f) | Expected: 17, Got: " + result);

  result = longestPath(build([e("a", "b", 6)], "a"));
  check(2, result === 6, "single edge | Expected: 6, Got: " + result);

  check(3, longestPath(new Node("x")) === 0, "single node | Expected: 0");
  check(4, longestPath(null) === 0, "empty tree | Expected: 0");

  // The best path bends at a deep node and never touches the root: p and q hang below y with heavy edges,
  // while the root's own branches are tiny.
  const deepEdges = [e("r", "x", 1), e("x", "y", 1), e("y", "p", 10), e("y", "q", 10), e("r", "z", 1)];
  result = longestPath(build(deepEdges, "r"));
  check(5, result === 20, "path that bends below the root (p-y-q) | Expected: 20, Got: " + result);

  // A plain chain: the whole chain is the path.
  const chain = [e("a", "b", 2), e("b", "c", 3), e("c", "d", 4)];
  result = longestPath(build(chain, "a"));
  check(6, result === 9, "chain | Expected: 9, Got: " + result);

  // A star: the two heaviest spokes win.
  const star = [e("hub", "s1", 4), e("hub", "s2", 9), e("hub", "s3", 7), e("hub", "s4", 1)];
  result = longestPath(build(star, "hub"));
  check(7, result === 16, "star graph: two heaviest spokes | Expected: 16, Got: " + result);

  check(8, throwsError(() => longestPath(build([e("a", "b", -1)], "a")), RangeError),
    "negative weight raises RangeError");

  // Deep tree (10,000-node chain) must not overflow the stack.
  const longChain = [];
  for (let i = 0; i < 10000; i++) {
    longChain.push(e(String(i), String(i + 1), 1));
  }
  result = longestPath(build(longChain, "0"));
  check(9, result === 10000, "10,000-edge chain works without recursion | Expected: 10000, Got: " + result);

  if (failures > 0) process.exitCode = 1;
}

runTests();
