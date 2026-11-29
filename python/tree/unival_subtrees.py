"""
This problem was asked by Google.

A unival tree (which stands for "universal value") is a tree where all
nodes under it have the same value.

Given the root to a binary tree, count the number of unival subtrees.

For example, the following tree has 5 unival subtrees:

   0
  / \\
 1   0
    / \\
   1   0
  / \\
 1   1
"""


class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def count_unival_subtrees(root):
    """
    Single post-order pass. For each node, recurse into left/right first,
    getting back whether each subtree is unival. A node is the root of a
    unival subtree if both children (when present) are unival and share
    its value. Running total is accumulated in a mutable single-element
    list to avoid nonlocal/global bookkeeping.

    Time Complexity: O(n)
    Space Complexity: O(h) recursion stack (h = tree height)
    """
    count = [0]

    def is_unival(node):
        if node is None:
            return True

        left_unival = is_unival(node.left)
        right_unival = is_unival(node.right)

        if not (left_unival and right_unival):
            return False

        if node.left and node.left.val != node.val:
            return False
        if node.right and node.right.val != node.val:
            return False

        count[0] += 1
        return True

    is_unival(root)
    return count[0]


# --- Test Suite ---

def run_tests():
    # Tree from the prompt:
    #    0
    #   / \
    #  1   0
    #     / \
    #    1   0
    #   / \
    #  1   1
    root = Node(0,
                left=Node(1),
                right=Node(0,
                           left=Node(1, left=Node(1), right=Node(1)),
                           right=Node(0)))

    test_cases = [
        (root, 5),
        (None, 0),
        (Node(1), 1),                                   # single node
        (Node(1, Node(1), Node(1)), 3),                 # all same value
        (Node(1, Node(2), Node(1)), 2),                 # only the two leaves
    ]

    for i, (tree, expected) in enumerate(test_cases, 1):
        result = count_unival_subtrees(tree)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
