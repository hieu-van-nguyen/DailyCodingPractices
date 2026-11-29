/*
 * This problem was asked by Morgan Stanley.
 *
 * In Ancient Greece, it was common to write text with the first line going
 * left to right, the second line going right to left, and continuing to go
 * back and forth. This style was called "boustrophedon".
 *
 * Given a binary tree, write an algorithm to print the nodes in
 * boustrophedon order.
 *
 * For example, given the following tree:
 *
 *        1
 *     /     \
 *   2         3
 *  / \       / \
 * 4   5     6   7
 *
 * You should return [1, 3, 2, 4, 5, 6, 7]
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
 * Level-order traversal in which every second level is read backwards. Process one whole level at a time
 * from a queue, collecting its values left to right; reverse that level's list when the level number is odd
 * (the first level, number 0, goes left to right; the next goes right to left; and so on). The levels are
 * concatenated into one list. An empty tree gives an empty list.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(w) for the widest level w, plus the output
 */
function boustrophedon(root: Node | null): number[] {
  const order: number[] = [];
  if (root === null) {
    return order;
  }

  let queue: Node[] = [root];
  let level = 0;
  while (queue.length > 0) {
    const values: number[] = [];
    const next: Node[] = [];
    for (const node of queue) {
      values.push(node.val);
      if (node.left !== null) {
        next.push(node.left);
      }
      if (node.right !== null) {
        next.push(node.right);
      }
    }
    if (level % 2 === 1) {
      values.reverse();
    }
    for (const v of values) {
      order.push(v);
    }
    queue = next;
    level++;
  }
  return order;
}

function walk(node: Node | null, depth: number, levels: Map<number, number[]>): void {
  if (node === null) {
    return;
  }
  let list = levels.get(depth);
  if (list === undefined) {
    list = [];
    levels.set(depth, list);
  }
  list.push(node.val);
  walk(node.left, depth + 1, levels);
  walk(node.right, depth + 1, levels);
}

/** Independent oracle: a depth-first walk groups values by depth; odd depths are reversed. */
function boustrophedonByDepth(root: Node | null): number[] {
  const levels = new Map<number, number[]>();
  walk(root, 0, levels);
  const result: number[] = [];
  const depths = [...levels.keys()].sort((a, b) => a - b);
  for (const depth of depths) {
    const values = [...(levels.get(depth) as number[])];
    if (depth % 2 === 1) {
      values.reverse();
    }
    for (const v of values) {
      result.push(v);
    }
  }
  return result;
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

function fmtList(values: number[]): string {
  return `[${values.join(", ")}]`;
}

function sameList(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

let nextLabel = 0;

function randomTree(rng: () => number, depth: number): Node | null {
  if (depth === 0 || rng() < 0.25) {
    return null;
  }
  const label = nextLabel++;
  const left = randomTree(rng, depth - 1);
  const right = randomTree(rng, depth - 1);
  return new Node(label, left, right);
}

function main(): void {
  const tree = new Node(1, new Node(2, new Node(4), new Node(5)), new Node(3, new Node(6), new Node(7)));
  let result = boustrophedon(tree);
  check(1, sameList(result, [1, 3, 2, 4, 5, 6, 7]),
    `prompt example | Expected: [1, 3, 2, 4, 5, 6, 7], Got: ${fmtList(result)}`);

  check(2, boustrophedon(null).length === 0, "empty tree");
  check(3, sameList(boustrophedon(new Node(9)), [9]), "single node");

  // Four levels: level 3 is odd, so it is reversed again.
  const perfect = new Node(
    1,
    new Node(2, new Node(4, new Node(8), new Node(9)), new Node(5, new Node(10), new Node(11))),
    new Node(3, new Node(6, new Node(12), new Node(13)), new Node(7, new Node(14), new Node(15))),
  );
  result = boustrophedon(perfect);
  const expected = [1, 3, 2, 4, 5, 6, 7, 15, 14, 13, 12, 11, 10, 9, 8];
  check(4, sameList(result, expected),
    `four levels: left-to-right, right-to-left, left-to-right, right-to-left | Got: ${fmtList(result)}`);

  const leftChain = new Node(1, new Node(2, new Node(3, new Node(4), null), null), null);
  const rightChain = new Node(1, null, new Node(2, null, new Node(3)));
  const ok = sameList(boustrophedon(leftChain), [1, 2, 3, 4]) && sameList(boustrophedon(rightChain), [1, 2, 3]);
  check(5, ok, "chains have one node per level, so the order is unchanged");

  const uneven = new Node(1, new Node(2, null, new Node(5)), new Node(3, new Node(6), null));
  result = boustrophedon(uneven);
  check(6, sameList(result, [1, 3, 2, 5, 6]),
    `missing children are skipped, levels stay aligned | Got: ${fmtList(result)}`);

  const rng = mulberry32(77);
  let bad = 0;
  for (let round = 0; round < 400; round++) {
    const t = randomTree(rng, 6);
    if (!sameList(boustrophedon(t), boustrophedonByDepth(t))) {
      bad++;
    }
  }
  check(7, bad === 0, `400 seeded random trees match the depth-grouped oracle | Bad: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
