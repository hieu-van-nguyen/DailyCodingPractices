/*
 * This problem was asked by Fitbit.
 *
 * Given a linked list, rearrange the node values such that they appear in
 * alternating low -> high -> low -> high ... form. For example, given
 * 1 -> 2 -> 3 -> 4 -> 5, you should return 1 -> 3 -> 2 -> 5 -> 4
 */

export {};

class ListNode {
  val: number;
  next: ListNode | null;

  constructor(val: number, next: ListNode | null = null) {
    this.val = val;
    this.next = next;
  }
}

/**
 * One pass, swapping values locally. Walk the list with the position i of each node: nodes at even positions
 * must be <= their successor, nodes at odd positions >= their successor. When a pair is the wrong way
 * round, swap the two values. A swap never breaks the pair before it: if position i is odd and was <= its
 * successor but we swap them, the new value at i is the larger one, still >= the node before it (that
 * node, at an even position, was <= the old value, and the new value is larger still). Only the node
 * values move, so the nodes themselves stay linked as they were, and the same list (head) is returned.
 *
 * For 1 -> 2 -> 3 -> 4 -> 5 this gives exactly the prompt's 1 -> 3 -> 2 -> 5 -> 4. Equal values are
 * allowed (non-strict).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function alternateLowHigh(head: ListNode | null): ListNode | null {
  let node = head;
  let position = 0;
  while (node !== null && node.next !== null) {
    const outOfOrder = position % 2 === 0 ? node.val > node.next.val : node.val < node.next.val;
    if (outOfOrder) {
      const tmp = node.val;
      node.val = node.next.val;
      node.next.val = tmp;
    }
    node = node.next;
    position++;
  }
  return head;
}

function fromList(...values: number[]): ListNode | null {
  let head: ListNode | null = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new ListNode(values[i], head);
  }
  return head;
}

function toList(head: ListNode | null): number[] {
  const values: number[] = [];
  while (head !== null) {
    values.push(head.val);
    head = head.next;
  }
  return values;
}

function isAlternating(values: number[]): boolean {
  for (let i = 0; i + 1 < values.length; i++) {
    const a = values[i];
    const b = values[i + 1];
    if (i % 2 === 0 ? a > b : a < b) {
      return false;
    }
  }
  return true;
}

function sorted(values: number[]): number[] {
  return values.slice().sort((x, y) => x - y);
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java List toString style: [1, 2]. */
function fmt(values: number[]): string {
  return `[${values.join(", ")}]`;
}

function sameArray(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** Seeded PRNG (mulberry32) returning values in [0, 1). */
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

function main(): void {
  let head = fromList(1, 2, 3, 4, 5);
  let result = toList(alternateLowHigh(head));
  check(1, sameArray(result, [1, 3, 2, 5, 4]), `prompt example | Expected: [1, 3, 2, 5, 4], Got: ${fmt(result)}`);

  head = fromList();
  check(2, alternateLowHigh(head) === null, "empty list");
  check(3, sameArray(toList(alternateLowHigh(fromList(7))), [7]), "single node");

  result = toList(alternateLowHigh(fromList(5, 4, 3, 2, 1)));
  check(4, isAlternating(result) && sameArray(sorted(result), [1, 2, 3, 4, 5]), `descending input | Got: ${fmt(result)}`);

  result = toList(alternateLowHigh(fromList(2, 2, 2, 2)));
  check(5, sameArray(result, [2, 2, 2, 2]), `equal values are fine | Got: ${fmt(result)}`);

  const h = fromList(3, 1, 2) as ListNode;
  const nodesBefore: ListNode[] = [h, h.next as ListNode, (h.next as ListNode).next as ListNode];
  const returned = alternateLowHigh(h) as ListNode;
  const nodesAfter: ListNode[] = [returned, returned.next as ListNode, (returned.next as ListNode).next as ListNode];
  const ok = returned === h && nodesBefore[0] === nodesAfter[0] && nodesBefore[1] === nodesAfter[1]
    && nodesBefore[2] === nodesAfter[2] && isAlternating(toList(returned));
  check(6, ok, `only values move: same head and same node objects in the same order | Got: ${fmt(toList(returned))}`);

  const rng = mulberry32(75);
  const nextInt = (n: number): number => Math.floor(rng() * n);
  const bad: number[][] = [];
  for (let round = 0; round < 500; round++) {
    const values: number[] = [];
    const count = nextInt(13);
    for (let i = 0; i < count; i++) {
      values.push(nextInt(10));
    }
    const original = toList(fromList(...values));
    const out = toList(alternateLowHigh(fromList(...values)));
    if (!isAlternating(out) || !sameArray(sorted(out), sorted(original))) {
      bad.push(original);
    }
  }
  check(7, bad.length === 0, `500 seeded random lists end low-high-low-high with the same values | Bad: [${
    bad.slice(0, 2).map(fmt).join(", ")}]`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
