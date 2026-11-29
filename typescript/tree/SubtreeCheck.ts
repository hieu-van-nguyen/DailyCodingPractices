/*
 * This problem was asked by Google.
 *
 * Given two non-empty binary trees s and t, check whether tree t has
 * exactly the same structure and node values with a subtree of s. A
 * subtree of s is a tree consists of a node in s and all of this node's
 * descendants. The tree s could also be considered as a subtree of itself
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

/** True if the two trees have the same shape and values all the way down (two empty trees are the same). */
function sameTree(a: TreeNode | null, b: TreeNode | null): boolean {
  if (a === null || b === null) {
    return a === b;
  }
  return a.val === b.val && sameTree(a.left, b.left) && sameTree(a.right, b.right);
}

/**
 * For every node of s, test whether the tree rooted there is identical to t (same shape and values, all the
 * way down to the leaves -- a node with extra descendants in s does not match). s itself counts.
 *
 * Time Complexity: O(n * m), where n and m are the sizes of s and t
 * Space Complexity: O(h) recursion depth
 */
function isSubtree(s: TreeNode | null, t: TreeNode | null): boolean {
  if (s === null) {
    return false;
  }
  return sameTree(s, t) || isSubtree(s.left, t) || isSubtree(s.right, t);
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
  const s = new TreeNode(3, new TreeNode(4, new TreeNode(1), new TreeNode(2)), new TreeNode(5));

  const names: string[] = ["exact subtree", "subtree missing a child", "s is a subtree of itself", "leaf subtree",
    "absent value", "same values, different structure", "extra descendants in s", "duplicate values"];
  const trees: TreeNode[] = [
    s, s, s, s, s,
    new TreeNode(1, null, new TreeNode(2, null, new TreeNode(3))),
    new TreeNode(3, new TreeNode(4, new TreeNode(1), new TreeNode(2, new TreeNode(0), null)), new TreeNode(5)),
    new TreeNode(1, new TreeNode(1, new TreeNode(1), null), null),
  ];
  const targets: TreeNode[] = [
    new TreeNode(4, new TreeNode(1), new TreeNode(2)),
    new TreeNode(4, new TreeNode(1), null),
    s,
    new TreeNode(5),
    new TreeNode(9),
    new TreeNode(1, null, new TreeNode(2, new TreeNode(3), null)),
    new TreeNode(4, new TreeNode(1), new TreeNode(2)),
    new TreeNode(1, new TreeNode(1), null),
  ];
  const expected: boolean[] = [true, false, true, true, false, false, false, true];

  for (let i = 0; i < names.length; i++) {
    const result = isSubtree(trees[i]!, targets[i]!);
    check(i + 1, result === expected[i], `${names[i]} | Expected: ${expected[i]}, Got: ${result}`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
