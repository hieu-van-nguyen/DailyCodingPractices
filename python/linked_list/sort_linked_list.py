"""
This problem was asked by Google.

Given a linked list, sort it in O(n log n) time and constant space.

For example, the linked list 4 -> 1 -> -3 -> 99 should become
-3 -> 1 -> 4 -> 99
"""

import random


class ListNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next


def _split(head, size):
    """Cuts the list after `size` nodes and returns the head of the rest."""
    for _ in range(size - 1):
        if head is None:
            break
        head = head.next
    if head is None:
        return None
    rest = head.next
    head.next = None
    return rest


def _merge(a, b, tail):
    """Merges sorted lists a and b onto `tail`; returns the new tail."""
    while a is not None and b is not None:
        if a.val <= b.val:        # <= keeps equal values in their original order
            tail.next, a = a, a.next
        else:
            tail.next, b = b, b.next
        tail = tail.next
    tail.next = a if a is not None else b
    while tail.next is not None:
        tail = tail.next
    return tail


def sort_list(head):
    """
    Bottom-up merge sort. A recursive merge sort would use O(log n) stack
    space; instead, merge runs of length 1, then 2, then 4, ... in
    passes over the list, relinking nodes in place. That is O(n log n)
    time with genuinely O(1) extra space (a few pointers). The sort is
    stable, and nodes are relinked, not copied.

    Time Complexity: O(n log n)
    Space Complexity: O(1)
    """
    if head is None or head.next is None:
        return head

    length = 0
    node = head
    while node is not None:
        length += 1
        node = node.next

    dummy = ListNode(0, head)
    size = 1
    while size < length:
        current = dummy.next
        tail = dummy
        while current is not None:
            left = current
            right = _split(left, size)
            current = _split(right, size)
            tail = _merge(left, right, tail)
        size *= 2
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
        ([4, 1, -3, 99], [-3, 1, 4, 99]),
        ([], []),
        ([5], [5]),
        ([2, 1], [1, 2]),
        ([1, 2, 3, 4, 5], [1, 2, 3, 4, 5]),
        ([5, 4, 3, 2, 1], [1, 2, 3, 4, 5]),
        ([3, 3, 1, 1, 2], [1, 1, 2, 3, 3]),
        ([7, 3, 9, 1, 8, 2, 6], [1, 2, 3, 6, 7, 8, 9]),   # not a power-of-two length
    ]

    test_number = 0
    for values, expected in test_cases:
        test_number += 1
        result = to_list(sort_list(from_list(values)))
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {test_number}: {status} | {values} | Expected: {expected}, Got: {result}")

    # Stable and relinking: equal values keep their original node order,
    # and the same node objects come back.
    test_number += 1
    a, b, c = ListNode(1), ListNode(0), ListNode(1)
    a.next, b.next = b, c
    sorted_head = sort_list(a)
    nodes = []
    node = sorted_head
    while node is not None:
        nodes.append(node)
        node = node.next
    ok = nodes == [b, a, c]
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | stable, and relinks the original node objects")

    test_number += 1
    rng = random.Random(11)
    mismatches = []
    for _ in range(200):
        values = [rng.randint(-20, 20) for _ in range(rng.randint(0, 40))]
        if to_list(sort_list(from_list(values))) != sorted(values):
            mismatches.append(values)
    status = "PASS" if not mismatches else "FAIL"
    print(f"Test {test_number}: {status} | 200 seeded random lists match sorted() | Mismatches: {mismatches[:2]}")


if __name__ == "__main__":
    run_tests()
