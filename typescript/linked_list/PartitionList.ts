/*
 * This problem was asked by LinkedIn.
 *
 * Given a linked list of numbers and a pivot k, partition the linked list
 * so that all nodes less than k come before nodes greater than or equal to
 * k.
 *
 * For example, given the linked list 5 -> 1 -> 8 -> 0 -> 3 and k = 3, the
 * solution could be 1 -> 0 -> 5 -> 8 -> 3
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
 * Build two chains while walking the list once: nodes with val < k go onto `before`, the rest onto
 * `after`, each appended at its tail, then the two chains are joined. Appending in order makes the
 * partition stable: nodes keep their original relative order inside each group, which gives exactly the
 * prompt's 1 -> 0 -> 5 -> 8 -> 3. Nodes are relinked, not copied, and the tail of `after` is cut so no
 * cycle is left behind.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function partition(head: ListNode | null, k: number): ListNode | null {
  const beforeHead = new ListNode(0); // dummy heads
  const afterHead = new ListNode(0);
  let before: ListNode = beforeHead;
  let after: ListNode = afterHead;

  let node: ListNode | null = head;
  while (node !== null) {
    if (node.val < k) {
      before.next = node;
      before = node;
    } else {
      after.next = node;
      after = node;
    }
    node = node.next;
  }

  after.next = null;
  before.next = afterHead.next;
  return beforeHead.next;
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

function nodesOf(head: ListNode | null): ListNode[] {
  const nodes: ListNode[] = [];
  while (head !== null) {
    nodes.push(head);
    head = head.next;
  }
  return nodes;
}

// --- Test Suite ---

// Small seeded PRNG (the stream differs from java.util.Random).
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

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

function fmt(values: number[]): string {
  return "[" + values.join(", ") + "]";
}

function sameArray(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const inputs: number[][] = [
    [5, 1, 8, 0, 3],
    [],
    [1, 2, 3], // everything is smaller
    [4, 5, 6], // nothing is smaller
    [3, 3, 3], // equal to the pivot goes after
    [3, 1, 2],
    [1],
    [9, 1, 9, 1, 5, 0], // stable within each group
  ];
  const ks: number[] = [3, 3, 10, 1, 3, 3, 1, 5];
  const expecteds: number[][] = [
    [1, 0, 5, 8, 3], [], [1, 2, 3], [4, 5, 6], [3, 3, 3], [1, 2, 3], [1], [1, 1, 0, 9, 9, 5],
  ];

  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = toList(partition(fromList(inputs[i]), ks[i]));
    const expected = toList(fromList(expecteds[i]));
    check(number, sameArray(result, expected), `${fmt(inputs[i])}, k=${ks[i]} | Expected: ${fmt(expected)}, Got: ${fmt(result)}`);
  }

  number++;
  const head = fromList([5, 1, 8, 0, 3]);
  const originals = new Set<ListNode>(nodesOf(head)); // reference identity
  const resultNodes = nodesOf(partition(head, 3));
  const resultSet = new Set<ListNode>(resultNodes);
  const sameSet = resultSet.size === originals.size && [...resultSet].every((n) => originals.has(n));
  const ok = sameSet && resultNodes.length === 5;
  check(number, ok, "the same node objects are relinked, none lost or duplicated");

  number++;
  const rng = mulberry32(34);
  const bad: string[] = [];
  for (let round = 0; round < 300; round++) {
    const values: number[] = new Array<number>(nextInt(rng, 11)).fill(0);
    for (let i = 0; i < values.length; i++) {
      values[i] = nextInt(rng, 10);
    }
    const k = nextInt(rng, 11);
    const expected: number[] = []; // stable oracle
    for (const v of values) {
      if (v < k) {
        expected.push(v);
      }
    }
    for (const v of values) {
      if (v >= k) {
        expected.push(v);
      }
    }
    if (!sameArray(toList(partition(fromList(values), k)), expected)) {
      bad.push(`${fmt(values)}, k=${k}`);
    }
  }
  check(number, bad.length === 0, `300 seeded random lists match the stable-partition oracle | Bad: [${bad.slice(0, 2).join(", ")}]`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
