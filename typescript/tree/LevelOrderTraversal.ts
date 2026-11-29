/*
 * This problem was asked by Microsoft.
 *
 * Print the nodes in a binary tree level-wise. For example, the following
 * should print 1, 2, 3, 4, 5.
 *
 *   1
 *  / \
 * 2   3
 *    / \
 *   4   5
 */

export {};

class Node<T> {
  readonly val: T;
  readonly left: Node<T> | null;
  readonly right: Node<T> | null;

  constructor(val: T, left: Node<T> | null = null, right: Node<T> | null = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/**
 * Breadth-first traversal that processes one whole level per loop iteration, returning a list of levels
 * (each a list of values, left to right). An empty tree gives an empty list.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(w), where w is the maximum width of the tree
 */
function levelOrder<T>(root: Node<T> | null): T[][] {
  const levels: T[][] = [];
  if (root === null) {
    return levels;
  }

  // Array queue with a head index (no shift() in the loop).
  const queue: Node<T>[] = [root];
  let head = 0;
  while (head < queue.length) {
    const level: T[] = [];
    for (let remaining = queue.length - head; remaining > 0; remaining--) {
      const node = queue[head++];
      level.push(node.val);
      if (node.left !== null) {
        queue.push(node.left);
      }
      if (node.right !== null) {
        queue.push(node.right);
      }
    }
    levels.push(level);
  }
  return levels;
}

/**
 * Prints the values level by level on one line, separated by ", " (e.g. "1, 2, 3, 4, 5").
 * `write` receives the raw text (injectable so tests can capture it; defaults to stdout).
 */
function printLevelOrder<T>(root: Node<T> | null, write: (s: string) => void = (s) => void process.stdout.write(s)): void {
  const flat = levelOrder(root)
    .flat()
    .map(String)
    .join(", ");
  write(flat + "\n");
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java-style List.toString() for nested lists: [[1], [2, 3]]. */
function fmt(value: unknown): string {
  return Array.isArray(value) ? `[${value.map(fmt).join(", ")}]` : String(value);
}

function sameLevels(a: number[][], b: number[][]): boolean {
  return a.length === b.length && a.every((level, i) => level.length === b[i].length && level.every((v, j) => v === b[i][j]));
}

function main(): void {
  //   1
  //  / \
  // 2   3
  //    / \
  //   4   5
  const tree = new Node(1, new Node(2), new Node(3, new Node(4), new Node(5)));

  const result1 = levelOrder(tree);
  check(
    1,
    sameLevels(result1, [[1], [2, 3], [4, 5]]),
    `Levels | Expected: [[1], [2, 3], [4, 5]], Got: ${fmt(result1)}`,
  );

  const flat: number[] = [];
  for (const level of result1) {
    flat.push(...level);
  }
  check(
    2,
    sameLevels([flat], [[1, 2, 3, 4, 5]]),
    `Flattened order | Expected: [1, 2, 3, 4, 5], Got: ${fmt(flat)}`,
  );

  const result3 = levelOrder<number>(null);
  check(3, result3.length === 0, `Empty tree | Expected: [], Got: ${fmt(result3)}`);

  let printed = "";
  printLevelOrder(tree, (s) => {
    printed += s;
  });
  check(
    4,
    printed === "1, 2, 3, 4, 5\n",
    `Printed output | Expected: '1, 2, 3, 4, 5\\n', Got: '${printed.replace(/\n/g, "\\n")}'`,
  );

  const result5 = levelOrder(new Node(9));
  check(5, sameLevels(result5, [[9]]), `Single node | Expected: [[9]], Got: ${fmt(result5)}`);

  const chain = new Node(1, new Node(2, new Node(3), null), null);
  const result6 = levelOrder(chain);
  check(
    6,
    sameLevels(result6, [[1], [2], [3]]),
    `Left-skewed chain | Expected: [[1], [2], [3]], Got: ${fmt(result6)}`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
