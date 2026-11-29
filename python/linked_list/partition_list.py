"""
This problem was asked by LinkedIn.

Given a linked list of numbers and a pivot k, partition the linked list
so that all nodes less than k come before nodes greater than or equal to
k.

For example, given the linked list 5 -> 1 -> 8 -> 0 -> 3 and k = 3, the
solution could be 1 -> 0 -> 5 -> 8 -> 3
"""


class ListNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next


def partition(head, k):
    """
    Build two chains while walking the list once: nodes with val < k go
    onto `before`, the rest onto `after`, each appended at its tail, then
    the two chains are joined. Appending in order makes the partition
    stable: nodes keep their original relative order inside each group,
    which gives exactly the prompt's 1 -> 0 -> 5 -> 8 -> 3. Nodes are
    relinked, not copied, and the tail of `after` is cut so no cycle is
    left behind.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    before_head, after_head = ListNode(None), ListNode(None)   # dummy heads
    before, after = before_head, after_head

    node = head
    while node is not None:
        if node.val < k:
            before.next = node
            before = node
        else:
            after.next = node
            after = node
        node = node.next

    after.next = None
    before.next = after_head.next
    return before_head.next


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
        ([5, 1, 8, 0, 3], 3, [1, 0, 5, 8, 3]),
        ([], 3, []),
        ([1, 2, 3], 10, [1, 2, 3]),              # everything is smaller
        ([4, 5, 6], 1, [4, 5, 6]),               # nothing is smaller
        ([3, 3, 3], 3, [3, 3, 3]),               # equal to the pivot goes after
        ([3, 1, 2], 3, [1, 2, 3]),
        ([1], 1, [1]),
        ([9, 1, 9, 1, 5, 0], 5, [1, 1, 0, 9, 9, 5]),   # stable within each group
    ]

    test_number = 0
    for values, k, expected in test_cases:
        test_number += 1
        result = to_list(partition(from_list(values), k))
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | {values}, k={k} | Expected: {expected}, Got: {result}")

    test_number += 1
    head = from_list([5, 1, 8, 0, 3])
    originals = {id(n) for n in _nodes(head)}
    result_nodes = _nodes(partition(head, 3))
    ok = {id(n) for n in result_nodes} == originals and len(result_nodes) == 5
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | the same node objects are relinked, none lost or duplicated")

    import random
    test_number += 1
    rng = random.Random(34)
    bad = []
    for _ in range(300):
        values = [rng.randint(0, 9) for _ in range(rng.randint(0, 10))]
        k = rng.randint(0, 10)
        expected = [v for v in values if v < k] + [v for v in values if v >= k]   # stable oracle
        if to_list(partition(from_list(values), k)) != expected:
            bad.append((values, k))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 300 seeded random lists match the stable-partition oracle | Bad: {bad[:2]}")


def _nodes(head):
    nodes = []
    while head is not None:
        nodes.append(head)
        head = head.next
    return nodes


if __name__ == "__main__":
    run_tests()
