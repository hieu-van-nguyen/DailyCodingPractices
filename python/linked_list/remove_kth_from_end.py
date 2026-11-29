"""
This problem was asked by Google.

Given a singly linked list and an integer k, remove the kth last element
from the list. k is guaranteed to be smaller than the length of the list.

The list is very long, so making more than one pass is prohibitively
expensive.

Do this in constant space and in one pass.

This problem was asked by Amazon.

Given a linked list and an integer k, remove the k-th node from the end of the list and return the head of the list.

k is guaranteed to be smaller than the length of the list.

Do this in one pass.

(The second prompt guarantees k is smaller than the length, so the head is never removed there, but remove_kth_from_end also handles k equal to the length.)
"""


class Node:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next


def remove_kth_from_end(head, k):
    """
    Two pointers separated by a k-node gap: advance `fast` k steps ahead
    first, then move `fast` and `slow` together until `fast` falls off the
    end. `slow` then sits just before the node to remove. A dummy node in
    front of `head` lets this handle removing the head itself (k equal to
    the list length) without a special case.

    Time Complexity: O(n), single pass
    Space Complexity: O(1)
    """
    dummy = Node(0, head)
    fast = dummy

    for _ in range(k):
        fast = fast.next

    slow = dummy
    while fast.next is not None:
        fast = fast.next
        slow = slow.next

    slow.next = slow.next.next
    return dummy.next


def to_list(head):
    values = []
    while head:
        values.append(head.val)
        head = head.next
    return values


def from_list(values):
    dummy = Node(0)
    current = dummy
    for v in values:
        current.next = Node(v)
        current = current.next
    return dummy.next


def remove_kth_from_end_by_listing(head, k):
    """Independent oracle: copy the values to a Python list, delete the element k from the end, and rebuild."""
    values = to_list(head)
    del values[len(values) - k]
    return from_list(values)


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([1, 2, 3, 4, 5], 2, [1, 2, 3, 5]),   # remove 4 (2nd from end)
        ([1, 2, 3, 4, 5], 1, [1, 2, 3, 4]),   # remove tail
        ([1, 2, 3, 4, 5], 5, [2, 3, 4, 5]),   # remove head
        ([1], 1, []),                          # remove the only node
        ([1, 2], 2, [2]),                      # remove head of a 2-node list
    ]

    for i, (values, k, expected) in enumerate(test_cases, 1):
        head = from_list(values)
        result_head = remove_kth_from_end(head, k)
        result = to_list(result_head)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | Input: {values}, k={k} | Expected: {expected}, Got: {result}")

    # --- second prompt: return the head after removing the k-th node from the end ---
    import random

    head = from_list([1, 2, 3, 4, 5])
    new_head = remove_kth_from_end(head, 3)
    print(f"Test 6: {'PASS' if to_list(new_head) == [1, 2, 4, 5] and new_head is head else 'FAIL'} | second prompt: the head of the list is returned (the same node when it is not the one removed) | Got: {to_list(new_head)}")

    rng = random.Random(398)
    bad = []
    for _ in range(1000):
        values = [rng.randint(0, 9) for _ in range(rng.randint(2, 12))]
        k = rng.randint(1, len(values) - 1)                   # smaller than the length, as the second prompt guarantees
        if to_list(remove_kth_from_end(from_list(values), k)) != to_list(remove_kth_from_end_by_listing(from_list(values), k)):
            bad.append((values, k))
    print(f"Test 7: {'PASS' if not bad else 'FAIL'} | 1000 seeded random lists and k values match deleting from a Python list | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
