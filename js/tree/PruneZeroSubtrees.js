/*
 * This question was asked by BufferBox.
 *
 * Given a binary tree where all nodes are either 0 or 1, prune the tree so
 * that subtrees containing all 0s are removed.
 *
 * For example, given the following tree:
 *
 *    0
 *   / \
 *  1   0
 *     / \
 *    1   0
 *   / \
 *  0   0
 *
 * should be pruned to:
 *
 *    0
 *   / \
 *  1   0
 *     /
 *    1
 *
 * We do not remove the tree at the root or its left child because it still
 * has a 1 as a descendant.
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
 * Post-order: prune both children first, then a node is removable exactly when it is a 0 and nothing survived
 * beneath it. Returns the (possibly null) new root; a tree that is entirely 0s prunes to null. Mutates the tree
 * in place.
 *
 * Implemented iteratively (JS cannot recurse 100000 deep): collect nodes in pre-order, then process them in
 * reverse, which guarantees every node is handled after both of its children.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n) for the explicit stack / node list (O(h) for the recursive formulation)
 */
function prune(root) {
  if (root === null) {
    return null;
  }

  const order = [];
  const stack = [root];
  while (stack.length > 0) {
    const node = stack.pop();
    order.push(node);
    if (node.left !== null) {
      stack.push(node.left);
    }
    if (node.right !== null) {
      stack.push(node.right);
    }
  }

  const kept = new Set(); // identity-keyed set of nodes that survive
  for (let i = order.length - 1; i >= 0; i--) {
    const node = order[i];
    if (node.left !== null && !kept.has(node.left)) {
      node.left = null;
    }
    if (node.right !== null && !kept.has(node.right)) {
      node.right = null;
    }
    if (!(node.val === 0 && node.left === null && node.right === null)) {
      kept.add(node);
    }
  }
  return kept.has(root) ? root : null;
}

/** Snapshot string "(val,left,right)" with "-" for a missing child, for easy comparison (Python's nested tuple). */
function toTuple(node) {
  if (node === null) {
    return "-";
  }
  return "(" + node.val + "," + toTuple(node.left) + "," + toTuple(node.right) + ")";
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  //     0
  //    / \
  //   1   0
  //      / \
  //     1   0
  //    / \
  //   0   0
  let tree = new Node(0, new Node(1), new Node(0, new Node(1, new Node(0), new Node(0)), new Node(0)));
  let expected = "(0,(1,-,-),(0,(1,-,-),-))";
  let result = toTuple(prune(tree));
  check(1, result === expected, "prompt example | Expected: " + expected + ", Got: " + result);

  let pruned = prune(new Node(0, new Node(0), new Node(0, new Node(0), null)));
  check(2, pruned === null, "all zeros prunes to nothing | Expected: null, Got: " + toTuple(pruned));

  result = toTuple(prune(new Node(1, new Node(1), new Node(1))));
  check(3, result === "(1,(1,-,-),(1,-,-))", "all ones is untouched | Got: " + result);

  pruned = prune(null);
  check(4, pruned === null, "empty tree | Expected: null, Got: " + toTuple(pruned));

  // A 0 with a deep 1 beneath it must be kept all the way down.
  const chain = new Node(0, new Node(0, new Node(0, new Node(1), null), null), null);
  result = toTuple(prune(chain));
  expected = "(0,(0,(0,(1,-,-),-),-),-)";
  check(5, result === expected, "zeros on the path to a deep 1 are kept | Got: " + result);

  // Only the 0-leaf is removed; the root 1 stays.
  result = toTuple(prune(new Node(1, new Node(0), null)));
  check(6, result === "(1,-,-)", "a 1-root loses its 0-leaf | Got: " + result);

  // A single 0 node is itself an all-zero tree.
  check(7, prune(new Node(0)) === null, "single 0 node prunes to null");

  // Extra: the Java version ran its recursion on a big-stack thread; this port is iterative, so 100000-deep chains
  // run directly.
  let deepAllZero = null;
  let deepWithOne = new Node(1);
  for (let i = 0; i < 100000; i++) {
    deepAllZero = new Node(0, deepAllZero, null);
    deepWithOne = new Node(0, null, deepWithOne);
  }
  const keptRoot = prune(deepWithOne);
  let depth = 0;
  for (let node = keptRoot; node !== null; node = node.right) {
    depth++;
  }
  const deepOk = prune(deepAllZero) === null && depth === 100001;
  check(8, deepOk, "100000-deep chains: all zeros vanishes, the chain leading to a 1 is kept intact");

  if (failures > 0) process.exitCode = 1;
}

runTests();
