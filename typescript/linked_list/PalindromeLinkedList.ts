/*
 * This problem was asked by Google.
 *
 * Determine whether a doubly linked list is a palindrome. What if it's
 * singly linked?
 *
 * For example, 1 -> 4 -> 3 -> 4 -> 1 returns True while 1 -> 4 returns
 * False
 */

export {};

class DNode {
  val: number;
  prev: DNode | null = null;
  next: DNode | null = null;

  constructor(val: number) {
    this.val = val;
  }
}

class SNode {
  val: number;
  next: SNode | null;

  constructor(val: number, next: SNode | null = null) {
    this.val = val;
    this.next = next;
  }
}

/**
 * Walk to the tail, then move one pointer inward from each end, comparing values. Stop when the pointers
 * meet (odd length) or when the front pointer's next is the back pointer (even length).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function isPalindromeDoubly(head: DNode | null): boolean {
  if (head === null) {
    return true;
  }

  let tail: DNode = head;
  while (tail.next !== null) {
    tail = tail.next;
  }

  let lo: DNode = head;
  let hi: DNode = tail;
  while (lo !== hi) {
    if (lo.val !== hi.val) {
      return false;
    }
    if (lo.next === hi) {
      break;
    }
    lo = lo.next as DNode;
    hi = hi.prev as DNode;
  }
  return true;
}

function reverse(head: SNode | null): SNode | null {
  let prev: SNode | null = null;
  while (head !== null) {
    const next: SNode | null = head.next;
    head.next = prev;
    prev = head;
    head = next;
  }
  return prev;
}

/**
 * No backward pointers, so find the middle with slow/fast pointers, reverse the second half in place,
 * compare it against the first half, then reverse it back so the caller's list is left exactly as found.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function isPalindromeSingly(head: SNode | null): boolean {
  if (head === null) {
    return true;
  }

  let slow: SNode = head;
  let fast: SNode | null = head;
  while (fast !== null && fast.next !== null) {
    slow = slow.next as SNode;
    fast = fast.next.next;
  }

  // Odd length: `fast` stops on the last node and `slow` on the middle, which is skipped. Even length:
  // `fast` is null and `slow` is the first node of the second half.
  const secondStart: SNode | null = fast !== null ? slow.next : slow;
  const reversedHead: SNode | null = reverse(secondStart);

  let first: SNode | null = head;
  let second: SNode | null = reversedHead;
  let result = true;
  while (second !== null) {
    if ((first as SNode).val !== second.val) {
      result = false;
      break;
    }
    first = (first as SNode).next;
    second = second.next;
  }

  reverse(reversedHead); // restore the second half
  return result;
}

function buildSingly(...values: number[]): SNode | null {
  let head: SNode | null = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new SNode(values[i], head);
  }
  return head;
}

function buildDoubly(...values: number[]): DNode | null {
  let head: DNode | null = null;
  let tail: DNode | null = null;
  for (const v of values) {
    const node = new DNode(v);
    node.prev = tail;
    if (tail === null) {
      head = node;
    } else {
      tail.next = node;
    }
    tail = node;
  }
  return head;
}

function singlyToList(head: SNode | null): number[] {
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
  const valueSets: number[][] = [[1, 4, 3, 4, 1], [1, 4], [], [7], [1, 2, 2, 1], [1, 2, 3, 1]];
  const expecteds: boolean[] = [true, false, true, true, true, false];

  let number = 0;
  for (let i = 0; i < valueSets.length; i++) {
    const values = valueSets[i];
    number++;
    const doubly = isPalindromeDoubly(buildDoubly(...values));
    check(number, doubly === expecteds[i], `doubly ${fmt(values)} | Expected: ${expecteds[i]}, Got: ${doubly}`);
    number++;
    const singly = isPalindromeSingly(buildSingly(...values));
    check(number, singly === expecteds[i], `singly ${fmt(values)} | Expected: ${expecteds[i]}, Got: ${singly}`);
  }

  // The singly-linked check temporarily reverses half the list; the caller's list must come back intact
  // for both outcomes.
  const restoreSets: number[][] = [[1, 2, 3, 2, 1], [1, 2, 3, 4]];
  for (const values of restoreSets) {
    number++;
    const head = buildSingly(...values);
    isPalindromeSingly(head);
    const restored = singlyToList(head);
    const expected = singlyToList(buildSingly(...values));
    check(number, sameArray(restored, expected), `singly list restored after check | Expected: ${fmt(expected)}, Got: ${fmt(restored)}`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
