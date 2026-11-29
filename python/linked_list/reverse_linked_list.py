"""
This problem was asked by Google.

Given the head of a singly linked list, reverse it in-place.
"""


class ListNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next


def reverse_list(head):
    """
    Walk the list once, at each step redirecting the current node's
    `next` pointer back to the previous node instead of forward, using
    three rolling pointers (prev, current, next) so the forward link
    isn't lost before it's followed.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    prev = None
    current = head

    while current is not None:
        next_node = current.next
        current.next = prev
        prev = current
        current = next_node

    return prev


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
        ([1, 2, 3, 4, 5], [5, 4, 3, 2, 1]),
        ([1], [1]),
        ([], []),
        ([1, 2], [2, 1]),
    ]

    for i, (values, expected) in enumerate(test_cases, 1):
        head = from_list(values)
        reversed_head = reverse_list(head)
        result = to_list(reversed_head)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | Input: {values} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
