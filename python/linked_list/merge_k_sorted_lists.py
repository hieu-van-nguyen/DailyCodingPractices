"""
This problem was asked by Google.

Given k sorted singly linked lists, write a function to merge all the
lists into one sorted singly linked list.
"""

import heapq


class ListNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next


def merge_k_lists(lists):
    """
    Push the head of every list into a min-heap keyed by value, always
    popping the smallest and pushing its successor (if any) back in.
    Heap entries are (value, counter, node) tuples -- the counter is a
    tiebreaker so that when two nodes have equal values, Python compares
    the counters instead of falling through to comparing ListNode
    objects directly (which has no ordering and raises TypeError).

    Time Complexity: O(N log k), where N is the total number of nodes
    across all lists and k is the number of lists
    Space Complexity: O(k) for the heap
    """
    heap = []
    counter = 0
    for head in lists:
        if head is not None:
            heapq.heappush(heap, (head.val, counter, head))
            counter += 1

    dummy = ListNode(0)
    tail = dummy

    while heap:
        value, _, node = heapq.heappop(heap)
        tail.next = node
        tail = node
        if node.next is not None:
            heapq.heappush(heap, (node.next.val, counter, node.next))
            counter += 1

    return dummy.next


def to_list(head):
    values = []
    while head is not None:
        values.append(head.val)
        head = head.next
    return values


def from_list(values):
    dummy = ListNode(0)
    tail = dummy
    for v in values:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([[1, 4, 5], [1, 3, 4], [2, 6]], [1, 1, 2, 3, 4, 4, 5, 6]),
        ([], []),
        ([[]], []),
        ([[1, 2, 3]], [1, 2, 3]),
        # Duplicate values spanning multiple lists -- the exact shape
        # that triggers a TypeError without the (value, counter, node)
        # tiebreaker, since ListNode has no comparison operators.
        ([[5, 5, 5], [5, 5], [5]], [5, 5, 5, 5, 5, 5]),
    ]

    for i, (lists_values, expected) in enumerate(test_cases, 1):
        lists = [from_list(values) for values in lists_values]
        merged = merge_k_lists(lists)
        result = to_list(merged)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | lists={lists_values} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
