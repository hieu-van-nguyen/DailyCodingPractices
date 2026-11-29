r"""
This problem was asked by Google.

Invert a binary tree.

For example, given the following tree:

    a
   / \
  b   c
 / \  /
d   e f

should become:

  a
 / \
 c  b
 \  / \
  f e  d
"""


class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def invert_tree(root):
    """
    Recursively swap each node's left and right children, then invert
    both (now-swapped) subtrees. Mutates the tree in place and returns
    the (unchanged) root for convenience.

    Time Complexity: O(n)
    Space Complexity: O(h), recursion depth
    """
    if root is None:
        return None

    root.left, root.right = root.right, root.left
    invert_tree(root.left)
    invert_tree(root.right)

    return root


def to_preorder(root):
    if root is None:
        return []
    return [root.val] + to_preorder(root.left) + to_preorder(root.right)


# --- Test Suite ---

def run_tests():
    #     a            a
    #    / \          / \
    #   b   c   ->   c   b
    #  / \  /         \ / \
    # d   e f          f e d
    d, e, f = Node('d'), Node('e'), Node('f')
    b = Node('b', left=d, right=e)
    c = Node('c', left=f)
    a = Node('a', left=b, right=c)

    invert_tree(a)
    result = to_preorder(a)
    # After inversion: a -> (c -> (None, f)) , (b -> (e, d))
    expected = ['a', 'c', 'f', 'b', 'e', 'd']
    print(f"Test 1: {'PASS' if result == expected else 'FAIL'} | Expected preorder: {expected}, Got: {result}")

    # Inverting twice should restore the original shape.
    invert_tree(a)
    result2 = to_preorder(a)
    original_expected = ['a', 'b', 'd', 'e', 'c', 'f']
    print(f"Test 2: {'PASS' if result2 == original_expected else 'FAIL'} | Double inversion restores original | Expected: {original_expected}, Got: {result2}")

    # Single node and empty tree.
    single = Node('x')
    invert_tree(single)
    print(f"Test 3: {'PASS' if single.left is None and single.right is None and single.val == 'x' else 'FAIL'} | Single node unchanged")

    result4 = invert_tree(None)
    print(f"Test 4: {'PASS' if result4 is None else 'FAIL'} | Empty tree | Expected: None, Got: {result4}")


if __name__ == "__main__":
    run_tests()
