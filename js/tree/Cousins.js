/*
 * This problem was asked by Yext.
 *
 * Two nodes in a binary tree can be called cousins if they are on the same
 * level of the tree but have different parents. For example, in the
 * following diagram 4 and 6 are cousins.
 *
 *     1
 *    / \
 *   2   3
 *  / \   \
 * 4   5   6
 *
 * Given a binary tree and a particular node, find all cousins of that node.
 */

"use strict";

class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/**
 * Level-order (breadth-first) search that remembers each node's parent. Process the tree one level at a time;
 * when the level containing `target` is reached, its cousins are all the other nodes of that level whose
 * parent is not target's parent. The search stops as soon as that level is complete, so deeper levels are
 * never visited.
 *
 * `target` is a node of the tree, matched by identity (so equal values elsewhere in the tree are not
 * confused with it). Siblings are not cousins, and the root, which has no level-mates, has none. Cousins are
 * returned left to right. Throws RangeError if the node is not in the tree.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(w), w = the widest level
 */
function findCousins(root, target) {
  let level = [];
  let parents = [];
  if (root !== null) {
    level.push(root);
    parents.push(null);
  }
  while (level.length > 0) {
    let targetParent = null;
    let found = false;
    for (let i = 0; i < level.length; i++) {
      if (level[i] === target) {
        found = true;
        targetParent = parents[i];
        break;
      }
    }
    if (found) {
      const cousins = [];
      for (let i = 0; i < level.length; i++) {
        if (level[i] !== target && parents[i] !== targetParent) {
          cousins.push(level[i]);
        }
      }
      return cousins;
    }
    const nextLevel = [];
    const nextParents = [];
    for (const node of level) {
      for (const child of [node.left, node.right]) {
        if (child !== null) {
          nextLevel.push(child);
          nextParents.push(node);
        }
      }
    }
    level = nextLevel;
    parents = nextParents;
  }
  throw new RangeError("target is not in the tree");
}

/** Independent oracle: record every node's depth and parent with a recursive walk, then filter. */
function findCousinsByDepthMap(root, target) {
  const info = new Map(); // identity-keyed: node -> { parent, depth }
  walk(root, null, 0, info);
  const targetInfo = info.get(target);
  if (targetInfo === undefined) {
    throw new RangeError("target is not in the tree");
  }
  const result = [];
  for (const [node, other] of info) {
    if (other.depth === targetInfo.depth && other.parent !== targetInfo.parent && node !== target) {
      result.push(node);
    }
  }
  return result;
}

function walk(node, parent, depth, info) {
  if (node === null) {
    return;
  }
  info.set(node, { parent, depth });
  walk(node.left, node, depth + 1, info);
  walk(node.right, node, depth + 1, info);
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

function arraysEqual(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function values(nodes) {
  return nodes.map((node) => node.val).sort((a, b) => a - b);
}

function show(list) {
  return "[" + list.join(", ") + "]";
}

function sameIdentitySet(a, b) {
  const setA = new Set(a);
  const setB = new Set(b);
  if (setA.size !== setB.size) {
    return false;
  }
  for (const x of setA) {
    if (!setB.has(x)) {
      return false;
    }
  }
  return true;
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

function runTests() {
  const n4 = new TreeNode(4);
  const n5 = new TreeNode(5);
  const n6 = new TreeNode(6);
  const n2 = new TreeNode(2, n4, n5);
  const n3 = new TreeNode(3, null, n6);
  const root = new TreeNode(1, n2, n3);

  check(1, arraysEqual(values(findCousins(root, n4)), [6]),
    "prompt example: 4 and 6 are cousins | Got: " + show(values(findCousins(root, n4))));
  check(2, arraysEqual(values(findCousins(root, n6)), [4, 5]), "6's cousins are 4 and 5");
  check(3, arraysEqual(values(findCousins(root, n5)), [6]), "5's cousin is 6; its sibling 4 is not");
  check(4, findCousins(root, n2).length === 0 && findCousins(root, n3).length === 0,
    "2 and 3 are siblings, not cousins");
  check(5, findCousins(root, root).length === 0, "the root has no cousins");
  check(6, arraysEqual(findCousins(root, n6).map((node) => node.val), [4, 5]), "cousins come out left to right");

  const leaf = new TreeNode(1);
  check(7, findCousins(leaf, leaf).length === 0, "single-node tree");

  const stranger = new TreeNode(4);
  const errors = [];
  for (const tree of [root, null]) {
    if (!throwsError(() => findCousins(tree, stranger), RangeError)) {
      errors.push("accepted");
    }
  }
  check(8, errors.length === 0,
    "a node that is not in the tree (even one with an equal value) raises RangeError");

  const a = new TreeNode(7);
  const b = new TreeNode(7);
  const twinRoot = new TreeNode(0, new TreeNode(1, a, null), new TreeNode(2, b, null));
  const forA = findCousins(twinRoot, a);
  const forB = findCousins(twinRoot, b);
  let ok = forA.length === 1 && forA[0] === b && forB.length === 1 && forB[0] === a;
  check(9, ok, "nodes with equal values are told apart by identity");

  const rng = new Random(106);
  const bad = [];
  let nonempty = 0;
  for (let round = 0; round < 400; round++) {
    const size = 1 + rng.nextInt(14);
    const nodes = [];
    let treeRoot = null;
    for (let value = 0; value < size; value++) {
      const node = new TreeNode(value);
      nodes.push(node);
      if (treeRoot === null) {
        treeRoot = node;
        continue;
      }
      while (true) {
        const parent = nodes[rng.nextInt(nodes.length - 1)];
        const left = rng.nextBoolean();
        if ((left ? parent.left : parent.right) === null) {
          if (left) {
            parent.left = node;
          } else {
            parent.right = node;
          }
          break;
        }
      }
    }
    for (const node of nodes) {
      const found = findCousins(treeRoot, node);
      if (found.length > 0) {
        nonempty++;
      }
      const oracle = findCousinsByDepthMap(treeRoot, node);
      if (found.length !== oracle.length || !sameIdentitySet(found, oracle)) {
        bad.push(node.val + "->" + show(values(found)));
      }
    }
  }
  ok = bad.length === 0 && nonempty > 200;
  check(10, ok, "every node of 400 seeded random trees matches the depth-map oracle (" + nonempty
    + " non-empty answers) | Bad: " + show(bad.slice(0, 2)));

  if (failures > 0) process.exitCode = 1;
}

runTests();
