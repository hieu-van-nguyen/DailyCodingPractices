"""
This problem was asked by Google.

Given two singly linked lists that intersect at some point, find the
intersecting node. The lists are non-cyclical.

For example, given A = 3 -> 7 -> 8 -> 10 and B = 99 -> 1 -> 8 -> 10, return
the node with value 8.

In this example, assume nodes with the same value are the exact same node
objects.

Do this in O(M + N) time (where M and N are the lengths of the lists) and
constant space.
"""


class Node:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next


def get_intersection_node(head_a, head_b):
    """
    Length-difference walk: measure both lists' lengths, advance the
    pointer on the longer list by the difference so both pointers are the
    same distance from the end, then step both forward together -- they
    must meet at the intersection node (or both hit None if there is none).
    Avoids the O(M+N) extra space a visited-set approach would use.

    Time Complexity: O(M + N)
    Space Complexity: O(1)
    """

    def length(node):
        count = 0
        while node:
            count += 1
            node = node.next
        return count

    len_a, len_b = length(head_a), length(head_b)
    a, b = head_a, head_b

    if len_a > len_b:
        for _ in range(len_a - len_b):
            a = a.next
    else:
        for _ in range(len_b - len_a):
            b = b.next

    while a is not b:
        a = a.next
        b = b.next

    return a  # the shared node, or None if the lists never converge


# --- Test Suite ---

def run_tests():
    # Shared tail: 8 -> 10
    shared = Node(8, Node(10))
    a = Node(3, Node(7, shared))
    b = Node(99, Node(1, shared))

    result = get_intersection_node(a, b)
    print(f"Test 1: {'PASS' if result is shared else 'FAIL'} | Expected node with val 8, Got val {getattr(result, 'val', None)}")

    # Same length lists, intersection near the head.
    shared2 = Node("x")
    a2 = Node(1, shared2)
    b2 = Node(2, shared2)
    result2 = get_intersection_node(a2, b2)
    print(f"Test 2: {'PASS' if result2 is shared2 else 'FAIL'} | Expected shared2 node")

    # No intersection at all.
    a3 = Node(1, Node(2))
    b3 = Node(3, Node(4))
    result3 = get_intersection_node(a3, b3)
    print(f"Test 3: {'PASS' if result3 is None else 'FAIL'} | Expected None, Got {result3}")

    # One list empty.
    result4 = get_intersection_node(None, Node(1))
    print(f"Test 4: {'PASS' if result4 is None else 'FAIL'} | Expected None, Got {result4}")

    # Identical single shared node with very different prefix lengths.
    tail = Node("end")
    long_list = Node(1, Node(2, Node(3, Node(4, tail))))
    short_list = Node(9, tail)
    result5 = get_intersection_node(long_list, short_list)
    print(f"Test 5: {'PASS' if result5 is tail else 'FAIL'} | Expected tail node")


if __name__ == "__main__":
    run_tests()
