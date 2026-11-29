/*
 * This problem was asked by Amazon.
 *
 * A tree is symmetric if its data and shape remain unchanged when it is
 * reflected about the root node. The following tree is an example:
 *
 *         4
 *       / | \
 *     3   5   3
 *   /           \
 * 9              9
 *
 * Given a k-ary tree, determine whether it is symmetric
 */

export {};

/** A k-ary tree node: a value and an ordered list of children. */
class KNode {
  readonly val: number;
  readonly children: KNode[];

  constructor(val: number, children: KNode[] | null = null) {
    this.val = val;
    this.children = children !== null ? children : [];
  }
}

/**
 * Reflecting a tree reverses the order of every node's children, at every level. The tree is symmetric when
 * that reflection gives back an equal tree, which means: the first child's subtree mirrors the last child's,
 * the second mirrors the second-to-last, and so on (a middle child must mirror itself). Walk matching pairs of
 * nodes with a stack: a pair must have the same value and the same number of children, and then child i of one
 * pairs with child (m - 1 - i) of the other. The root is paired with itself.
 *
 * A node's children are an ordered list, so a lone child has no left or right side; the prompt's picture
 * (one 9 on the left of one 3 and one on the right of the other) is therefore a symmetric tree. An empty tree
 * (null) is symmetric.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n) worst case for the stack
 */
function isSymmetric(root: KNode | null): boolean {
  if (root === null) {
    return true;
  }

  const stack: [KNode, KNode][] = [];
  stack.push([root, root]);
  while (stack.length > 0) {
    const [a, b] = stack.pop() as [KNode, KNode];
    if (a.val !== b.val || a.children.length !== b.children.length) {
      return false;
    }
    const count = a.children.length;
    for (let i = 0; i < count; i++) {
      stack.push([a.children[i] as KNode, b.children[count - 1 - i] as KNode]);
    }
  }
  return true;
}

/** Independent oracle: the reflected tree as a string, value(children reflected in reverse order). */
function mirrorShape(node: KNode | null): string {
  if (node === null) {
    return "None";
  }
  let sb = `(${node.val}, (`;
  for (let i = node.children.length - 1; i >= 0; i--) {
    sb += `${mirrorShape(node.children[i] as KNode)},`;
  }
  return sb + "))";
}

function plainShape(node: KNode | null): string {
  if (node === null) {
    return "None";
  }
  let sb = `(${node.val}, (`;
  for (const child of node.children) {
    sb += `${plainShape(child)},`;
  }
  return sb + "))";
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function n(val: number, ...kids: KNode[]): KNode {
  return new KNode(val, [...kids]);
}

function reflect(node: KNode): KNode {
  const kids: KNode[] = [];
  for (let i = node.children.length - 1; i >= 0; i--) {
    kids.push(reflect(node.children[i] as KNode));
  }
  return new KNode(node.val, kids);
}

/** Seeded PRNG (the stream differs from Java's Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, bound: number): number {
  return Math.floor(rng() * bound);
}

function randomTree(rng: () => number, depth: number, symmetric: boolean): KNode {
  const count = depth > 0 ? nextInt(rng, 4) : 0;
  let kids: KNode[] = [];
  for (let i = 0; i < count; i++) {
    kids.push(randomTree(rng, depth - 1, false));
  }
  if (symmetric && kids.length > 0) {
    const half = kids.slice(0, Math.floor(kids.length / 2));
    const combined: KNode[] = [...half];
    if (kids.length % 2 === 1) {
      combined.push(new KNode(nextInt(rng, 3), []));
    }
    for (let i = half.length - 1; i >= 0; i--) {
      combined.push(reflect(half[i] as KNode));
    }
    kids = combined;
  }
  return new KNode(nextInt(rng, 3), kids);
}

function main(): void {
  const promptTree = n(4, n(3, n(9)), n(5), n(3, n(9)));
  check(1, isSymmetric(promptTree), "prompt example | Expected: true");

  check(2, isSymmetric(null) && isSymmetric(n(1)), "empty tree and a single node");

  const differentValue = n(4, n(3, n(9)), n(5), n(3, n(8)));
  check(3, !isSymmetric(differentValue), "mirrored positions hold different data | Expected: false");

  const differentShape = n(4, n(3, n(9)), n(5), n(3));
  check(4, !isSymmetric(differentShape), "mirrored nodes have different shapes | Expected: false");

  let ok = isSymmetric(n(4, n(3), n(5, n(1), n(1)), n(3))) && !isSymmetric(n(4, n(3), n(5, n(1), n(2)), n(3)));
  check(5, ok, "the middle child must itself be symmetric (5[1,1] yes, 5[1,2] no)");

  check(6, !isSymmetric(n(1, n(2), n(3))), "children 2 and 3 do not mirror each other | Expected: false");
  check(7, isSymmetric(n(1, n(2), n(2), n(2), n(2))), "four equal children | Expected: true");

  const chain = n(0);
  let node = chain;
  for (let i = 1; i < 5000; i++) {
    const child = n(i);
    node.children.push(child);
    node = child;
  }
  check(8, isSymmetric(chain), "a 5000-deep chain of single children needs no recursion");

  const rng = mulberry32(56);
  const bad: string[] = [];
  const outcomes = new Set<boolean>();
  for (let round = 0; round < 400; round++) {
    const tree = randomTree(rng, 3, rng() < 0.5);
    const result = isSymmetric(tree);
    outcomes.add(result);
    if (result !== (mirrorShape(tree) === plainShape(tree))) {
      bad.push(plainShape(tree));
    }
  }
  ok = bad.length === 0 && outcomes.size === 2;
  check(9, ok, "400 seeded random trees equal the compare-with-reflected-copy oracle (both outcomes occur) | Bad: "
    + `[${bad.slice(0, 1).join(", ")}]`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
