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

export {};

class Node {
  val: number;
  left: Node | null;
  right: Node | null;

  constructor(val: number, left: Node | null = null, right: Node | null = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

interface PruneFrame {
  node: Node;
  parent: Node | null;
  isLeft: boolean;
  expanded: boolean;
}

/**
 * Post-order: prune both children first, then a node is removable exactly when it is a 0 and nothing survived
 * beneath it. Returns the (possibly null) new root; a tree that is entirely 0s prunes to null. Mutates the tree
 * in place. Implemented with an explicit stack (instead of recursion) so a very deep tree cannot overflow the
 * JavaScript call stack.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h) explicit stack depth
 */
function prune(root: Node | null): Node | null {
  if (root === null) {
    return null;
  }

  let newRoot: Node | null = root;
  const stack: PruneFrame[] = [{ node: root, parent: null, isLeft: false, expanded: false }];
  while (stack.length > 0) {
    const frame = stack[stack.length - 1];
    const node = frame.node;
    if (!frame.expanded) {
      frame.expanded = true;
      if (node.right !== null) {
        stack.push({ node: node.right, parent: node, isLeft: false, expanded: false });
      }
      if (node.left !== null) {
        stack.push({ node: node.left, parent: node, isLeft: true, expanded: false });
      }
      continue;
    }
    stack.pop();
    // Both children are already pruned: this node goes away if it is a childless 0.
    if (node.val === 0 && node.left === null && node.right === null) {
      if (frame.parent === null) {
        newRoot = null;
      } else if (frame.isLeft) {
        frame.parent.left = null;
      } else {
        frame.parent.right = null;
      }
    }
  }
  return newRoot;
}

/** Snapshot string "(val,left,right)" with "-" for a missing child, for easy comparison (Python's nested tuple). */
function toTuple(node: Node | null): string {
  if (node === null) {
    return "-";
  }
  return "(" + node.val + "," + toTuple(node.left) + "," + toTuple(node.right) + ")";
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  //     0
  //    / \
  //   1   0
  //      / \
  //     1   0
  //    / \
  //   0   0
  const tree = new Node(0, new Node(1), new Node(0, new Node(1, new Node(0), new Node(0)), new Node(0)));
  let expected = "(0,(1,-,-),(0,(1,-,-),-))";
  let result = toTuple(prune(tree));
  check(1, result === expected, `prompt example | Expected: ${expected}, Got: ${result}`);

  let pruned = prune(new Node(0, new Node(0), new Node(0, new Node(0), null)));
  check(2, pruned === null, `all zeros prunes to nothing | Expected: null, Got: ${toTuple(pruned)}`);

  result = toTuple(prune(new Node(1, new Node(1), new Node(1))));
  check(3, result === "(1,(1,-,-),(1,-,-))", `all ones is untouched | Got: ${result}`);

  pruned = prune(null);
  check(4, pruned === null, `empty tree | Expected: null, Got: ${toTuple(pruned)}`);

  // A 0 with a deep 1 beneath it must be kept all the way down.
  const chain = new Node(0, new Node(0, new Node(0, new Node(1), null), null), null);
  result = toTuple(prune(chain));
  expected = "(0,(0,(0,(1,-,-),-),-),-)";
  check(5, result === expected, `zeros on the path to a deep 1 are kept | Got: ${result}`);

  // Only the 0-leaf is removed; the root 1 stays.
  result = toTuple(prune(new Node(1, new Node(0), null)));
  check(6, result === "(1,-,-)", `a 1-root loses its 0-leaf | Got: ${result}`);

  // A single 0 node is itself an all-zero tree.
  check(7, prune(new Node(0)) === null, "single 0 node prunes to null");

  // Extra: 100000-deep chains (prune is iterative, so there is no call-stack limit).
  let deepAllZero: Node | null = null;
  let deepWithOne = new Node(1);
  for (let i = 0; i < 100_000; i++) {
    deepAllZero = new Node(0, deepAllZero, null);
    deepWithOne = new Node(0, null, deepWithOne);
  }
  const keptRoot = prune(deepWithOne);
  let depth = 0;
  for (let node: Node | null = keptRoot; node !== null; node = node.right) {
    depth++;
  }
  const deepOk = prune(deepAllZero) === null && depth === 100_001;
  check(8, deepOk, "100000-deep chains: all zeros vanishes, the chain leading to a 1 is kept intact");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
