r"""
This question was asked by Apple.

Given a binary tree, find a minimum path sum from root to a leaf.

For example, the minimum path in this tree is [10, 5, 1, -1], which has
sum 15.

  10
 /  \
5    5
 \     \
   2    1
       /
     -1
"""


class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def min_root_to_leaf_path(root):
    """
    A leaf is a node with no children (an internal node with one child is
    not a leaf, so a path can't stop there). Recursively, the best path
    from a node is its value followed by the cheaper of its children's
    best paths; a leaf's best path is just itself. Returns
    (sum, path), or (None, []) for an empty tree.

    Time Complexity: O(n)
    Space Complexity: O(h) recursion depth
    """
    def best(node):
        if node.left is None and node.right is None:
            return node.val, [node.val]
        options = [best(child) for child in (node.left, node.right) if child is not None]
        child_sum, child_path = min(options, key=lambda option: option[0])
        return node.val + child_sum, [node.val] + child_path

    if root is None:
        return None, []
    return best(root)


# --- Test Suite ---

def run_tests():
    #   10
    #  /  \
    # 5    5
    #  \     \
    #   2     1
    #        /
    #      -1
    tree = Node(10, Node(5, None, Node(2)), Node(5, None, Node(1, Node(-1))))
    result = min_root_to_leaf_path(tree)
    print(f"Test 1: {'PASS' if result == (15, [10, 5, 1, -1]) else 'FAIL'} | prompt example | Expected: (15, [10, 5, 1, -1]), Got: {result}")

    result = min_root_to_leaf_path(Node(4))
    print(f"Test 2: {'PASS' if result == (4, [4]) else 'FAIL'} | single node | Expected: (4, [4]), Got: {result}")

    result = min_root_to_leaf_path(None)
    print(f"Test 3: {'PASS' if result == (None, []) else 'FAIL'} | empty tree | Expected: (None, []), Got: {result}")

    # The root has only a left child, so the path must continue down to a
    # leaf: stopping at the root (sum 1, which looks cheaper than 1+9)
    # is not allowed because the root is not a leaf.
    one_child = Node(1, Node(9))
    result = min_root_to_leaf_path(one_child)
    print(f"Test 4: {'PASS' if result == (10, [1, 9]) else 'FAIL'} | node with one child is not a leaf | Expected: (10, [1, 9]), Got: {result}")

    # Negative values make a longer path cheaper than a shorter one.
    negative = Node(0, Node(1), Node(5, Node(-10)))
    result = min_root_to_leaf_path(negative)
    print(f"Test 5: {'PASS' if result == (-5, [0, 5, -10]) else 'FAIL'} | longer path with negatives wins | Expected: (-5, [0, 5, -10]), Got: {result}")

    skewed = Node(3, Node(2, Node(1)))
    result = min_root_to_leaf_path(skewed)
    print(f"Test 6: {'PASS' if result == (6, [3, 2, 1]) else 'FAIL'} | left-skewed chain | Expected: (6, [3, 2, 1]), Got: {result}")


if __name__ == "__main__":
    run_tests()
