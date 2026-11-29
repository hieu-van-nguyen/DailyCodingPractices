/*
 * This problem was asked by Oracle.
 *
 * Given a binary search tree, find the floor and ceiling of a given integer.
 * The floor is the highest element in the tree less than or equal to an
 * integer, while the ceiling is the lowest element in the tree greater than
 * or equal to an integer.
 *
 * If either value does not exist, return null.
 */

export {};

class TreeNode {
  val: number;
  left: TreeNode | null;
  right: TreeNode | null;

  constructor(val: number, left: TreeNode | null = null, right: TreeNode | null = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/** The (floor, ceiling) pair; either component is null if no such element exists. */
class FloorCeiling {
  readonly floor: number | null;
  readonly ceiling: number | null;

  constructor(floor: number | null, ceiling: number | null) {
    this.floor = floor;
    this.ceiling = ceiling;
  }

  equals(other: FloorCeiling): boolean {
    return this.floor === other.floor && this.ceiling === other.ceiling;
  }

  toString(): string {
    return `FloorCeiling[floor=${this.floor}, ceiling=${this.ceiling}]`;
  }
}

/**
 * Walk down from the root once, remembering the best candidate seen. For the floor (the largest value
 * <= x): at a node with val <= x, the node is a candidate, and anything better must be larger, so go
 * right; at a node with val > x, the node is too big, so go left. The ceiling is the mirror image. Both
 * searches share the same descent, so one pass finds both, and an exact match ends it early
 * (floor = ceiling = x).
 *
 * Returns (floor, ceiling); either is null if no such element exists. The query may be any number (the
 * tree holds ints, so a non-integral x simply has no exact match).
 *
 * Time Complexity: O(h), h = height of the tree
 * Space Complexity: O(1)
 */
function floorAndCeiling(root: TreeNode | null, x: number): FloorCeiling {
  let floor: number | null = null;
  let ceiling: number | null = null;
  let node = root;
  while (node !== null) {
    if (node.val === x) {
      return new FloorCeiling(node.val, node.val);
    }
    if (node.val < x) {
      floor = node.val;
      node = node.right;
    } else {
      ceiling = node.val;
      node = node.left;
    }
  }
  return new FloorCeiling(floor, ceiling);
}

/** Plain BST insertion (used to build test trees); duplicates are ignored. */
function insert(root: TreeNode | null, value: number): TreeNode {
  if (root === null) {
    return new TreeNode(value);
  }
  let node: TreeNode = root;
  while (true) {
    if (value === node.val) {
      return root;
    }
    if (value < node.val) {
      if (node.left === null) {
        node.left = new TreeNode(value);
        return root;
      }
      node = node.left;
    } else {
      if (node.right === null) {
        node.right = new TreeNode(value);
        return root;
      }
      node = node.right;
    }
  }
}

/** Independent oracle: flatten the tree in order and scan the sorted values. */
function floorAndCeilingBySorting(root: TreeNode | null, x: number): FloorCeiling {
  const values: number[] = [];
  const stack: TreeNode[] = [];
  let node = root;
  while (stack.length > 0 || node !== null) {
    while (node !== null) {
      stack.push(node);
      node = node.left;
    }
    node = stack.pop() as TreeNode;
    values.push(node.val);
    node = node.right;
  }
  let below: number | null = null;
  let above: number | null = null;
  for (const v of values) {
    if (v <= x && (below === null || v > below)) {
      below = v;
    }
    if (v >= x && (above === null || v < above)) {
      above = v;
    }
  }
  return new FloorCeiling(below, above);
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

function shuffle<T>(list: T[], rng: () => number): void {
  for (let i = list.length - 1; i > 0; i--) {
    const j = nextInt(rng, i + 1);
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
}

function fc(floor: number | null, ceiling: number | null): FloorCeiling {
  return new FloorCeiling(floor, ceiling);
}

function main(): void {
  let root: TreeNode | null = null;
  for (const value of [8, 3, 10, 1, 6, 14, 4, 7, 13]) {
    root = insert(root, value);
  }

  const xs = [8, 5, 2, 0, 15, 11, 14, 1, -100, 9];
  const expecteds: FloorCeiling[] = [
    fc(8, 8), // exact match
    fc(4, 6),
    fc(1, 3),
    fc(null, 1), // below everything: no floor
    fc(14, null), // above everything: no ceiling
    fc(10, 13),
    fc(14, 14),
    fc(1, 1),
    fc(null, 1),
    fc(8, 10),
  ];
  let testNumber = 0;
  for (let i = 0; i < xs.length; i++) {
    testNumber++;
    const result = floorAndCeiling(root, xs[i]);
    check(testNumber, result.equals(expecteds[i]), `x=${xs[i]} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  testNumber++;
  check(testNumber, floorAndCeiling(null, 5).equals(fc(null, null)), "empty tree");
  testNumber++;
  const single = new TreeNode(5);
  const ok = floorAndCeiling(single, 5).equals(fc(5, 5)) && floorAndCeiling(single, 4).equals(fc(null, 5))
    && floorAndCeiling(single, 6).equals(fc(5, null));
  check(testNumber, ok, "single-node tree");

  testNumber++;
  const rng = mulberry32(122);
  const bad: number[] = [];
  for (let round = 0; round < 300; round++) {
    let tree: TreeNode | null = null;
    const pool: number[] = [];
    for (let v = -20; v < 40; v++) {
      pool.push(v);
    }
    shuffle(pool, rng);
    const count = nextInt(rng, 16);
    for (let i = 0; i < count; i++) {
      tree = insert(tree, pool[i]);
    }
    for (let x = -23; x < 43; x++) {
      if (!floorAndCeiling(tree, x).equals(floorAndCeilingBySorting(tree, x))) {
        bad.push(x);
      }
    }
  }
  check(testNumber, bad.length === 0,
    `300 seeded random BSTs, every x from -23 to 42: matches the flatten-and-scan oracle | Bad x: [${bad.slice(0, 3).join(", ")}]`);

  testNumber++;
  const deep = new TreeNode(0);
  let node = deep;
  for (let value = 1; value < 100_000; value++) {
    node.right = new TreeNode(value);
    node = node.right;
  }
  check(testNumber, floorAndCeiling(deep, 77_777.5).equals(fc(77_777, 77_778)),
    "a 100000-node degenerate (linked-list shaped) tree is searched without recursion");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
