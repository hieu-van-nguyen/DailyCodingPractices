/*
 * This problem was asked by Yelp.
 *
 * The horizontal distance of a binary tree node describes how far left or
 * right the node will be when the tree is printed out.
 *
 * More rigorously, we can define it as follows:
 *
 * - The horizontal distance of the root is 0.
 * - The horizontal distance of a left child is hd(parent) - 1.
 * - The horizontal distance of a right child is hd(parent) + 1.
 *
 * For example, for the following tree, hd(1) = -2, and hd(6) = 0.
 *
 *              5
 *           /     \
 *         3         7
 *       /  \      /   \
 *     1     4    6     9
 *    /                /
 *   0                8
 *
 * The bottom view of a tree, then, consists of the lowest node at each
 * horizontal distance. If there are two nodes at the same depth and
 * horizontal distance, either is acceptable.
 *
 * For this tree, for example, the bottom view could be [0, 1, 3, 6, 8, 9].
 *
 * Given the root to a binary tree, return its bottom view.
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

interface Entry {
  node: Node;
  distance: number;
}

/**
 * Breadth-first traversal, tracking each node's horizontal distance. Levels are visited from the top down,
 * so simply overwriting the entry for a distance with every newer node leaves the deepest node there. When
 * two nodes tie on depth and distance, the one later in left-to-right order wins (in the prompt's tree that
 * is 6, not 4, matching the prompt's sample output; either is acceptable). The result lists the values from
 * the leftmost distance to the rightmost.
 *
 * Time Complexity: O(n + w log w) for w distinct distances (the sorted keys)
 * Space Complexity: O(n)
 */
function bottomView(root: Node | null): number[] {
  if (root === null) {
    return [];
  }

  const lowest = new Map<number, number>();
  const queue: Entry[] = [{ node: root, distance: 0 }];
  let head = 0;
  while (head < queue.length) {
    const entry = queue[head++];
    lowest.set(entry.distance, entry.node.val);
    if (entry.node.left !== null) {
      queue.push({ node: entry.node.left, distance: entry.distance - 1 });
    }
    if (entry.node.right !== null) {
      queue.push({ node: entry.node.right, distance: entry.distance + 1 });
    }
  }
  const distances = [...lowest.keys()].sort((a, b) => a - b);
  return distances.map((d) => lowest.get(d) as number);
}

function walk(node: Node | null, distance: number, depth: number, byDistance: Map<number, number[][]>): void {
  if (node === null) {
    return;
  }
  let list = byDistance.get(distance);
  if (list === undefined) {
    list = [];
    byDistance.set(distance, list);
  }
  list.push([depth, node.val]);
  walk(node.left, distance - 1, depth + 1, byDistance);
  walk(node.right, distance + 1, depth + 1, byDistance);
}

/**
 * Independent oracle: for every horizontal distance, ALL values at the maximum depth (a DFS records
 * (distance, depth, value) for every node). Returns the list of those sets ordered by distance.
 */
function acceptableBottomViews(root: Node | null): Set<number>[] {
  const byDistance = new Map<number, number[][]>();
  walk(root, 0, 0, byDistance);
  const views: Set<number>[] = [];
  const distances = [...byDistance.keys()].sort((a, b) => a - b);
  for (const distance of distances) {
    const entries = byDistance.get(distance) as number[][];
    let deepest = -Infinity;
    for (const e of entries) {
      deepest = Math.max(deepest, e[0]);
    }
    const values = new Set<number>();
    for (const e of entries) {
      if (e[0] === deepest) {
        values.add(e[1]);
      }
    }
    views.push(values);
  }
  return views;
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

function fmtSets(sets: Set<number>[]): string {
  return `[${sets.map((s) => fmtList([...s].sort((a, b) => a - b))).join(", ")}]`;
}

function sameList(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function sameSet(a: Set<number>, b: Set<number>): boolean {
  if (a.size !== b.size) {
    return false;
  }
  for (const v of a) {
    if (!b.has(v)) {
      return false;
    }
  }
  return true;
}

let nextLabel = 0;

function randomTree(rng: () => number, depth: number): Node | null {
  if (depth === 0 || rng() < 0.3) {
    return null;
  }
  const label = nextLabel++;
  const left = randomTree(rng, depth - 1);
  const right = randomTree(rng, depth - 1);
  return new Node(label, left, right);
}

function main(): void {
  const tree = new Node(
    5,
    new Node(3, new Node(1, new Node(0), null), new Node(4)),
    new Node(7, new Node(6), new Node(9, new Node(8), null)),
  );
  let result = bottomView(tree);
  check(1, sameList(result, [0, 1, 3, 6, 8, 9]), `prompt example | Expected: [0, 1, 3, 6, 8, 9], Got: ${fmtList(result)}`);

  const acceptable = acceptableBottomViews(tree);
  const wanted = [[0], [1], [3], [4, 6], [8], [9]].map((v) => new Set(v));
  const ok = acceptable.length === wanted.length && acceptable.every((s, i) => sameSet(s, wanted[i]));
  check(2, ok, `the tie at distance 0 is between 4 and 6 (oracle) | Got: ${fmtSets(acceptable)}`);

  check(3, bottomView(null).length === 0, "empty tree");
  check(4, sameList(bottomView(new Node(1)), [1]), "single node");

  const leftChain = new Node(1, new Node(2, new Node(3), null), null);
  check(5, sameList(bottomView(leftChain), [3, 2, 1]),
    `left chain is one node per distance | Got: ${fmtList(bottomView(leftChain))}`);

  // 1 has children 2 and 3; 2's right child 4 and 3's left child 5 land on distance 0 with the root,
  // all at different depths: 4 and 5 (depth 2) hide the root and each other's tie.
  const crossing = new Node(1, new Node(2, null, new Node(4)), new Node(3, new Node(5), null));
  result = bottomView(crossing);
  check(6, sameList(result, [2, 5, 3]),
    `deeper nodes hide shallower ones at the same distance; later of a tie wins | Got: ${fmtList(result)}`);

  const rng = mulberry32(38);
  let bad = 0;
  for (let round = 0; round < 300; round++) {
    const root = randomTree(rng, 5);
    const view = bottomView(root);
    const expectedSets = acceptableBottomViews(root);
    let good = view.length === expectedSets.length;
    for (let i = 0; good && i < view.length; i++) {
      good = expectedSets[i].has(view[i]);
    }
    if (!good) {
      bad++;
    }
  }
  check(7, bad === 0, `300 seeded random trees: every distance holds a deepest node | Bad: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
