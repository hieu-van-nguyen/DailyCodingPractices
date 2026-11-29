r"""
This question was asked by BufferBox.

Given a binary tree where all nodes are either 0 or 1, prune the tree so
that subtrees containing all 0s are removed.

For example, given the following tree:

   0
  / \
 1   0
    / \
   1   0
  / \
 0   0

should be pruned to:

   0
  / \
 1   0
    /
   1

We do not remove the tree at the root or its left child because it still
has a 1 as a descendant.
"""


class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def prune(root):
    """
    Post-order: prune both children first, then a node is removable
    exactly when it is a 0 and nothing survived beneath it. Returns the
    (possibly None) new root; a tree that is entirely 0s prunes to None.
    Mutates the tree in place.

    Time Complexity: O(n)
    Space Complexity: O(h) recursion depth
    """
    if root is None:
        return None

    root.left = prune(root.left)
    root.right = prune(root.right)

    if root.val == 0 and root.left is None and root.right is None:
        return None
    return root


def to_tuple(node):
    """Nested-tuple snapshot (val, left, right) for easy comparison."""
    if node is None:
        return None
    return (node.val, to_tuple(node.left), to_tuple(node.right))


# --- Test Suite ---

def run_tests():
    #     0
    #    / \
    #   1   0
    #      / \
    #     1   0
    #    / \
    #   0   0
    tree = Node(0, Node(1), Node(0, Node(1, Node(0), Node(0)), Node(0)))
    expected = (0, (1, None, None), (0, (1, None, None), None))
    result = to_tuple(prune(tree))
    print(f"Test 1: {'PASS' if result == expected else 'FAIL'} | prompt example | Expected: {expected}, Got: {result}")

    result = prune(Node(0, Node(0), Node(0, Node(0))))
    print(f"Test 2: {'PASS' if result is None else 'FAIL'} | all zeros prunes to nothing | Expected: None, Got: {to_tuple(result)}")

    result = to_tuple(prune(Node(1, Node(1), Node(1))))
    print(f"Test 3: {'PASS' if result == (1, (1, None, None), (1, None, None)) else 'FAIL'} | all ones is untouched | Got: {result}")

    result = prune(None)
    print(f"Test 4: {'PASS' if result is None else 'FAIL'} | empty tree | Expected: None, Got: {result}")

    # A 0 with a deep 1 beneath it must be kept all the way down.
    chain = Node(0, Node(0, Node(0, Node(1))))
    result = to_tuple(prune(chain))
    expected = (0, (0, (0, (1, None, None), None), None), None)
    print(f"Test 5: {'PASS' if result == expected else 'FAIL'} | zeros on the path to a deep 1 are kept | Got: {result}")

    # Only the 0-leaf is removed; the root 1 stays.
    result = to_tuple(prune(Node(1, Node(0), None)))
    print(f"Test 6: {'PASS' if result == (1, None, None) else 'FAIL'} | a 1-root loses its 0-leaf | Got: {result}")

    # A single 0 node is itself an all-zero tree.
    print(f"Test 7: {'PASS' if prune(Node(0)) is None else 'FAIL'} | single 0 node prunes to None")


if __name__ == "__main__":
    run_tests()
