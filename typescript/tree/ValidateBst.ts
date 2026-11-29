/*
 * This problem was asked by LinkedIn.
 *
 * Determine whether a tree is a valid binary search tree.
 *
 * A binary search tree is a tree with two children, left and right, and
 * satisfies the constraint that the key in the left child must be less
 * than or equal to the root and the key in the right child must be
 * greater than or equal to the root.
 */

export {};

const INT_MIN = -2147483648;
const INT_MAX = 2147483647;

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
 * Carry a (lower, upper) bound down from the root, not just a check against the immediate parent -- a node
 * must respect every ancestor's constraint, not only its direct parent's. Each step down narrows the bound:
 * going left tightens the upper bound to the current value, going right tightens the lower bound. The bounds
 * start at -Infinity / Infinity (Java used Long.MIN_VALUE / Long.MAX_VALUE, Python used -inf / inf), which
 * every int value satisfies.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h), recursion depth
 */
function isValidBst(root: TreeNode | null, lower: number = -Infinity, upper: number = Infinity): boolean {
  if (root === null) {
    return true;
  }

  if (!(lower <= root.val && root.val <= upper)) {
    return false;
  }

  return isValidBst(root.left, lower, root.val) && isValidBst(root.right, root.val, upper);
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
  //   5
  //  / \
  // 3   8
  const valid = new TreeNode(5, new TreeNode(3), new TreeNode(8));
  const result1 = isValidBst(valid);
  check(1, result1, `Valid small BST | Expected: true, Got: ${result1}`);

  //   5
  //  / \
  // 8   3   <- direct children swapped relative to the root
  const invalidDirect = new TreeNode(5, new TreeNode(8), new TreeNode(3));
  const result2 = isValidBst(invalidDirect);
  check(2, !result2, `Direct child violation | Expected: false, Got: ${result2}`);

  // Ancestor-bound violation that a parent-only check would miss:
  //      10
  //     /
  //    5
  //     \
  //      15     <- 15 > 5 passes a check against its immediate parent,
  //                but 15 sits in 10's LEFT subtree, where every value
  //                must be <= 10. A BST checker that only compares each
  //                node to its direct parent would wrongly call this
  //                valid.
  const grandparentViolation = new TreeNode(10, new TreeNode(5, null, new TreeNode(15)), null);
  const result3 = isValidBst(grandparentViolation);
  check(3, !result3, `15 violates ancestor 10 despite passing parent 5 | Expected: false, Got: ${result3}`);

  // Equal values allowed on both sides, per this prompt's <= / >= rule.
  const equalValues = new TreeNode(5, new TreeNode(5), new TreeNode(5));
  const result4 = isValidBst(equalValues);
  check(4, result4, `Equal values allowed | Expected: true, Got: ${result4}`);

  // Single node and empty tree.
  check(5, isValidBst(new TreeNode(1)), "Single node | Expected: true");
  check(6, isValidBst(null), "Empty tree | Expected: true");

  const extremes = new TreeNode(0, new TreeNode(INT_MIN), new TreeNode(INT_MAX));
  const extremesBad = new TreeNode(INT_MIN, null, new TreeNode(INT_MIN, new TreeNode(0), null));
  check(7, isValidBst(extremes) && !isValidBst(extremesBad),
    "extreme int values stay within the initial bounds | Expected: true then false");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
