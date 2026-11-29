"""
This problem was asked by Fitbit.

Given a linked list, rearrange the node values such that they appear in
alternating low -> high -> low -> high ... form. For example, given
1 -> 2 -> 3 -> 4 -> 5, you should return 1 -> 3 -> 2 -> 5 -> 4
"""


class ListNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next


def alternate_low_high(head):
    """
    One pass, swapping values locally. Walk the list with the position i of
    each node: nodes at even positions must be <= their successor, nodes at
    odd positions >= their successor. When a pair is the wrong way round,
    swap the two values. A swap never breaks the pair before it: if
    position i is odd and was <= its successor but we swap them, the new
    value at i is the larger one, still >= the node before it (that
    node, at an even position, was <= the old value, and the new value is
    larger still). Only the node values move, so the nodes themselves stay
    linked as they were, and the same list (head) is returned.

    For 1 -> 2 -> 3 -> 4 -> 5 this gives exactly the prompt's
    1 -> 3 -> 2 -> 5 -> 4. Equal values are allowed (non-strict).

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    node, position = head, 0
    while node is not None and node.next is not None:
        out_of_order = node.val > node.next.val if position % 2 == 0 else node.val < node.next.val
        if out_of_order:
            node.val, node.next.val = node.next.val, node.val
        node = node.next
        position += 1
    return head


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


def is_alternating(values):
    return all((a <= b) if i % 2 == 0 else (a >= b) for i, (a, b) in enumerate(zip(values, values[1:])))


# --- Test Suite ---

def run_tests():
    head = from_list([1, 2, 3, 4, 5])
    result = to_list(alternate_low_high(head))
    print(f"Test 1: {'PASS' if result == [1, 3, 2, 5, 4] else 'FAIL'} | prompt example | Expected: [1, 3, 2, 5, 4], Got: {result}")

    head = from_list([])
    print(f"Test 2: {'PASS' if alternate_low_high(head) is None else 'FAIL'} | empty list")
    print(f"Test 3: {'PASS' if to_list(alternate_low_high(from_list([7]))) == [7] else 'FAIL'} | single node")

    result = to_list(alternate_low_high(from_list([5, 4, 3, 2, 1])))
    print(f"Test 4: {'PASS' if is_alternating(result) and sorted(result) == [1, 2, 3, 4, 5] else 'FAIL'} | descending input | Got: {result}")

    result = to_list(alternate_low_high(from_list([2, 2, 2, 2])))
    print(f"Test 5: {'PASS' if result == [2, 2, 2, 2] else 'FAIL'} | equal values are fine | Got: {result}")

    head = from_list([3, 1, 2])
    nodes_before = [head, head.next, head.next.next]
    returned = alternate_low_high(head)
    nodes_after = [returned, returned.next, returned.next.next]
    ok = returned is head and all(a is b for a, b in zip(nodes_before, nodes_after)) and is_alternating(to_list(returned))
    print(f"Test 6: {'PASS' if ok else 'FAIL'} | only values move: same head and same node objects in the same order | Got: {to_list(returned)}")

    import random
    rng = random.Random(75)
    bad = []
    for _ in range(500):
        values = [rng.randint(0, 9) for _ in range(rng.randint(0, 12))]
        result = to_list(alternate_low_high(from_list(values)))
        if not is_alternating(result) or sorted(result) != sorted(values):
            bad.append(values)
    print(f"Test 7: {'PASS' if not bad else 'FAIL'} | 500 seeded random lists end low-high-low-high with the same values | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
