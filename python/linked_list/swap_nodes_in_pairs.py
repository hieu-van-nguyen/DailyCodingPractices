"""
This problem was asked by Google.

Given the head of a singly linked list, swap every two nodes and return
its head.

For example, given 1 -> 2 -> 3 -> 4, return 2 -> 1 -> 4 -> 3
"""


class ListNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next


def swap_pairs(head):
    """
    Relinks nodes rather than swapping values. A dummy node in front of
    the head gives the first pair a predecessor. For each pair
    (first, second) after `prev`: point prev at second, first at the
    node after the pair, and second at first, then advance prev to
    first (now the tail of the swapped pair). A trailing unpaired node
    is left as is.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    dummy = ListNode(0, head)
    prev = dummy

    while prev.next is not None and prev.next.next is not None:
        first = prev.next
        second = first.next
        first.next = second.next
        second.next = first
        prev.next = second
        prev = first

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
        ([1, 2, 3, 4], [2, 1, 4, 3]),
        ([1, 2, 3], [2, 1, 3]),          # odd length: last node stays
        ([1], [1]),
        ([], []),
        ([1, 2], [2, 1]),
        ([1, 2, 3, 4, 5, 6, 7], [2, 1, 4, 3, 6, 5, 7]),
    ]

    for i, (values, expected) in enumerate(test_cases, 1):
        result = to_list(swap_pairs(from_list(values)))
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | {values} | Expected: {expected}, Got: {result}")

    # Nodes must be relinked, not have their values swapped: the original
    # node objects keep their values and just change position.
    nodes = from_list([1, 2, 3, 4])
    first, second = nodes, nodes.next
    new_head = swap_pairs(nodes)
    ok = new_head is second and second.next is first and first.val == 1 and second.val == 2
    print(f"Test {len(test_cases) + 1}: {'PASS' if ok else 'FAIL'} | node objects are relinked, values untouched")


if __name__ == "__main__":
    run_tests()
