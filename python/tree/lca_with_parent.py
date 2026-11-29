"""
This problem was asked by Twitter.

Given a binary tree, find the lowest common ancestor (LCA) of two given
nodes in the tree. Assume that each node in the tree also has a pointer
to its parent.

According to the definition of LCA on Wikipedia: "The lowest common
ancestor is defined between two nodes v and w as the lowest node in T
that has both v and w as descendants (where we allow a node to be a
descendant of itself)."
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


def _depth(node):
    depth = 0
    while node.parent is not None:
        node = node.parent
        depth += 1
    return depth


def lowest_common_ancestor(a, b):
    """
    The parent pointers make a subtree search unnecessary. Measure each
    node's depth, lift the deeper node until both are at the same depth,
    then climb both one step at a time until they meet. That meeting
    node is the lowest node that is an ancestor of (or equal to) both.
    If the nodes belong to different trees the climbs run off the top
    together and None is returned.

    Time Complexity: O(h)
    Space Complexity: O(1)
    """
    depth_a, depth_b = _depth(a), _depth(b)
    while depth_a > depth_b:
        a = a.parent
        depth_a -= 1
    while depth_b > depth_a:
        b = b.parent
        depth_b -= 1

    while a is not b:
        a, b = a.parent, b.parent
        if a is None or b is None:
            return None
    return a


# --- Test Suite ---

def run_tests():
    #         3
    #       /   \
    #      5     1
    #     / \   / \
    #    6   2 0   8
    #       / \
    #      7   4
    n7, n4 = Node(7), Node(4)
    n6, n2 = Node(6), Node(2, n7, n4)
    n5 = Node(5, n6, n2)
    n0, n8 = Node(0), Node(8)
    n1 = Node(1, n0, n8)
    n3 = Node(3, n5, n1)

    test_cases = [
        (n5, n1, n3),    # different subtrees -> root
        (n5, n4, n5),    # one node is the ancestor of the other
        (n6, n4, n5),
        (n7, n4, n2),    # siblings -> their parent
        (n6, n6, n6),    # a node is its own descendant
        (n0, n8, n1),
        (n7, n8, n3),
    ]

    test_number = 0
    for a, b, expected in test_cases:
        test_number += 1
        result = lowest_common_ancestor(a, b)
        status = "PASS" if result is expected else "FAIL"
        got = result.val if result else None
        print(f"Test {test_number}: {status} | LCA({a.val}, {b.val}) | Expected: {expected.val}, Got: {got}")

    test_number += 1
    other_tree_node = Node(100)
    result = lowest_common_ancestor(n6, other_tree_node)
    print(f"Test {test_number}: {'PASS' if result is None else 'FAIL'} | Nodes in different trees | Expected: None, Got: {result}")


if __name__ == "__main__":
    run_tests()
