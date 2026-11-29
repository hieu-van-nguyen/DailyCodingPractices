/*
 * This problem was asked by Google.
 *
 * Given the head of a singly linked list, reverse it in-place.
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

/**
 * Walk the list once, at each step redirecting the current node's `next` pointer back to the previous
 * node instead of forward, using three rolling pointers (prev, current, next) so the forward link isn't lost
 * before it's followed. Returns the new head (the old tail), or null for an empty list.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function reverseList(head: ListNode | null): ListNode | null {
  let prev: ListNode | null = null;
  let current: ListNode | null = head;

  while (current !== null) {
    const nextNode: ListNode | null = current.next;
    current.next = prev;
    prev = current;
    current = nextNode;
  }

  return prev;
}

function toList(head: ListNode | null): number[] {
  const values: number[] = [];
  while (head !== null) {
    values.push(head.val);
    head = head.next;
  }
  return values;
}

function fromList(values: number[]): ListNode | null {
  const dummy = new ListNode(0);
  let tail: ListNode = dummy;
  for (const v of values) {
    tail.next = new ListNode(v);
    tail = tail.next;
  }
  return dummy.next;
}

// --- Test Suite ---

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
  const inputs: number[][] = [[1, 2, 3, 4, 5], [1], [], [1, 2]];
  const expecteds: number[][] = [[5, 4, 3, 2, 1], [1], [], [2, 1]];
  for (let i = 0; i < inputs.length; i++) {
    const reversedHead = reverseList(fromList(inputs[i]));
    const result = toList(reversedHead);
    const expected = [...expecteds[i]];
    check(i + 1, sameArray(result, expected), `Input: ${fmt(inputs[i])} | Expected: ${fmt(expected)}, Got: ${fmt(result)}`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
