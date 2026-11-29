r"""
This problem was asked by Google.

Given a binary search tree and a range [a, b] (inclusive), return the sum of
the elements of the binary search tree within the range.

For example, given the following tree:

    5
   / \
  3   8
 / \ / \
2  4 6  10

and the range [4, 9], return 23 (5 + 4 + 6 + 8).
"""


class TreeNode:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def range_sum(root, low, high):
    """
    Walk the tree but skip the parts that cannot contain anything in
    [low, high], using the BST ordering: when a node is below the range
    (val < low), its whole LEFT subtree is smaller still, so only the right
    child matters; when it is above the range (val > high), only the left
    child matters. A node inside the range counts and both children are
    visited. Visits only the nodes in the range plus the nodes along the
    two boundary paths: O(h + k) for k elements in the range.

    The range is inclusive on both ends; an empty range (low > high) sums to
    0. An explicit stack is used so a degenerate (list-shaped) tree cannot
    overflow the recursion limit. Duplicate values, if the tree has any,
    are each counted.

    Time Complexity: O(h + k)
    Space Complexity: O(h)
    """
    if low > high:
        return 0
    total = 0
    stack = [root] if root else []
    while stack:
        node = stack.pop()
        if node.val < low:
            if node.right:
                stack.append(node.right)
        elif node.val > high:
            if node.left:
                stack.append(node.left)
        else:
            total += node.val
            if node.left:
                stack.append(node.left)
            if node.right:
                stack.append(node.right)
    return total


def range_sum_by_flattening(root, low, high):
    """Independent oracle: an in-order traversal of the whole tree, summing the values that fall in range."""
    values, stack, node = [], [], root
    while stack or node:
        while node:
            stack.append(node)
            node = node.left
        node = stack.pop()
        values.append(node.val)
        node = node.right
    return sum(v for v in values if low <= v <= high)


def insert(root, value):
    """Plain BST insertion (duplicates go right); used to build test trees."""
    if root is None:
        return TreeNode(value)
    node = root
    while True:
        side = "left" if value < node.val else "right"
        if getattr(node, side) is None:
            setattr(node, side, TreeNode(value))
            return root
        node = getattr(node, side)


# --- Test Suite ---

class CountingNode(TreeNode):
    visits = 0

    @property
    def val(self):
        CountingNode.visits += 1
        return self._val

    @val.setter
    def val(self, value):
        self._val = value


def run_tests():
    root = TreeNode(5, TreeNode(3, TreeNode(2), TreeNode(4)), TreeNode(8, TreeNode(6), TreeNode(10)))
    result = range_sum(root, 4, 9)
    print(f"Test 1: {'PASS' if result == 23 else 'FAIL'} | prompt example [4, 9]: 5 + 4 + 6 + 8 | Expected: 23, Got: {result}")

    test_cases = [
        ((2, 10), 38), ((0, 100), 38), ((6, 6), 6), ((7, 7), 0), ((9, 20), 10), ((-5, 1), 0),
        ((5, 5), 5), ((2, 2), 2), ((10, 10), 10), ((9, 4), 0), ((3, 8), 26),
    ]
    test_number = 1
    for (low, high), expected in test_cases:
        test_number += 1
        result = range_sum(root, low, high)
        print(f"Test {test_number}: {'PASS' if result == expected == range_sum_by_flattening(root, low, high) else 'FAIL'} | range [{low}, {high}] | Expected: {expected}, Got: {result}")

    test_number += 1
    print(f"Test {test_number}: {'PASS' if range_sum(None, 1, 5) == 0 else 'FAIL'} | empty tree")

    import random
    test_number += 1
    rng = random.Random(150)
    bad = []
    for _ in range(500):
        tree = None
        for value in [rng.randint(-20, 40) for _ in range(rng.randint(0, 20))]:       # duplicates possible
            tree = insert(tree, value)
        low, high = rng.randint(-25, 45), rng.randint(-25, 45)
        if range_sum(tree, low, high) != range_sum_by_flattening(tree, low, high):
            bad.append((low, high))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 500 seeded random BSTs (with duplicates) and random ranges match flatten-and-filter | Bad: {bad[:2]}")

    test_number += 1
    chain = TreeNode(0)
    node = chain
    for value in range(1, 100_000):
        node.right = TreeNode(value)
        node = node.right
    print(f"Test {test_number}: {'PASS' if range_sum(chain, 10, 20) == sum(range(10, 21)) else 'FAIL'} | a 100000-node list-shaped tree (no recursion)")

    test_number += 1
    n = 2 ** 14 - 1
    def balanced(low, high, cls):
        if low > high:
            return None
        mid = (low + high) // 2
        return cls(mid, balanced(low, mid - 1, cls), balanced(mid + 1, high, cls))
    tree = balanced(1, n, CountingNode)
    CountingNode.visits = 0
    result = range_sum(tree, 100, 110)
    print(f"Test {test_number}: {'PASS' if result == sum(range(100, 111)) and CountingNode.visits < 80 else 'FAIL'} | pruning: a narrow range in a {n}-node balanced tree touches only {CountingNode.visits} value reads, not {n}")


if __name__ == "__main__":
    run_tests()
