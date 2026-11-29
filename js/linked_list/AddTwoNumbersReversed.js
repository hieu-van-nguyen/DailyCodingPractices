/*
 * This problem was asked by Microsoft.
 *
 * Let's represent an integer in a linked list format by having each node
 * represent a digit in the number. The nodes make up the number in
 * reversed order.
 *
 * For example, the following linked list:
 *
 * 1 -> 2 -> 3 -> 4 -> 5
 *
 * is the number 54321.
 *
 * Given two linked lists in this format, return their sum in the same
 * linked list format.
 *
 * For example, given
 *
 * 9 -> 9
 * 5 -> 2
 *
 * return 124 (99 + 25) as:
 *
 * 4 -> 2 -> 1
 */

"use strict";

class ListNode {
  constructor(val, next = null) {
    this.val = val;
    this.next = next;
  }
}

/**
 * Because the least significant digit comes first, the lists can be added exactly like grade-school
 * addition: walk both lists together, add the two digits plus the carry, emit the low digit, and carry the
 * rest. Keep going while either list has digits left OR a carry remains, so a final carry becomes a
 * new most-significant node. A list that runs out early just contributes 0. Inputs are not modified; the
 * result is built from fresh nodes.
 *
 * Time Complexity: O(max(n, m))
 * Space Complexity: O(max(n, m)) for the result
 */
function addTwoNumbers(a, b) {
  const dummy = new ListNode(0);
  let tail = dummy;
  let carry = 0;

  while (a !== null || b !== null || carry !== 0) {
    let total = carry;
    if (a !== null) {
      total += a.val;
      a = a.next;
    }
    if (b !== null) {
      total += b.val;
      b = b.next;
    }
    carry = Math.trunc(total / 10);
    const digit = total % 10;
    tail.next = new ListNode(digit);
    tail = tail.next;
  }

  return dummy.next;
}

function fromList(...values) {
  let head = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new ListNode(values[i], head);
  }
  return head;
}

function toList(head) {
  const values = [];
  while (head !== null) {
    values.push(head.val);
    head = head.next;
  }
  return values;
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function runTests() {
  const as = [[9, 9], [1, 2, 3, 4, 5], [5], [9, 9, 9], [0], [], []];
  const bs = [[5, 2], [0], [5], [1], [0], [], [3, 4]];
  const expecteds = [
    [4, 2, 1],          // 99 + 25 = 124
    [1, 2, 3, 4, 5],    // 54321 + 0
    [0, 1],             // carry creates a new digit
    [0, 0, 0, 1],       // carry ripples past the shorter list
    [0],
    [],
    [3, 4],             // one empty list acts as 0
  ];

  let number = 0;
  for (let i = 0; i < as.length; i++) {
    number++;
    const result = toList(addTwoNumbers(fromList(...as[i]), fromList(...bs[i])));
    const expected = toList(fromList(...expecteds[i]));
    check(number, arraysEqual(result, expected), `[${as[i].join(", ")}] + [${bs[i].join(", ")}]`
      + ` | Expected: [${expected.join(", ")}], Got: [${result.join(", ")}]`);
  }

  number++;
  const a = fromList(9, 9);
  const b = fromList(5, 2);
  addTwoNumbers(a, b);
  const ok = arraysEqual(toList(a), [9, 9]) && arraysEqual(toList(b), [5, 2]);
  check(number, ok, "input lists are not modified");

  if (failures > 0) process.exitCode = 1;
}

runTests();
