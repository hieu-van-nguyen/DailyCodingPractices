/*
 * This problem was asked by Apple.
 *
 * Given a tree, find the largest tree/subtree that is a BST.
 *
 * Given a tree, return the size of the largest tree/subtree that is a BST.
 *
 * (Using the same BST definition as p89: the left subtree's values are all
 * <= the root, and the right subtree's values are all >= the root.)
 */

export {};

class Node {
  readonly val: number;
  readonly left: Node | null;
  readonly right: Node | null;

  constructor(val: number, left: Node | null = null, right: Node | null = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/** Per-subtree summary: validity, size and value range (min/max are +/- infinity for an empty subtree). */
interface Info {
  readonly isBst: boolean;
  readonly size: number;
  readonly min: number;
  readonly max: number;
}

/**
 * Post-order: for each node, first learn whether its left and right subtrees are themselves valid BSTs (and
 * their size/min/max), then decide whether the current node extends that into a larger valid BST or whether
 * the subtree is broken. Each subtree reports (isBst, size, min, max) so each parent can check the
 * <=/>= constraint against its children's min/max without re-walking the subtree. An empty
 * subtree reports (true, 0, +infinity, -infinity), played here by Infinity / -Infinity (every
 * finite value lies strictly between them).
 *
 * Whenever a subtree turns out not to be a BST, its reported size is irrelevant to the parent (the parent
 * can never be a BST either), but the running best size found so far has already recorded it.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h), recursion depth
 */
function largestBstSubtree(root: Node | null): number {
  const best = [0];
  helper(root, best);
  return best[0];
}

function helper(node: Node | null, best: number[]): Info {
  if (node === null) {
    return { isBst: true, size: 0, min: Infinity, max: -Infinity };
  }

  const left = helper(node.left, best);
  const right = helper(node.right, best);

  if (left.isBst && right.isBst && left.max <= node.val && node.val <= right.min) {
    const size = left.size + right.size + 1;
    best[0] = Math.max(best[0], size);
    return { isBst: true, size, min: Math.min(left.min, node.val), max: Math.max(right.max, node.val) };
  }

  return { isBst: false, size: 0, min: -Infinity, max: Infinity };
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
  // Entire tree is a valid BST -> answer is the whole tree's size.
  const wholeBst = new Node(5, new Node(3), new Node(8));
  const result1 = largestBstSubtree(wholeBst);
  check(1, result1 === 3, `Entire tree is a BST | Expected: 3, Got: ${result1}`);

  //        10
  //       /  \
  //      5    15
  //     / \     \
  //    1   8     7   <- 7 breaks the BST property at the root (7 < 10
  //                     but sits in the right subtree), and also at 15
  //                     (7 < 15, fine) -- but the left subtree {5,1,8}
  //                     is itself a valid 3-node BST.
  const leftSubtreeBst = new Node(
    10,
    new Node(5, new Node(1), new Node(8)),
    new Node(15, null, new Node(7)),
  );
  const result2 = largestBstSubtree(leftSubtreeBst);
  check(2, result2 === 3, `Largest valid BST is the left subtree | Expected: 3, Got: ${result2}`);

  // Single node.
  const result3 = largestBstSubtree(new Node(42));
  check(3, result3 === 1, `Single node | Expected: 1, Got: ${result3}`);

  // Empty tree.
  const result4 = largestBstSubtree(null);
  check(4, result4 === 0, `Empty tree | Expected: 0, Got: ${result4}`);

  // Equal values allowed (per the <=/>= rule) without breaking the BST.
  const equalValues = new Node(5, new Node(5), new Node(5));
  const result5 = largestBstSubtree(equalValues);
  check(5, result5 === 3, `Equal values form a valid BST | Expected: 3, Got: ${result5}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
