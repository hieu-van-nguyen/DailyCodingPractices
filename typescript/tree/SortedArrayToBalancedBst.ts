/*
 * This problem was asked by Etsy.
 *
 * Given a sorted array, convert it into a height-balanced binary search tree.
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
 * Make the middle element the root: everything before it is not larger and goes into the left subtree,
 * everything after it is not smaller and goes into the right subtree, and the two halves differ in size by at
 * most one. Doing the same recursively keeps every node's two subtrees within one level of each other, so the
 * tree is height-balanced (and, in fact, as short as a tree of that size can be: the bit length of n levels,
 * i.e. 32 - Math.clz32(n)). For an even count, the lower of the two middle elements is the root.
 *
 * The recursion works on index ranges, so no sub-arrays are copied, and its depth is only about log2(n).
 * Throws Error if the array is not sorted (non-decreasing; equal values are allowed). An empty array gives
 * null. The input array is not modified.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(log n) of recursion, plus the O(n) tree
 */
function sortedArrayToBst(values: readonly number[]): TreeNode | null {
  for (let i = 0; i + 1 < values.length; i++) {
    if (values[i] > values[i + 1]) {
      throw new Error("input must be sorted");
    }
  }
  return build(values, 0, values.length - 1);
}

function build(values: readonly number[], low: number, high: number): TreeNode | null {
  if (low > high) {
    return null;
  }
  const mid = (low + high) >>> 1;
  return new TreeNode(values[mid], build(values, low, mid - 1), build(values, mid + 1, high));
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function inOrderInto(node: TreeNode | null, out: number[]): void {
  if (node === null) {
    return;
  }
  inOrderInto(node.left, out);
  out.push(node.val);
  inOrderInto(node.right, out);
}

function inOrder(node: TreeNode | null): number[] {
  const out: number[] = [];
  inOrderInto(node, out);
  return out;
}

function sameList(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function fmt(list: readonly number[]): string {
  return "[" + list.join(", ") + "]";
}

function height(node: TreeNode | null): number {
  return node === null ? 0 : 1 + Math.max(height(node.left), height(node.right));
}

function isBalanced(node: TreeNode | null): boolean {
  return node === null || (Math.abs(height(node.left) - height(node.right)) <= 1
    && isBalanced(node.left) && isBalanced(node.right));
}

function isBstRange(node: TreeNode | null, low: number, high: number): boolean {
  return node === null || (low <= node.val && node.val <= high
    && isBstRange(node.left, low, node.val) && isBstRange(node.right, node.val, high));
}

function isBst(node: TreeNode | null): boolean {
  return isBstRange(node, -Infinity, Infinity);
}

function shape(node: TreeNode | null): string {
  return node === null ? "None" : `(${node.val}, ${shape(node.left)}, ${shape(node.right)})`;
}

function main(): void {
  check(1, sortedArrayToBst([]) === null, "empty array gives no tree");
  check(2, shape(sortedArrayToBst([7])) === "(7, None, None)", "one element");

  let result = shape(sortedArrayToBst([1, 2, 3]));
  check(3, result === "(2, (1, None, None), (3, None, None))",
    `three elements: the middle is the root | Got: ${result}`);

  result = shape(sortedArrayToBst([1, 2, 3, 4]));
  check(4, result === "(2, (1, None, None), (3, None, (4, None, None)))",
    `four elements: the lower middle is the root | Got: ${result}`);

  result = shape(sortedArrayToBst([1, 2, 3, 4, 5, 6, 7]));
  const expected = "(4, (2, (1, None, None), (3, None, None)), (6, (5, None, None), (7, None, None)))";
  check(5, result === expected, `seven elements make a perfect tree | Got: ${result}`);

  const bad: number[] = [];
  for (let n = 0; n < 200; n++) {
    const values: number[] = [];
    for (let i = 0; i < n; i++) {
      values.push(i);
    }
    const root = sortedArrayToBst(values);
    const bitLength = 32 - Math.clz32(n);
    if (!(sameList(inOrder(root), values) && isBst(root) && isBalanced(root) && height(root) === bitLength)) {
      bad.push(n);
    }
  }
  check(6, bad.length === 0, "sizes 0-199: in-order equals the input, valid BST, height-balanced, and the "
    + `minimum possible height | Bad: ${fmt(bad.slice(0, Math.min(5, bad.length)))}`);

  const dupes = [1, 1, 2, 2, 2, 3, 3];
  let root = sortedArrayToBst(dupes);
  check(7, sameList(inOrder(root), dupes) && isBst(root) && isBalanced(root),
    "duplicates are kept and the tree stays balanced");

  root = sortedArrayToBst([-9, -3, 0, 5, 9]);
  check(8, shape(root) === "(0, (-9, None, (-3, None, None)), (5, None, (9, None, None)))" && isBalanced(root),
    `negative numbers | Got: ${shape(root)}`);

  const errors: string[] = [];
  const badInputs = [[2, 1], [1, 3, 2], [5, 4, 3]];
  for (const badInput of badInputs) {
    try {
      sortedArrayToBst(badInput);
      errors.push(fmt(badInput));
    } catch (_expectedError: unknown) {
      // expected
    }
  }
  check(9, errors.length === 0, `unsorted input raises an Error | Accepted: [${errors.join(", ")}]`);

  const big: number[] = [];
  for (let i = 0; i < 100_000; i++) {
    big.push(i);
  }
  root = sortedArrayToBst(big);
  check(10, height(root) === 17 && sameList(inOrder(root), big),
    "100000 elements: height 17 = ceil(log2(100001))");

  const original = [1, 2, 3, 4];
  sortedArrayToBst(original);
  check(11, sameList(original, [1, 2, 3, 4]), "the input is not modified");

  const extremes = [-2147483648, -1, 0, 2147483647];
  root = sortedArrayToBst(extremes);
  check(12, sameList(inOrder(root), extremes) && isBst(root) && isBalanced(root),
    "extreme int values (no overflow in comparisons or the midpoint)");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
