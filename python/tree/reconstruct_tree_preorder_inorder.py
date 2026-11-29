r"""
This problem was asked by Google.

Given pre-order and in-order traversals of a binary tree, write a
function to reconstruct the tree.

For example, given the following preorder traversal:

[a, b, d, e, c, f, g]

And the following inorder traversal:

[d, b, e, a, f, c, g]

You should return the following tree:

    a
   / \
  b   c
 / \ / \
d  e f  g
"""


class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def build_tree(preorder, inorder):
    """
    The first element of `preorder` is always the current subtree's
    root. Its position in `inorder` splits that traversal into the left
    subtree's in-order sequence (everything before it) and the right
    subtree's (everything after), and their sizes tell us exactly how to
    split the remaining `preorder` slice the same way. A precomputed
    value -> index map turns each lookup into an O(1) operation instead
    of a linear scan.

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    index_of = {val: i for i, val in enumerate(inorder)}
    pre_iter = iter(preorder)

    def build(in_start, in_end):
        if in_start > in_end:
            return None

        root_val = next(pre_iter)
        root = Node(root_val)

        mid = index_of[root_val]
        root.left = build(in_start, mid - 1)
        root.right = build(mid + 1, in_end)

        return root

    return build(0, len(inorder) - 1)


def to_preorder(root):
    if root is None:
        return []
    return [root.val] + to_preorder(root.left) + to_preorder(root.right)


def to_inorder(root):
    if root is None:
        return []
    return to_inorder(root.left) + [root.val] + to_inorder(root.right)


# --- Test Suite ---

def run_tests():
    test_cases = [
        (['a', 'b', 'd', 'e', 'c', 'f', 'g'], ['d', 'b', 'e', 'a', 'f', 'c', 'g']),
        ([1], [1]),
        ([], []),
        ([1, 2, 3], [2, 1, 3]),     # balanced 3-node tree
        ([1, 2, 3], [3, 2, 1]),     # entirely left-skewed
    ]

    for i, (preorder, inorder) in enumerate(test_cases, 1):
        tree = build_tree(preorder, inorder)
        result_pre = to_preorder(tree)
        result_in = to_inorder(tree)
        status = "PASS" if result_pre == preorder and result_in == inorder else "FAIL"
        print(f"Test {i}: {status} | preorder={preorder}, inorder={inorder} | Rebuilt preorder={result_pre}, inorder={result_in}")


if __name__ == "__main__":
    run_tests()
