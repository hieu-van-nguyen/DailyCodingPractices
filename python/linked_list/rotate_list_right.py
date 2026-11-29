"""
This problem was asked by Airbnb.

Given a linked list and a positive integer k, rotate the list to the
right by k places.

For example, given the linked list 7 -> 7 -> 3 -> 5 and k = 2, it should
become 3 -> 5 -> 7 -> 7.

Given the linked list 1 -> 2 -> 3 -> 4 -> 5 and k = 3, it should become
3 -> 4 -> 5 -> 1 -> 2
"""


class ListNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next


def rotate_right(head, k):
    """
    One pass finds the length n and the tail. Rotating right by k is the
    same as rotating by k mod n, so tie the tail to the head to form a
    ring, walk n - (k mod n) nodes from the head to find the new tail,
    and cut the ring just after it; the node after the cut is the new
    head. Nodes are relinked, not copied.

    k = 0 (or any multiple of the length) returns the list unchanged.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    if head is None or head.next is None or k <= 0:
        return head

    length, tail = 1, head
    while tail.next is not None:
        tail = tail.next
        length += 1

    steps = k % length
    if steps == 0:
        return head

    tail.next = head                      # close into a ring
    new_tail = head
    for _ in range(length - steps - 1):
        new_tail = new_tail.next
    new_head = new_tail.next
    new_tail.next = None                  # open the ring again
    return new_head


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
        ([7, 7, 3, 5], 2, [3, 5, 7, 7]),
        ([1, 2, 3, 4, 5], 3, [3, 4, 5, 1, 2]),
        ([1, 2, 3], 0, [1, 2, 3]),
        ([1, 2, 3], 3, [1, 2, 3]),           # a full turn
        ([1, 2, 3], 4, [3, 1, 2]),           # k larger than the length wraps
        ([1, 2, 3], 1, [3, 1, 2]),
        ([1], 5, [1]),
        ([], 2, []),
        ([1, 2], 7, [2, 1]),
    ]

    for i, (values, k, expected) in enumerate(test_cases, 1):
        result = to_list(rotate_right(from_list(values), k))
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | {values}, k={k} | Expected: {expected}, Got: {result}")

    nodes = from_list([1, 2, 3, 4])
    a, b, c, d = nodes, nodes.next, nodes.next.next, nodes.next.next.next
    new_head = rotate_right(nodes, 1)
    ok = new_head is d and d.next is a and c.next is None
    print(f"Test {len(test_cases) + 1}: {'PASS' if ok else 'FAIL'} | nodes are relinked (not copied) and the ring is reopened")


if __name__ == "__main__":
    run_tests()
