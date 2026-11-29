/*
 * This problem was asked by Facebook.
 *
 * Given a binary tree, return the level of the tree with minimum sum.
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
 * Level-order traversal, summing each level as it is drained. Levels are numbered from 0 at the root. Node
 * values may be negative, so a deeper level can easily beat a shallower one. On a tie the shallowest level is
 * returned. An empty tree has no levels, so returns null. Level sums are accumulated in a JS number (Java used
 * a long): with 32-bit node values a level sum stays far below 2^53 for any tree that fits in memory.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(w), where w is the maximum width of the tree
 */
function minSumLevel(root: Node | null): number | null {
  if (root === null) {
    return null;
  }

  let bestLevel = 0;
  let bestSum: number | null = null;
  let level = 0;
  let queue: Node[] = [root];
  while (queue.length > 0) {
    let levelSum = 0;
    const next: Node[] = [];
    for (const node of queue) {
      levelSum += node.val;
      if (node.left !== null) {
        next.push(node.left);
      }
      if (node.right !== null) {
        next.push(node.right);
      }
    }
    queue = next;
    if (bestSum === null || levelSum < bestSum) {
      bestLevel = level;
      bestSum = levelSum;
    }
    level++;
  }

  return bestLevel;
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
  const INT_MAX = 2147483647;
  const INT_MIN = -2147483648;
  const names: string[] = [
    "minimum at the root", // sums by level: [1, 5, 9]
    "negative values, middle level wins", // sums by level: [10, -3, -2]
    "deepest level wins", // sums by level: [1, -2, -9]
    "tie returns shallowest", // sums by level: [2, 2]
    "empty tree",
    "single node",
  ];
  const trees: Array<Node | null> = [
    new Node(1, new Node(2, new Node(4), new Node(5)), new Node(3)),
    new Node(10, new Node(-5, new Node(-3), null), new Node(2, new Node(1), null)),
    new Node(1, new Node(-2, new Node(-9), null), null),
    new Node(2, new Node(1), new Node(1)),
    null,
    new Node(7),
  ];
  const expected: Array<number | null> = [0, 1, 2, 0, null, 0];

  let number = 0;
  for (let i = 0; i < trees.length; i++) {
    number++;
    const result = minSumLevel(trees[i]);
    const ok = result === expected[i];
    check(number, ok, `${names[i]} | Expected: ${expected[i]}, Got: ${result}`);
  }

  // Extreme values: level sums beyond the int range must not wrap around.
  number++;
  const wide = new Node(0, new Node(INT_MAX), new Node(INT_MAX));
  const extremeLow = new Node(0, new Node(INT_MIN, new Node(INT_MIN), new Node(INT_MIN)), new Node(INT_MIN));
  const highResult = minSumLevel(wide);
  const lowResult = minSumLevel(extremeLow);
  check(number, highResult !== null && highResult === 0 && lowResult !== null && lowResult === 1,
    `sums beyond the int range do not overflow | Got: ${highResult}, ${lowResult}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
