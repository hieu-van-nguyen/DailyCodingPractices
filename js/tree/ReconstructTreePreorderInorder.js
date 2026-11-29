/*
 * This problem was asked by Google.
 *
 * Given pre-order and in-order traversals of a binary tree, write a
 * function to reconstruct the tree.
 *
 * For example, given the following preorder traversal:
 *
 * [a, b, d, e, c, f, g]
 *
 * And the following inorder traversal:
 *
 * [d, b, e, a, f, c, g]
 *
 * You should return the following tree:
 *
 *     a
 *    / \
 *   b   c
 *  / \ / \
 * d  e f  g
 */

"use strict";

const { isDeepStrictEqual } = require("node:util");

/** Mirrors java.util.NoSuchElementException. */
class NoSuchElementError extends Error {
  constructor(message) {
    super(message);
    this.name = "NoSuchElementError";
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
 * The first element of preorder is always the current subtree's root. Its position in inorder
 * splits that traversal into the left subtree's in-order sequence (everything before it) and the right
 * subtree's (everything after), and their sizes tell us exactly how to split the remaining preorder
 * slice the same way. A precomputed value -> index map turns each lookup into an O(1) operation instead of a
 * linear scan.
 *
 * Values must be distinct. A value of preorder missing from inorder, or a preorder that runs
 * out before the in-order ranges are exhausted, throws NoSuchElementError (Python's KeyError /
 * StopIteration). Built iteratively with an explicit stack (the recursive formulation's depth equals the tree
 * height, which would overflow JS's stack for 100000-deep trees); the left subtree is built before the right,
 * exactly like the recursion, so the error behaviour is identical.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function buildTree(preorder, inorder) {
  const indexOf = new Map();
  for (let i = 0; i < inorder.length; i++) {
    indexOf.set(inorder[i], i);
  }

  let p = 0;
  // Starts a subtree over inorder[inStart..inEnd]; returns its frame, or null when the range is empty.
  function enter(inStart, inEnd) {
    if (inStart > inEnd) {
      return null;
    }
    if (p >= preorder.length) { // Java: preIter.next() on an exhausted iterator
      throw new NoSuchElementError("preorder ran out before the inorder ranges were exhausted");
    }
    const rootVal = preorder[p++];
    const node = new Node(rootVal);
    const mid = indexOf.get(rootVal);
    if (mid === undefined) {
      throw new NoSuchElementError("value " + rootVal + " is not in the inorder traversal");
    }
    return { node, mid, inStart, inEnd, stage: 0 };
  }

  const rootFrame = enter(0, inorder.length - 1);
  if (rootFrame === null) {
    return null;
  }
  const stack = [rootFrame];
  while (stack.length > 0) {
    const frame = stack[stack.length - 1];
    if (frame.stage === 0) {
      frame.stage = 1;
      const child = enter(frame.inStart, frame.mid - 1);
      if (child !== null) {
        frame.node.left = child.node;
        stack.push(child);
      }
    } else if (frame.stage === 1) {
      frame.stage = 2;
      const child = enter(frame.mid + 1, frame.inEnd);
      if (child !== null) {
        frame.node.right = child.node;
        stack.push(child);
      }
    } else {
      stack.pop();
    }
  }
  return rootFrame.node;
}

function toPreorder(root) {
  const out = [];
  const stack = [];
  if (root !== null) {
    stack.push(root);
  }
  while (stack.length > 0) {
    const node = stack.pop();
    out.push(node.val);
    if (node.right !== null) {
      stack.push(node.right);
    }
    if (node.left !== null) {
      stack.push(node.left);
    }
  }
  return out;
}

function toInorder(root) {
  const out = [];
  const stack = [];
  let node = root;
  while (node !== null || stack.length > 0) {
    while (node !== null) {
      stack.push(node);
      node = node.left;
    }
    node = stack.pop();
    out.push(node.val);
    node = node.right;
  }
  return out;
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

function show(list) {
  return "[" + list.join(", ") + "]";
}

function roundTrips(number, preorder, inorder) {
  const tree = buildTree(preorder, inorder);
  const resultPre = toPreorder(tree);
  const resultIn = toInorder(tree);
  const ok = isDeepStrictEqual(resultPre, preorder) && isDeepStrictEqual(resultIn, inorder);
  check(number, ok, "preorder=" + show(preorder) + ", inorder=" + show(inorder) + " | Rebuilt preorder="
    + show(resultPre) + ", inorder=" + show(resultIn));
  return ok;
}

function runTests() {
  roundTrips(1, ["a", "b", "d", "e", "c", "f", "g"], ["d", "b", "e", "a", "f", "c", "g"]);
  roundTrips(2, [1], [1]);
  roundTrips(3, [], []);
  roundTrips(4, [1, 2, 3], [2, 1, 3]); // balanced 3-node tree
  roundTrips(5, [1, 2, 3], [3, 2, 1]); // entirely left-skewed

  // Extra: the prompt tree has the expected shape.
  const tree = buildTree(["a", "b", "d", "e", "c", "f", "g"], ["d", "b", "e", "a", "f", "c", "g"]);
  check(6, tree.val === "a" && tree.left.val === "b" && tree.right.val === "c"
      && tree.left.left.val === "d" && tree.left.right.val === "e"
      && tree.right.left.val === "f" && tree.right.right.val === "g",
    "prompt tree has the drawn shape");

  // Extra: inconsistent input is reported rather than silently accepted.
  const missing = throwsError(() => buildTree([1, 2], [1, 3]), NoSuchElementError);
  const exhausted = throwsError(() => buildTree([1], [1, 2]), NoSuchElementError);
  check(7, missing && exhausted, "value missing from inorder, or preorder too short -> NoSuchElementError");

  // Extra: a 100000-deep left-skewed tree (the Java version needed a big-stack thread; this port is iterative).
  const n = 100000;
  const pre = [];
  const inn = [];
  for (let i = 0; i < n; i++) {
    pre.push(n - i);
    inn.push(i + 1);
  }
  const deep = buildTree(pre, inn);
  const deepOk = isDeepStrictEqual(toPreorder(deep), pre) && isDeepStrictEqual(toInorder(deep), inn);
  check(8, deepOk, "100000-deep left-skewed tree rebuilds correctly");

  if (failures > 0) process.exitCode = 1;
}

runTests();
