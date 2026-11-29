/*
 * This problem was asked by Yext.
 *
 * Two nodes in a binary tree can be called cousins if they are on the same
 * level of the tree but have different parents. For example, in the
 * following diagram 4 and 6 are cousins.
 *
 *     1
 *    / \
 *   2   3
 *  / \   \
 * 4   5   6
 *
 * Given a binary tree and a particular node, find all cousins of that node.
 */

export {};

class TreeNode {
  readonly val: number;
  left: TreeNode | null;
  right: TreeNode | null;

  constructor(val: number, left: TreeNode | null = null, right: TreeNode | null = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/**
 * Level-order (breadth-first) search that remembers each node's parent. Process the tree one level at a time;
 * when the level containing `target` is reached, its cousins are all the other nodes of that level whose
 * parent is not target's parent. The search stops as soon as that level is complete, so deeper levels are
 * never visited.
 *
 * `target` is a node of the tree, matched by identity (so equal values elsewhere in the tree are not
 * confused with it). Siblings are not cousins, and the root, which has no level-mates, has none. Cousins are
 * returned left to right. Throws an Error if the node is not in the tree.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(w), w = the widest level
 */
function findCousins(root: TreeNode | null, target: TreeNode): TreeNode[] {
  let level: TreeNode[] = [];
  let parents: (TreeNode | null)[] = [];
  if (root !== null) {
    level.push(root);
    parents.push(null);
  }
  while (level.length > 0) {
    let targetParent: TreeNode | null = null;
    let found = false;
    for (let i = 0; i < level.length; i++) {
      if (level[i] === target) {
        found = true;
        targetParent = parents[i];
        break;
      }
    }
    if (found) {
      const cousins: TreeNode[] = [];
      for (let i = 0; i < level.length; i++) {
        if (level[i] !== target && parents[i] !== targetParent) {
          cousins.push(level[i]);
        }
      }
      return cousins;
    }
    const nextLevel: TreeNode[] = [];
    const nextParents: (TreeNode | null)[] = [];
    for (const node of level) {
      for (const child of [node.left, node.right]) {
        if (child !== null) {
          nextLevel.push(child);
          nextParents.push(node);
        }
      }
    }
    level = nextLevel;
    parents = nextParents;
  }
  throw new Error("target is not in the tree");
}

interface Info {
  readonly parent: TreeNode | null;
  readonly depth: number;
}

/** Independent oracle: record every node's depth and parent with a recursive walk, then filter. */
function findCousinsByDepthMap(root: TreeNode | null, target: TreeNode): TreeNode[] {
  const info = new Map<TreeNode, Info>();
  walk(root, null, 0, info);
  const targetInfo = info.get(target);
  if (targetInfo === undefined) {
    throw new Error("target is not in the tree");
  }
  const result: TreeNode[] = [];
  for (const [node, other] of info) {
    if (other.depth === targetInfo.depth && other.parent !== targetInfo.parent && node !== target) {
      result.push(node);
    }
  }
  return result;
}

function walk(node: TreeNode | null, parent: TreeNode | null, depth: number, info: Map<TreeNode, Info>): void {
  if (node === null) {
    return;
  }
  info.set(node, { parent, depth });
  walk(node.left, node, depth + 1, info);
  walk(node.right, node, depth + 1, info);
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Seeded PRNG returning values in [0, 1) (the stream differs from Java's Random). */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

function values(nodes: TreeNode[]): number[] {
  return nodes.map((node) => node.val).sort((a, b) => a - b);
}

function fmt(items: number[] | string[]): string {
  return `[${items.join(", ")}]`;
}

function sameList(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function identitySet(nodes: TreeNode[]): Set<TreeNode> {
  return new Set(nodes);
}

function sameSet(a: Set<TreeNode>, b: Set<TreeNode>): boolean {
  if (a.size !== b.size) {
    return false;
  }
  for (const item of a) {
    if (!b.has(item)) {
      return false;
    }
  }
  return true;
}

function main(): void {
  const n4 = new TreeNode(4);
  const n5 = new TreeNode(5);
  const n6 = new TreeNode(6);
  const n2 = new TreeNode(2, n4, n5);
  const n3 = new TreeNode(3, null, n6);
  const root = new TreeNode(1, n2, n3);

  check(1, sameList(values(findCousins(root, n4)), [6]),
    `prompt example: 4 and 6 are cousins | Got: ${fmt(values(findCousins(root, n4)))}`);
  check(2, sameList(values(findCousins(root, n6)), [4, 5]), "6's cousins are 4 and 5");
  check(3, sameList(values(findCousins(root, n5)), [6]), "5's cousin is 6; its sibling 4 is not");
  check(4, findCousins(root, n2).length === 0 && findCousins(root, n3).length === 0,
    "2 and 3 are siblings, not cousins");
  check(5, findCousins(root, root).length === 0, "the root has no cousins");
  check(6, sameList(findCousins(root, n6).map((node) => node.val), [4, 5]), "cousins come out left to right");

  const leaf = new TreeNode(1);
  check(7, findCousins(leaf, leaf).length === 0, "single-node tree");

  const stranger = new TreeNode(4);
  const errors: string[] = [];
  const trees: (TreeNode | null)[] = [root, null];
  for (const tree of trees) {
    try {
      findCousins(tree, stranger);
      errors.push("accepted");
    } catch (e: unknown) {
      // expected
    }
  }
  check(8, errors.length === 0,
    "a node that is not in the tree (even one with an equal value) raises an Error");

  const a = new TreeNode(7);
  const b = new TreeNode(7);
  const twinRoot = new TreeNode(0, new TreeNode(1, a, null), new TreeNode(2, b, null));
  const forA = findCousins(twinRoot, a);
  const forB = findCousins(twinRoot, b);
  let ok = forA.length === 1 && forA[0] === b && forB.length === 1 && forB[0] === a;
  check(9, ok, "nodes with equal values are told apart by identity");

  const rng = mulberry32(106);
  const bad: string[] = [];
  let nonempty = 0;
  for (let round = 0; round < 400; round++) {
    const size = 1 + nextInt(rng, 14);
    const nodes: TreeNode[] = [];
    let treeRoot: TreeNode | null = null;
    for (let value = 0; value < size; value++) {
      const node = new TreeNode(value);
      nodes.push(node);
      if (treeRoot === null) {
        treeRoot = node;
        continue;
      }
      while (true) {
        const parent = nodes[nextInt(rng, nodes.length - 1)];
        const left = rng() < 0.5;
        if ((left ? parent.left : parent.right) === null) {
          if (left) {
            parent.left = node;
          } else {
            parent.right = node;
          }
          break;
        }
      }
    }
    for (const node of nodes) {
      const found = findCousins(treeRoot, node);
      if (found.length > 0) {
        nonempty++;
      }
      const oracle = findCousinsByDepthMap(treeRoot, node);
      if (found.length !== oracle.length || !sameSet(identitySet(found), identitySet(oracle))) {
        bad.push(`${node.val}->${fmt(values(found))}`);
      }
    }
  }
  ok = bad.length === 0 && nonempty > 200;
  check(10, ok, `every node of 400 seeded random trees matches the depth-map oracle (${nonempty} non-empty answers) | Bad: ${fmt(bad.slice(0, 2))}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
