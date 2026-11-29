/*
 * This problem was asked by Google.
 *
 * Given a linked list, sort it in O(n log n) time and constant space.
 *
 * For example, the linked list 4 -> 1 -> -3 -> 99 should become
 * -3 -> 1 -> 4 -> 99
 */

export {};

/** Singly linked list node. */
class ListNode {
  val: number;
  next: ListNode | null;

  constructor(val: number, next: ListNode | null = null) {
    this.val = val;
    this.next = next;
  }
}

/** Cuts the list after `size` nodes and returns the head of the rest. */
function split(head: ListNode | null, size: number): ListNode | null {
  for (let i = 0; i < size - 1; i++) {
    if (head === null) {
      break;
    }
    head = head.next;
  }
  if (head === null) {
    return null;
  }
  const rest = head.next;
  head.next = null;
  return rest;
}

/** Merges sorted lists a and b onto `tail`; returns the new tail. */
function merge(a: ListNode | null, b: ListNode | null, tail: ListNode): ListNode {
  while (a !== null && b !== null) {
    if (a.val <= b.val) {        // <= keeps equal values in their original order
      tail.next = a;
      a = a.next;
    } else {
      tail.next = b;
      b = b.next;
    }
    tail = tail.next;
  }
  tail.next = a !== null ? a : b;
  while (tail.next !== null) {
    tail = tail.next;
  }
  return tail;
}

/**
 * Bottom-up merge sort. A recursive merge sort would use O(log n) stack space; instead, merge runs of
 * length 1, then 2, then 4, ... in passes over the list, relinking nodes in place. That is O(n log n) time
 * with genuinely O(1) extra space (a few pointers). The sort is stable, and nodes are relinked, not copied.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(1)
 */
function sortList(head: ListNode | null): ListNode | null {
  if (head === null || head.next === null) {
    return head;
  }

  let length = 0;
  let node: ListNode | null = head;
  while (node !== null) {
    length++;
    node = node.next;
  }

  const dummy = new ListNode(0, head);
  for (let size = 1; size < length; size *= 2) {
    let current: ListNode | null = dummy.next;
    let tail: ListNode = dummy;
    while (current !== null) {
      const left: ListNode = current;
      const right = split(left, size);
      current = split(right, size);
      tail = merge(left, right, tail);
    }
  }
  return dummy.next;
}

function fromList(values: number[]): ListNode | null {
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

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java List.toString / Arrays.toString style: [1, 2]. */
function fmt(values: number[]): string {
  return `[${values.join(", ")}]`;
}

function sameList(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** Seeded PRNG (stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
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

function main(): void {
  const inputs: number[][] = [
    [4, 1, -3, 99], [], [5], [2, 1], [1, 2, 3, 4, 5], [5, 4, 3, 2, 1], [3, 3, 1, 1, 2],
    [7, 3, 9, 1, 8, 2, 6],   // not a power-of-two length
  ];
  const expecteds: number[][] = [
    [-3, 1, 4, 99], [], [5], [1, 2], [1, 2, 3, 4, 5], [1, 2, 3, 4, 5], [1, 1, 2, 3, 3], [1, 2, 3, 6, 7, 8, 9],
  ];
  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = toList(sortList(fromList(inputs[i])));
    check(number, sameList(result, expecteds[i]), `${fmt(inputs[i])} | Expected: ${fmt(expecteds[i])}, Got: ${fmt(result)}`);
  }

  // Stable and relinking: equal values keep their original node order, and the same node objects come back.
  number++;
  const a = new ListNode(1);
  const b = new ListNode(0);
  const c = new ListNode(1);
  a.next = b;
  b.next = c;
  const sortedHead = sortList(a);
  const nodes: ListNode[] = [];
  for (let n = sortedHead; n !== null; n = n.next) {
    nodes.push(n);
  }
  const ok = nodes.length === 3 && nodes[0] === b && nodes[1] === a && nodes[2] === c;
  check(number, ok, "stable, and relinks the original node objects");

  number++;
  const rng = mulberry32(11);
  const mismatches: number[][] = [];
  for (let round = 0; round < 200; round++) {
    const values: number[] = new Array<number>(nextInt(rng, 41)).fill(0);
    for (let i = 0; i < values.length; i++) {
      values[i] = nextInt(rng, 41) - 20;
    }
    const expected = [...values].sort((x, y) => x - y);
    if (!sameList(toList(sortList(fromList(values))), expected)) {
      mismatches.push([...values]);
    }
  }
  check(number, mismatches.length === 0, `200 seeded random lists match sorted() | Mismatches: [${mismatches.slice(0, 2).map(fmt).join(", ")}]`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
