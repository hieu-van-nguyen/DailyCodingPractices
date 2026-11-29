/*
 * This problem was asked by Google.
 *
 * A unival tree (which stands for "universal value") is a tree where all
 * nodes under it have the same value.
 *
 * Given the root to a binary tree, count the number of unival subtrees.
 *
 * For example, the following tree has 5 unival subtrees:
 *
 *    0
 *   / \
 *  1   0
 *     / \
 *    1   0
 *   / \
 *  1   1
 */

export {};

/** A binary tree node. */
class TreeNode {
  readonly val: number;
  readonly left: TreeNode | null;
  readonly right: TreeNode | null;

  constructor(val: number, left: TreeNode | null = null, right: TreeNode | null = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/**
 * Single post-order pass. For each node, recurse into left/right first, getting back whether each subtree is
 * unival. A node is the root of a unival subtree if both children (when present) are unival and share its
 * value. The running total is accumulated in a single-element array shared by the recursive calls.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h) recursion stack (h = tree height)
 */
function countUnivalSubtrees(root: TreeNode | null): number {
  const count: number[] = [0];
  isUnival(root, count);
  return count[0]!;
}

function isUnival(node: TreeNode | null, count: number[]): boolean {
  if (node === null) {
    return true;
  }

  const leftUnival = isUnival(node.left, count);
  const rightUnival = isUnival(node.right, count);

  if (!(leftUnival && rightUnival)) {
    return false;
  }

  if (node.left !== null && node.left.val !== node.val) {
    return false;
  }
  if (node.right !== null && node.right.val !== node.val) {
    return false;
  }

  count[0]!++;
  return true;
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
  // Tree from the prompt:
  //    0
  //   / \
  //  1   0
  //     / \
  //    1   0
  //   / \
  //  1   1
  const root = new TreeNode(0,
    new TreeNode(1),
    new TreeNode(0,
      new TreeNode(1, new TreeNode(1), new TreeNode(1)),
      new TreeNode(0)));

  const trees: (TreeNode | null)[] = [
    root,
    null,
    new TreeNode(1),                                            // single node
    new TreeNode(1, new TreeNode(1), new TreeNode(1)),          // all same value
    new TreeNode(1, new TreeNode(2), new TreeNode(1)),          // only the two leaves
  ];
  const expected: number[] = [5, 0, 1, 3, 2];

  for (let i = 0; i < trees.length; i++) {
    const result = countUnivalSubtrees(trees[i] ?? null);
    check(i + 1, result === expected[i], `Expected: ${expected[i]}, Got: ${result}`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
