/*
 * This problem was asked by Google.
 *
 * Given a singly linked list and an integer k, remove the kth last element
 * from the list. k is guaranteed to be smaller than the length of the list.
 *
 * The list is very long, so making more than one pass is prohibitively
 * expensive.
 *
 * Do this in constant space and in one pass.
 *
 * This problem was asked by Amazon.
 *
 * Given a linked list and an integer k, remove the k-th node from the end of the list and return the head of the list.
 *
 * k is guaranteed to be smaller than the length of the list.
 *
 * Do this in one pass.
 *
 * (The second prompt guarantees k is smaller than the length, so the head is never removed there, but removeKthFromEnd also handles k equal to the length.)
 */

export {};

class Node {
  val: number;
  next: Node | null;

  constructor(val: number, next: Node | null = null) {
    this.val = val;
    this.next = next;
  }
}

/**
 * Two pointers separated by a k-node gap: advance `fast` k steps ahead first, then move `fast`
 * and `slow` together until `fast` falls off the end. `slow` then sits just before the node
 * to remove. A dummy node in front of `head` lets this handle removing the head itself (k equal to the
 * list length) without a special case. Precondition (as in the prompts): 1 <= k <= length; otherwise
 * an Error is thrown (Java: NullPointerException).
 *
 * Time Complexity: O(n), single pass
 * Space Complexity: O(1)
 */
function removeKthFromEnd(head: Node | null, k: number): Node | null {
  const dummy = new Node(0, head);
  let fast: Node = dummy;

  for (let i = 0; i < k; i++) {
    if (fast.next === null) {
      throw new Error("k must be between 1 and the length of the list");
    }
    fast = fast.next;
  }

  let slow: Node = dummy;
  while (fast.next !== null) {
    fast = fast.next;
    slow = slow.next as Node;
  }

  if (slow.next === null) {
    throw new Error("k must be between 1 and the length of the list");
  }
  slow.next = slow.next.next;
  return dummy.next;
}

function toList(head: Node | null): number[] {
  const values: number[] = [];
  while (head !== null) {
    values.push(head.val);
    head = head.next;
  }
  return values;
}

function fromList(values: number[]): Node | null {
  const dummy = new Node(0);
  let current: Node = dummy;
  for (const v of values) {
    current.next = new Node(v);
    current = current.next;
  }
  return dummy.next;
}

/** Independent oracle: copy the values to a list, delete the element k from the end, and rebuild. */
function removeKthFromEndByListing(head: Node | null, k: number): Node | null {
  const values = toList(head);
  values.splice(values.length - k, 1);
  const dummy = new Node(0);
  let current: Node = dummy;
  for (const v of values) {
    current.next = new Node(v);
    current = current.next;
  }
  return dummy.next;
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
  const inputs: number[][] = [[1, 2, 3, 4, 5], [1, 2, 3, 4, 5], [1, 2, 3, 4, 5], [1], [1, 2]];
  const ks: number[] = [2, 1, 5, 1, 2];
  const expecteds: number[][] = [
    [1, 2, 3, 5], // remove 4 (2nd from end)
    [1, 2, 3, 4], // remove tail
    [2, 3, 4, 5], // remove head
    [], // remove the only node
    [2], // remove head of a 2-node list
  ];

  for (let i = 0; i < inputs.length; i++) {
    const head = fromList(inputs[i]);
    const resultHead = removeKthFromEnd(head, ks[i]);
    const result = toList(resultHead);
    const expected = toList(fromList(expecteds[i]));
    check(i + 1, sameArray(result, expected), `Input: ${fmt(inputs[i])}, k=${ks[i]} | Expected: ${fmt(expected)}, Got: ${fmt(result)}`);
  }

  // --- second prompt: return the head after removing the k-th node from the end ---
  const head = fromList([1, 2, 3, 4, 5]);
  const newHead = removeKthFromEnd(head, 3);
  check(
    6,
    sameArray(toList(newHead), [1, 2, 4, 5]) && newHead === head,
    `second prompt: the head of the list is returned (the same node when it is not the one removed) | Got: ${fmt(toList(newHead))}`,
  );

  const rng = mulberry32(398);
  const bad: string[] = [];
  for (let round = 0; round < 1000; round++) {
    const values: number[] = new Array<number>(2 + nextInt(rng, 11)).fill(0);
    for (let i = 0; i < values.length; i++) {
      values[i] = nextInt(rng, 10);
    }
    const k = 1 + nextInt(rng, values.length - 1); // smaller than the length, as the second prompt guarantees
    if (!sameArray(toList(removeKthFromEnd(fromList(values), k)), toList(removeKthFromEndByListing(fromList(values), k)))) {
      bad.push(`${fmt(values)}, k=${k}`);
    }
  }
  check(7, bad.length === 0, `1000 seeded random lists and k values match deleting from a list | Bad: [${bad.slice(0, 1).join(", ")}]`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
