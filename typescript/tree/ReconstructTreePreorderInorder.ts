/*
 * This problem was asked by Google.
 *
 * Given pre-order and in-order traversals of a binary tree, write a
 * function to reconstruct the tree.
 *
 * For example, given the following preorder traversal:
 *
 * [a, b, d, e, c, f, g]
 *
 * And the following inorder traversal:
 *
 * [d, b, e, a, f, c, g]
 *
 * You should return the following tree:
 *
 *     a
 *    / \
 *   b   c
 *  / \ / \
 * d  e f  g
 */

export {};

class NoSuchElementError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NoSuchElementError";
  }
}

class Node<T> {
  readonly val: T;
  left: Node<T> | null;
  right: Node<T> | null;

  constructor(val: T, left: Node<T> | null = null, right: Node<T> | null = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

interface BuildFrame<T> {
  node: Node<T>;
  mid: number;
  low: number;
  high: number;
  stage: number;
}

/**
 * The first element of `preorder` is always the current subtree's root. Its position in `inorder`
 * splits that traversal into the left subtree's in-order sequence (everything before it) and the right
 * subtree's (everything after), and their sizes tell us exactly how to split the remaining `preorder`
 * slice the same way. A precomputed value -> index map turns each lookup into an O(1) operation instead of a
 * linear scan.
 *
 * Values must be distinct. A value of `preorder` missing from `inorder`, or a preorder that runs
 * out before the in-order ranges are exhausted, throws NoSuchElementError (Python's KeyError /
 * StopIteration). The construction uses an explicit stack (not recursion), so the tree height does not
 * threaten the JavaScript call stack.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function buildTree<T>(preorder: T[], inorder: T[]): Node<T> | null {
  const indexOf = new Map<T, number>();
  for (let i = 0; i < inorder.length; i++) {
    indexOf.set(inorder[i], i);
  }

  let next = 0;
  const makeFrame = (low: number, high: number): BuildFrame<T> => {
    if (next >= preorder.length) {
      throw new NoSuchElementError("preorder is exhausted");   // preorder ran out
    }
    const rootVal = preorder[next++];
    const node = new Node<T>(rootVal);
    const mid = indexOf.get(rootVal);
    if (mid === undefined) {
      throw new NoSuchElementError(`value ${String(rootVal)} is not in the inorder traversal`);
    }
    return { node, mid, low, high, stage: 0 };
  };

  if (inorder.length === 0) {
    return null;
  }
  const rootFrame = makeFrame(0, inorder.length - 1);
  const stack: BuildFrame<T>[] = [rootFrame];
  while (stack.length > 0) {
    const frame = stack[stack.length - 1];
    if (frame.stage === 0) {
      frame.stage = 1;
      if (frame.low <= frame.mid - 1) {
        const child = makeFrame(frame.low, frame.mid - 1);
        frame.node.left = child.node;
        stack.push(child);
      }
    } else if (frame.stage === 1) {
      frame.stage = 2;
      if (frame.mid + 1 <= frame.high) {
        const child = makeFrame(frame.mid + 1, frame.high);
        frame.node.right = child.node;
        stack.push(child);
      }
    } else {
      stack.pop();
    }
  }
  return rootFrame.node;
}

function toPreorder<T>(root: Node<T> | null): T[] {
  const out: T[] = [];
  const stack: Node<T>[] = [];
  if (root !== null) {
    stack.push(root);
  }
  while (stack.length > 0) {
    const node = stack.pop() as Node<T>;
    out.push(node.val);
    if (node.right !== null) {
      stack.push(node.right);
    }
    if (node.left !== null) {
      stack.push(node.left);
    }
  }
  return out;
}

function toInorder<T>(root: Node<T> | null): T[] {
  const out: T[] = [];
  const stack: Node<T>[] = [];
  let node = root;
  while (node !== null || stack.length > 0) {
    while (node !== null) {
      stack.push(node);
      node = node.left;
    }
    const top = stack.pop() as Node<T>;
    out.push(top.val);
    node = top.right;
  }
  return out;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function fmt<T>(list: T[]): string {
  return "[" + list.map((x) => String(x)).join(", ") + "]";
}

function sameList<T>(a: T[], b: T[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      return false;
    }
  }
  return true;
}

function roundTrips<T>(number: number, preorder: T[], inorder: T[]): boolean {
  const tree = buildTree(preorder, inorder);
  const resultPre = toPreorder(tree);
  const resultIn = toInorder(tree);
  const ok = sameList(resultPre, preorder) && sameList(resultIn, inorder);
  check(number, ok, `preorder=${fmt(preorder)}, inorder=${fmt(inorder)} | Rebuilt preorder=${fmt(resultPre)}, inorder=${fmt(resultIn)}`);
  return ok;
}

function main(): void {
  roundTrips(1, ["a", "b", "d", "e", "c", "f", "g"], ["d", "b", "e", "a", "f", "c", "g"]);
  roundTrips(2, [1], [1]);
  roundTrips(3, [] as number[], [] as number[]);
  roundTrips(4, [1, 2, 3], [2, 1, 3]);     // balanced 3-node tree
  roundTrips(5, [1, 2, 3], [3, 2, 1]);     // entirely left-skewed

  // Extra: the prompt tree has the expected shape.
  const tree = buildTree(["a", "b", "d", "e", "c", "f", "g"], ["d", "b", "e", "a", "f", "c", "g"]);
  check(6, tree !== null && tree.val === "a" && tree.left?.val === "b" && tree.right?.val === "c"
      && tree.left?.left?.val === "d" && tree.left?.right?.val === "e"
      && tree.right?.left?.val === "f" && tree.right?.right?.val === "g",
    "prompt tree has the drawn shape");

  // Extra: inconsistent input is reported rather than silently accepted.
  let missing = false;
  try {
    buildTree([1, 2], [1, 3]);
  } catch (e: unknown) {
    missing = e instanceof NoSuchElementError;
  }
  let exhausted = false;
  try {
    buildTree([1], [1, 2]);
  } catch (e: unknown) {
    exhausted = e instanceof NoSuchElementError;
  }
  check(7, missing && exhausted, "value missing from inorder, or preorder too short -> NoSuchElementError");

  // Extra: a 100000-deep left-skewed tree (build and traversals are iterative).
  const n = 100_000;
  const pre: number[] = [];
  const inord: number[] = [];
  for (let i = 0; i < n; i++) {
    pre.push(n - i);
    inord.push(i + 1);
  }
  const deep = buildTree(pre, inord);
  const deepOk = sameList(toPreorder(deep), pre) && sameList(toInorder(deep), inord);
  check(8, deepOk, "100000-deep left-skewed tree rebuilds correctly");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
