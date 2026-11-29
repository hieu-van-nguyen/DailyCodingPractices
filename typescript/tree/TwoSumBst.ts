/*
 * This problem was asked by Google.
 *
 * Given the root of a binary search tree, and a target K, return two nodes
 * in the tree whose sum equals K.
 *
 * For example, given the following tree and K of 20
 *
 *     10
 *    /   \
 *  5      15
 *        /  \
 *      11    15
 *
 * Return the nodes 5 and 15
 */

export {};

const INT_MAX = 2147483647;

/** A binary search tree node. */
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
 * An in-order traversal of a BST yields its nodes in sorted order, so the problem becomes the classic sorted
 * two-sum: one pointer at the smallest node, one at the largest, move the low pointer up when the sum is too
 * small and the high pointer down when it is too large. The two pointers always refer to different list
 * positions, so the same node is never used twice (while duplicate values in different nodes are
 * fine). The traversal is iterative, so deep trees are fine. Sums of two 32-bit values stay far below 2^53, so
 * plain numbers are exact here (Java used longs).
 *
 * Returns a two-element array [lowerNode, higherNode], or null if no pair exists.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function findTwoSum(root: TreeNode | null, k: number): [TreeNode, TreeNode] | null {
  const ordered: TreeNode[] = [];
  const stack: TreeNode[] = [];
  let node: TreeNode | null = root;
  while (stack.length > 0 || node !== null) {
    while (node !== null) {
      stack.push(node);
      node = node.left;
    }
    const top = stack.pop() as TreeNode;
    ordered.push(top);
    node = top.right;
  }

  let lo = 0;
  let hi = ordered.length - 1;
  while (lo < hi) {
    const loNode = ordered[lo] as TreeNode;
    const hiNode = ordered[hi] as TreeNode;
    const total = loNode.val + hiNode.val;
    if (total === k) {
      return [loNode, hiNode];
    }
    if (total < k) {
      lo++;
    } else {
      hi--;
    }
  }
  return null;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function sortedValues(pair: [TreeNode, TreeNode] | null): string {
  if (pair === null) {
    return "None";
  }
  const a = Math.min(pair[0].val, pair[1].val);
  const b = Math.max(pair[0].val, pair[1].val);
  return `[${a}, ${b}]`;
}

function main(): void {
  const n5 = new TreeNode(5);
  const n11 = new TreeNode(11);
  const n15b = new TreeNode(15);
  const n15a = new TreeNode(15, n11, n15b);
  const tree = new TreeNode(10, n5, n15a);
  // Set of objects uses reference identity, like Java's identity-based set.
  const allNodes = new Set<TreeNode>([tree, n5, n11, n15a, n15b]);

  let result = findTwoSum(tree, 20);
  let values = sortedValues(result);
  let ok = result !== null && values === "[5, 15]" && result[0] !== result[1]
    && allNodes.has(result[0]) && allNodes.has(result[1]);
  check(1, ok, `prompt example, K=20 | Expected: [5, 15], Got: ${values}`);

  result = findTwoSum(tree, 100);
  check(2, result === null, `no pair sums to 100 | Expected: None, Got: ${sortedValues(result)}`);

  result = findTwoSum(new TreeNode(10), 20);
  check(3, result === null, `a single node can't be used twice | Expected: None, Got: ${sortedValues(result)}`);

  const dup = new TreeNode(10, new TreeNode(10), null);
  result = findTwoSum(dup, 20);
  ok = result !== null && result[0] !== result[1] && result[0].val + result[1].val === 20;
  check(4, ok, "two distinct nodes with equal values | Expected: a pair summing to 20");

  result = findTwoSum(tree, 21);
  values = sortedValues(result);
  check(5, values === "[10, 11]", `K=21 | Expected: [10, 11], Got: ${values}`);

  result = findTwoSum(null, 5);
  check(6, result === null, `empty tree | Expected: None, Got: ${sortedValues(result)}`);

  const extremes = new TreeNode(INT_MAX, new TreeNode(INT_MAX - 1), null);
  check(7, findTwoSum(extremes, 4_294_967_293) !== null && findTwoSum(extremes, -2) === null,
    "sums beyond the int range are handled exactly (doubles are exact below 2^53)");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
