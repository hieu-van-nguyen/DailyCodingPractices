"""
This problem was asked by Google.

Given two non-empty binary trees s and t, check whether tree t has
exactly the same structure and node values with a subtree of s. A
subtree of s is a tree consists of a node in s and all of this node's
descendants. The tree s could also be considered as a subtree of itself
"""


class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def same_tree(a, b):
    if a is None or b is None:
        return a is b
    return a.val == b.val and same_tree(a.left, b.left) and same_tree(a.right, b.right)


def is_subtree(s, t):
    """
    For every node of s, test whether the tree rooted there is identical
    to t (same shape and values, all the way down to the leaves -- a
    node with extra descendants in s does not match). s itself counts.

    Time Complexity: O(n * m), where n and m are the sizes of s and t
    Space Complexity: O(h) recursion depth
    """
    if s is None:
        return False
    return same_tree(s, t) or is_subtree(s.left, t) or is_subtree(s.right, t)


# --- Test Suite ---

def run_tests():
    #     3
    #    / \
    #   4   5
    #  / \
    # 1   2
    s = Node(3, Node(4, Node(1), Node(2)), Node(5))

    test_cases = [
        ("exact subtree", s, Node(4, Node(1), Node(2)), True),
        ("subtree missing a child", s, Node(4, Node(1)), False),
        ("s is a subtree of itself", s, s, True),
        ("leaf subtree", s, Node(5), True),
        ("absent value", s, Node(9), False),
        # Same values, different shape: 3 is a right child in s2 but a
        # left child in t2. A matcher that only compares value multisets
        # or traversals-without-nulls would accept this.
        ("same values, different structure",
         Node(1, None, Node(2, None, Node(3))),
         Node(1, None, Node(2, Node(3), None)),
         False),
        # In s3 the 4-node has an extra descendant (0 under 2), so the
        # region rooted there is not identical to t = 4(1, 2).
        ("extra descendants in s",
         Node(3, Node(4, Node(1), Node(2, Node(0))), Node(5)),
         Node(4, Node(1), Node(2)),
         False),
        # Repeated values: the *second* 1 roots a subtree equal to t.
        ("duplicate values",
         Node(1, Node(1, Node(1))),
         Node(1, Node(1)),
         True),
    ]

    for i, (name, tree_s, tree_t, expected) in enumerate(test_cases, 1):
        result = is_subtree(tree_s, tree_t)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | {name} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
