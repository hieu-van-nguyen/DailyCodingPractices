"""
This problem was asked by Dropbox.

Given the root to a binary search tree, find the second largest node in
the tree.
"""


class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def second_largest(root):
    """
    The largest node is found by walking right until there are no more
    right children. The second largest is then either that node's parent
    (if the largest node has no left subtree, since then its parent is
    the next value down) or the maximum of the largest node's left
    subtree (if it has one, since everything in that subtree is smaller
    than the largest but the subtree's own max is the next-highest
    overall).

    Time Complexity: O(h), where h is the tree height
    Space Complexity: O(1)
    """
    if root is None or (root.left is None and root.right is None):
        return None  # fewer than two nodes in the tree

    node = root
    parent = None
    while node.right is not None:
        parent = node
        node = node.right

    if node.left is not None:
        node = node.left
        while node.right is not None:
            node = node.right
        return node.val

    return parent.val


# --- Test Suite ---

def run_tests():
    #        5
    #       / \
    #      3   8
    #     / \   \
    #    2   4   9
    root = Node(5, Node(3, Node(2), Node(4)), Node(8, None, Node(9)))

    #     5
    #      \
    #       8
    #      /
    #     6
    right_heavy_with_left_child = Node(5, None, Node(8, Node(6)))

    test_cases = [
        (root, 8),                              # largest is 9, its parent is 8
        (right_heavy_with_left_child, 6),       # largest is 8, its left subtree max is 6
        (Node(1, Node(0), None), 0),            # simple 2-node tree
        (Node(1), None),                        # single node, no second largest
        (None, None),                            # empty tree
    ]

    for i, (tree, expected) in enumerate(test_cases, 1):
        result = second_largest(tree)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
