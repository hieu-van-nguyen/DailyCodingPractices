r"""
This problem was asked by Yahoo.

Recall that a full binary tree is one in which each node is either a leaf
node, or has two children. Given a binary tree, convert it to a full one
by removing nodes with only one child.

For example, given the following tree:

         0
      /     \
    1         2
  /            \
3                 4
  \             /   \
    5          6     7

You should convert it to:

     0
  /     \
5         4
        /   \
       6     7
"""


class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def make_full(root):
    """
    Post-order. A node with two children stays, with both subtrees
    converted. A node with exactly one child is removed: it is replaced by
    its converted child subtree (which may itself have been replaced). A
    leaf stays as it is. The tree is edited in place by re-linking, and the
    root of the converted tree is returned, which is a different node when
    the original root had a single child (a chain of single children
    collapses to the leaf at its end). An empty tree stays empty.

    Time Complexity: O(n)
    Space Complexity: O(h) for the recursion
    """
    if root is None:
        return None
    if root.left is not None and root.right is not None:
        root.left = make_full(root.left)
        root.right = make_full(root.right)
        return root
    if root.left is not None:
        return make_full(root.left)
    if root.right is not None:
        return make_full(root.right)
    return root


def is_full(root):
    if root is None:
        return True
    if (root.left is None) != (root.right is None):
        return False
    return is_full(root.left) and is_full(root.right)


def to_tuple(node):
    return None if node is None else (node.val, to_tuple(node.left), to_tuple(node.right))


def preorder_of_kept_nodes(node):
    """Independent oracle input: values of nodes with 0 or 2 children, in preorder, from the ORIGINAL tree."""
    if node is None:
        return []
    kept = [node.val] if (node.left is None) == (node.right is None) else []
    return kept + preorder_of_kept_nodes(node.left) + preorder_of_kept_nodes(node.right)


def preorder(node):
    return [] if node is None else [node.val] + preorder(node.left) + preorder(node.right)


# --- Test Suite ---

def run_tests():
    N = Node
    tree = N(0, N(1, N(3, None, N(5))), N(2, None, N(4, N(6), N(7))))
    result = to_tuple(make_full(tree))
    expected = (0, (5, None, None), (4, (6, None, None), (7, None, None)))
    print(f"Test 1: {'PASS' if result == expected else 'FAIL'} | prompt example | Expected: {expected}, Got: {result}")

    print(f"Test 2: {'PASS' if make_full(None) is None else 'FAIL'} | empty tree")
    print(f"Test 3: {'PASS' if to_tuple(make_full(N(1))) == (1, None, None) else 'FAIL'} | single node stays")

    result = to_tuple(make_full(N(1, N(2, None, N(3)))))
    print(f"Test 4: {'PASS' if result == (3, None, None) else 'FAIL'} | a chain of single children collapses to its leaf, so the root changes | Got: {result}")

    full = N(1, N(2, N(4), N(5)), N(3))
    snapshot = to_tuple(full)
    print(f"Test 5: {'PASS' if to_tuple(make_full(full)) == snapshot else 'FAIL'} | a tree that is already full is unchanged")

    # A one-child node in the middle of a deeper tree: 1 -> (2 -> 3 only-right) and 4.
    tree = N(1, N(2, None, N(3, N(5), N(6))), N(4))
    result = to_tuple(make_full(tree))
    expected = (1, (3, (5, None, None), (6, None, None)), (4, None, None))
    print(f"Test 6: {'PASS' if result == expected else 'FAIL'} | a single-child node deep inside is spliced out | Got: {result}")

    import random
    rng = random.Random(73)
    labels = iter(range(10 ** 6))

    def random_tree(depth):
        if depth == 0 or rng.random() < 0.25:
            return None
        return N(next(labels), random_tree(depth - 1), random_tree(depth - 1))

    bad = []
    for _ in range(400):
        original = random_tree(6)
        expected_values = preorder_of_kept_nodes(original)
        result = make_full(original)
        if not is_full(result) or preorder(result) != expected_values:
            bad.append(expected_values)
    print(f"Test 7: {'PASS' if not bad else 'FAIL'} | 400 seeded random trees: the result is full and holds exactly the 0- and 2-child nodes in their original preorder | Bad: {len(bad)}")


if __name__ == "__main__":
    run_tests()
