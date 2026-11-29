/*
 * This problem was asked by Airbnb.
 *
 * Given a linked list and a positive integer k, rotate the list to the
 * right by k places.
 *
 * For example, given the linked list 7 -> 7 -> 3 -> 5 and k = 2, it should
 * become 3 -> 5 -> 7 -> 7.
 *
 * Given the linked list 1 -> 2 -> 3 -> 4 -> 5 and k = 3, it should become
 * 3 -> 4 -> 5 -> 1 -> 2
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
 * One pass finds the length n and the tail. Rotating right by k is the same as rotating by k mod n, so tie
 * the tail to the head to form a ring, walk n - (k mod n) nodes from the head to find the new tail, and cut
 * the ring just after it; the node after the cut is the new head. Nodes are relinked, not copied.
 *
 * k = 0 (or any multiple of the length) returns the list unchanged; a non-positive k also returns the list
 * unchanged, as in the Python version.
 *
 * (Java's long k is a number here: k stays far below 2^53 in every test.)
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function rotateRight(head: ListNode | null, k: number): ListNode | null {
  if (head === null || head.next === null || k <= 0) {
    return head;
  }

  let length = 1;
  let tail: ListNode = head;
  while (tail.next !== null) {
    tail = tail.next;
    length++;
  }

  const steps = k % length;
  if (steps === 0) {
    return head;
  }

  tail.next = head; // close into a ring
  let newTail: ListNode = head;
  for (let i = 0; i < length - steps - 1; i++) {
    newTail = newTail.next as ListNode;
  }
  const newHead = newTail.next;
  newTail.next = null; // open the ring again
  return newHead;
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
  const inputs: number[][] = [[7, 7, 3, 5], [1, 2, 3, 4, 5], [1, 2, 3], [1, 2, 3], [1, 2, 3], [1, 2, 3], [1], [], [1, 2]];
  const ks: number[] = [2, 3, 0, 3, 4, 1, 5, 2, 7];
  const expecteds: number[][] = [
    [3, 5, 7, 7], [3, 4, 5, 1, 2], [1, 2, 3], [1, 2, 3], [3, 1, 2], [3, 1, 2], [1], [], [2, 1],
  ];
  // 3 = a full turn, 4 = k larger than the length wraps
  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = toList(rotateRight(fromList(inputs[i]), ks[i]));
    check(number, sameArray(result, expecteds[i]), `${fmt(inputs[i])}, k=${ks[i]} | Expected: ${fmt(expecteds[i])}, Got: ${fmt(result)}`);
  }

  number++;
  const nodes = fromList([1, 2, 3, 4]) as ListNode;
  const a = nodes;
  const c = (nodes.next as ListNode).next as ListNode;
  const d = c.next as ListNode;
  const newHead = rotateRight(nodes, 1);
  check(number, newHead === d && d.next === a && c.next === null, "nodes are relinked (not copied) and the ring is reopened");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
