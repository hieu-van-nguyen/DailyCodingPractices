/*
 * This problem was asked by Google.
 *
 * Given the head of a singly linked list, swap every two nodes and return
 * its head.
 *
 * For example, given 1 -> 2 -> 3 -> 4, return 2 -> 1 -> 4 -> 3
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
 * Relinks nodes rather than swapping values. A dummy node in front of the head gives the first pair a
 * predecessor. For each pair (first, second) after `prev`: point prev at second, first at the node
 * after the pair, and second at first, then advance prev to first (now the tail of the swapped pair). A
 * trailing unpaired node is left as is.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function swapPairs(head: ListNode | null): ListNode | null {
  const dummy = new ListNode(0, head);
  let prev: ListNode = dummy;

  while (prev.next !== null && prev.next.next !== null) {
    const first: ListNode = prev.next;
    const second: ListNode = prev.next.next;
    first.next = second.next;
    second.next = first;
    prev.next = second;
    prev = first;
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

function main(): void {
  const inputs: number[][] = [[1, 2, 3, 4], [1, 2, 3], [1], [], [1, 2], [1, 2, 3, 4, 5, 6, 7]];
  const expecteds: number[][] = [[2, 1, 4, 3], [2, 1, 3], [1], [], [2, 1], [2, 1, 4, 3, 6, 5, 7]];   // [1,2,3]: odd length, last node stays
  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = toList(swapPairs(fromList(inputs[i])));
    check(number, sameList(result, expecteds[i]), `${fmt(inputs[i])} | Expected: ${fmt(expecteds[i])}, Got: ${fmt(result)}`);
  }

  // Nodes must be relinked, not have their values swapped: the original node objects keep their values and
  // just change position.
  number++;
  const nodes = fromList([1, 2, 3, 4]) as ListNode;
  const first = nodes;
  const second = nodes.next as ListNode;
  const newHead = swapPairs(nodes);
  check(number, newHead === second && second.next === first && first.val === 1 && second.val === 2,
    "node objects are relinked, values untouched");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
