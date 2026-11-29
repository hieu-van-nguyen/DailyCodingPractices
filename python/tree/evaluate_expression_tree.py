r"""
This problem was asked by Microsoft.

Suppose an arithmetic expression is given as a binary tree. Each leaf is
an integer and each internal node is one of '+', '-', '*', or '/'.

Given the root to such a tree, write a function to evaluate it.

For example, given the following tree:

    *
   / \
  +    +
 / \  / \
3  2  4  5

You should return 45, as it is (3 + 2) * (4 + 5).
"""

OPERATORS = {
    '+': lambda a, b: a + b,
    '-': lambda a, b: a - b,
    '*': lambda a, b: a * b,
    '/': lambda a, b: a / b,
}


class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def evaluate(root):
    """
    Post-order recursion: a leaf (no children) evaluates to its own
    integer value; an internal node evaluates both subtrees first, then
    applies its operator to the two results.

    Time Complexity: O(n)
    Space Complexity: O(h), where h is the tree height
    """
    if root.left is None and root.right is None:
        return root.val

    left_val = evaluate(root.left)
    right_val = evaluate(root.right)
    return OPERATORS[root.val](left_val, right_val)


# --- Test Suite ---

def run_tests():
    #     *
    #    / \
    #   +    +
    #  / \  / \
    # 3  2  4  5
    tree = Node('*', Node('+', Node(3), Node(2)), Node('+', Node(4), Node(5)))

    test_cases = [
        (tree, 45),
        (Node(7), 7),                                        # single leaf
        (Node('-', Node(10), Node(3)), 7),
        (Node('/', Node(20), Node(4)), 5.0),
        (Node('+', Node('*', Node(2), Node(3)), Node(4)), 10),  # (2*3)+4
    ]

    for i, (root, expected) in enumerate(test_cases, 1):
        result = evaluate(root)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
