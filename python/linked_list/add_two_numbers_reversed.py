"""
This problem was asked by Microsoft.

Let's represent an integer in a linked list format by having each node
represent a digit in the number. The nodes make up the number in
reversed order.

For example, the following linked list:

1 -> 2 -> 3 -> 4 -> 5

is the number 54321.

Given two linked lists in this format, return their sum in the same
linked list format.

For example, given

9 -> 9
5 -> 2

return 124 (99 + 25) as:

4 -> 2 -> 1
"""


class ListNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next


def add_two_numbers(a, b):
    """
    Because the least significant digit comes first, the lists can be
    added exactly like grade-school addition: walk both lists together,
    add the two digits plus the carry, emit the low digit, and carry the
    rest. Keep going while either list has digits left *or* a carry
    remains, so a final carry becomes a new most-significant node. A
    list that runs out early just contributes 0. Inputs are not
    modified; the result is built from fresh nodes.

    Time Complexity: O(max(n, m))
    Space Complexity: O(max(n, m)) for the result
    """
    dummy = ListNode(0)
    tail = dummy
    carry = 0

    while a is not None or b is not None or carry:
        total = carry
        if a is not None:
            total += a.val
            a = a.next
        if b is not None:
            total += b.val
            b = b.next
        carry, digit = divmod(total, 10)
        tail.next = ListNode(digit)
        tail = tail.next

    return dummy.next


def from_list(values):
    head = None
    for v in reversed(values):
        head = ListNode(v, head)
    return head


def to_list(head):
    values = []
    while head is not None:
        values.append(head.val)
        head = head.next
    return values


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([9, 9], [5, 2], [4, 2, 1]),                  # 99 + 25 = 124
        ([1, 2, 3, 4, 5], [0], [1, 2, 3, 4, 5]),      # 54321 + 0
        ([5], [5], [0, 1]),                           # carry creates a new digit
        ([9, 9, 9], [1], [0, 0, 0, 1]),               # carry ripples past the shorter list
        ([0], [0], [0]),
        ([], [], []),
        ([], [3, 4], [3, 4]),                         # one empty list acts as 0
    ]

    test_number = 0
    for a_values, b_values, expected in test_cases:
        test_number += 1
        result = to_list(add_two_numbers(from_list(a_values), from_list(b_values)))
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {test_number}: {status} | {a_values} + {b_values} | Expected: {expected}, Got: {result}")

    test_number += 1
    a, b = from_list([9, 9]), from_list([5, 2])
    add_two_numbers(a, b)
    ok = to_list(a) == [9, 9] and to_list(b) == [5, 2]
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | input lists are not modified")


if __name__ == "__main__":
    run_tests()
