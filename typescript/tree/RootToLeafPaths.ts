/*
 * This problem was asked by Facebook.
 *
 * Given a binary tree, return all paths from the root to leaves.
 *
 * For example, given the tree:
 *
 *    1
 *   / \
 *  2   3
 *     / \
 *    4   5
 *
 * Return [[1, 2], [1, 3, 4], [1, 3, 5]].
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

/**
 * DFS carrying one shared `path` array: push on the way down, pop on the way back up, and snapshot a copy
 * whenever a leaf (no children) is reached. Visiting left before right yields paths in left-to-right leaf
 * order. An empty tree has no paths.
 *
 * Time Complexity: O(n * h) -- each of up to n leaves copies a path of length up to h
 * Space Complexity: O(h) recursion, plus the output
 */
function rootToLeafPaths(root: Node | null): number[][] {
  const paths: number[][] = [];
  dfs(root, [], paths);
  return paths;
}

function dfs(node: Node | null, path: number[], paths: number[][]): void {
  if (node === null) {
    return;
  }
  path.push(node.val);
  if (node.left === null && node.right === null) {
    paths.push([...path]);
  } else {
    dfs(node.left, path, paths);
    dfs(node.right, path, paths);
  }
  path.pop();
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java-style List.toString for (nested) lists of numbers: [[1, 2], [3]]. */
function fmt(value: number | number[] | number[][]): string {
  return Array.isArray(value) ? "[" + (value as (number | number[])[]).map((v) => fmt(v)).join(", ") + "]" : String(value);
}

function same(a: number[][], b: number[][]): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function main(): void {
  //   1
  //  / \
  // 2   3
  //    / \
  //   4   5
  const tree = new Node(1, new Node(2), new Node(3, new Node(4), new Node(5)));
  const expected1 = [[1, 2], [1, 3, 4], [1, 3, 5]];
  const result1 = rootToLeafPaths(tree);
  check(1, same(result1, expected1), `Prompt example | Expected: ${fmt(expected1)}, Got: ${fmt(result1)}`);

  const result2 = rootToLeafPaths(new Node(1));
  check(2, same(result2, [[1]]), `Single node | Expected: [[1]], Got: ${fmt(result2)}`);

  const result3 = rootToLeafPaths(null);
  check(3, result3.length === 0, `Empty tree | Expected: [], Got: ${fmt(result3)}`);

  const chain = new Node(1, new Node(2, new Node(3), null), null);
  const result4 = rootToLeafPaths(chain);
  check(4, same(result4, [[1, 2, 3]]), `Left chain | Expected: [[1, 2, 3]], Got: ${fmt(result4)}`);

  // Each returned path must be its own array -- if the shared working path were added without copying,
  // mutating one would corrupt the others (and they'd all be empty after the final removal).
  const result5 = rootToLeafPaths(tree);
  result5[0].push(99);
  const untouched = same([result5[1], result5[2]], [[1, 3, 4], [1, 3, 5]]);
  check(5, untouched, `Paths are independent lists | Got: ${fmt(result5)}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
