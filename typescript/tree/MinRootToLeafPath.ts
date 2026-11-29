/*
 * This question was asked by Apple.
 *
 * Given a binary tree, find a minimum path sum from root to a leaf.
 *
 * For example, the minimum path in this tree is [10, 5, 1, -1], which has
 * sum 15.
 *
 *   10
 *  /  \
 * 5    5
 *  \     \
 *    2    1
 *        /
 *      -1
 */

export {};

const LONG_MAX = (1n << 63n) - 1n;
const LONG_MIN = -(1n << 63n);

/** Math.addExact for 64-bit longs: throws instead of wrapping. */
function addExact(a: bigint, b: bigint): bigint {
  const r = a + b;
  if (r > LONG_MAX || r < LONG_MIN) {
    throw new RangeError("long overflow");
  }
  return r;
}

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

/** The (sum, path) answer; `sum` is null and `path` empty for an empty tree. Sums are 64-bit bigints. */
interface Result {
  readonly sum: bigint | null;
  readonly path: number[];
}

/**
 * A leaf is a node with no children (an internal node with one child is not a leaf, so a path can't stop
 * there). Recursively, the best path from a node is its value followed by the cheaper of its children's best
 * paths (the left child wins a tie); a leaf's best path is just itself. Returns (sum, path), or (null, [])
 * for an empty tree. Sums are 64-bit bigints added with addExact.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h) recursion depth
 */
function minRootToLeafPath(root: Node | null): Result {
  if (root === null) {
    return { sum: null, path: [] };
  }
  return best(root);
}

function best(node: Node): Result {
  if (node.left === null && node.right === null) {
    return { sum: BigInt(node.val), path: [node.val] };
  }
  let chosen: { sum: bigint; path: number[] } | null = null;
  for (const child of [node.left, node.right]) {
    if (child !== null) {
      const option = best(child) as { sum: bigint; path: number[] };
      if (chosen === null || option.sum < chosen.sum) {
        chosen = option;
      }
    }
  }
  const picked = chosen as { sum: bigint; path: number[] };
  const path: number[] = [node.val];
  path.push(...picked.path);
  return { sum: addExact(BigInt(node.val), picked.sum), path };
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function show(r: Result): string {
  return `(${r.sum === null ? "null" : r.sum}, [${r.path.join(", ")}])`;
}

function resultEquals(r: Result, sum: bigint | null, path: number[]): boolean {
  return r.sum === sum && r.path.length === path.length && r.path.every((v, i) => v === path[i]);
}

function main(): void {
  //   10
  //  /  \
  // 5    5
  //  \     \
  //   2     1
  //        /
  //      -1
  const tree = new Node(10, new Node(5, null, new Node(2)), new Node(5, null, new Node(1, new Node(-1), null)));
  let result = minRootToLeafPath(tree);
  check(1, resultEquals(result, 15n, [10, 5, 1, -1]),
    `prompt example | Expected: (15, [10, 5, 1, -1]), Got: ${show(result)}`);

  result = minRootToLeafPath(new Node(4));
  check(2, resultEquals(result, 4n, [4]), `single node | Expected: (4, [4]), Got: ${show(result)}`);

  result = minRootToLeafPath(null);
  check(3, resultEquals(result, null, []), `empty tree | Expected: (None, []), Got: ${show(result)}`);

  // The root has only a left child, so the path must continue down to a leaf: stopping at the root (sum 1,
  // which looks cheaper than 1+9) is not allowed because the root is not a leaf.
  const oneChild = new Node(1, new Node(9), null);
  result = minRootToLeafPath(oneChild);
  check(4, resultEquals(result, 10n, [1, 9]),
    `node with one child is not a leaf | Expected: (10, [1, 9]), Got: ${show(result)}`);

  // Negative values make a longer path cheaper than a shorter one.
  const negative = new Node(0, new Node(1), new Node(5, new Node(-10), null));
  result = minRootToLeafPath(negative);
  check(5, resultEquals(result, -5n, [0, 5, -10]),
    `longer path with negatives wins | Expected: (-5, [0, 5, -10]), Got: ${show(result)}`);

  const skewed = new Node(3, new Node(2, new Node(1), null), null);
  result = minRootToLeafPath(skewed);
  check(6, resultEquals(result, 6n, [3, 2, 1]),
    `left-skewed chain | Expected: (6, [3, 2, 1]), Got: ${show(result)}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
