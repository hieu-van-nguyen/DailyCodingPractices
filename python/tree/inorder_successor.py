r"""
This problem was asked by Amazon.

Given a node in a binary search tree, return the next bigger element,
also known as the inorder successor.

For example, the inorder successor of 22 is 30.

   10
  /  \
 5    30
     /  \
   22    35

You can assume each node has a parent pointer.
"""


class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right
        self.parent = None
        for child in (left, right):
            if child is not None:
                child.parent = self


def inorder_successor(node):
    """
    Two cases, no traversal of the whole tree needed:
    1. The node has a right subtree: the successor is that subtree's
       leftmost node (the smallest value larger than the node).
    2. Otherwise climb parent pointers until we move up from a *left*
       child; that parent is the first ancestor larger than the node.
       If we run out of ancestors, the node is the maximum and has no
       successor (None).

    Time Complexity: O(h)
    Space Complexity: O(1)
    """
    if node.right is not None:
        node = node.right
        while node.left is not None:
            node = node.left
        return node

    child, parent = node, node.parent
    while parent is not None and parent.right is child:
        child, parent = parent, parent.parent
    return parent


# --- Test Suite ---

def run_tests():
    #    10
    #   /  \
    #  5    30
    #      /  \
    #    22    35
    n22, n35 = Node(22), Node(35)
    n30 = Node(30, n22, n35)
    n5 = Node(5)
    n10 = Node(10, n5, n30)

    cases = [
        (n22, n30),      # prompt example: no right child, parent is the successor
        (n5, n10),       # left child -> its parent
        (n10, n22),      # right subtree's leftmost node
        (n30, n35),      # right subtree with no left spine
        (n35, None),     # maximum has no successor
    ]
    for i, (node, expected) in enumerate(cases, 1):
        result = inorder_successor(node)
        status = "PASS" if result is expected else "FAIL"
        print(f"Test {i}: {status} | successor of {node.val} | Expected: {expected.val if expected else None}, Got: {result.val if result else None}")

    # Climb more than one level: 6 is a right child of 4, which is the
    # left child of 8, so the successor of 6 is 8.
    #      8
    #     /
    #    4
    #     \
    #      6
    n6 = Node(6)
    n4 = Node(4, None, n6)
    n8 = Node(8, n4)
    result = inorder_successor(n6)
    print(f"Test 6: {'PASS' if result is n8 else 'FAIL'} | climbs past a right-child link to the grandparent | Expected: 8, Got: {result.val if result else None}")

    # Every node's successor must match the sorted order of the whole tree.
    nodes = [n5, n10, n22, n30, n35]
    ok = all(inorder_successor(nodes[i]) is nodes[i + 1] for i in range(len(nodes) - 1))
    print(f"Test 7: {'PASS' if ok else 'FAIL'} | chaining successors visits 5, 10, 22, 30, 35 in order")


if __name__ == "__main__":
    run_tests()
