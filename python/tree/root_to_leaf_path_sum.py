"""
This problem was asked by Uber.

Given a binary tree and an integer k, return whether there exists a root-to-leaf path that sums up to k.

For example, given k = 18 and the following binary tree:

```
    8
   / \\
  4   13
 / \\   \\
2   6   19
```

Return True since the path 8 -> 4 -> 6 sums to 18
"""


class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def has_path_sum(root, k):
    """
    Depth-first search carrying the sum of the path so far (iteratively,
    so a very deep tree cannot overflow the recursion limit). The sum is only
    tested at a LEAF, a node with no children, because the path must run
    all the way from the root down to a leaf: for [8, 4] with k = 12,
    8 -> 4 is a path to the node 4, but 4 is not a leaf if it has children.
    Values may be negative, so a partial sum above k proves nothing and
    nothing is pruned. An empty tree has no paths, so False.

    Time Complexity: O(n)
    Space Complexity: O(h) for height h
    """
    if root is None:
        return False
    stack = [(root, root.val)]
    while stack:
        node, total = stack.pop()
        if node.left is None and node.right is None:
            if total == k:
                return True
            continue
        if node.left is not None:
            stack.append((node.left, total + node.left.val))
        if node.right is not None:
            stack.append((node.right, total + node.right.val))
    return False


def leaf_path_sums(root):
    """Independent oracle: recursively list the sum of every root-to-leaf path."""
    if root is None:
        return []
    if root.left is None and root.right is None:
        return [root.val]
    return [root.val + s for child in (root.left, root.right) for s in leaf_path_sums(child)]


# --- Test Suite ---

def run_tests():
    import random

    tree = Node(8, Node(4, Node(2), Node(6)), Node(13, None, Node(19)))
    results = {k: has_path_sum(tree, k) for k in (18, 14, 40, 8, 12, 21, 0, 27)}
    expected = {18: True, 14: True, 40: True, 8: False, 12: False, 21: False, 0: False, 27: False}
    print(f"Test 1: {'PASS' if results[18] is True else 'FAIL'} | prompt example: 8 -> 4 -> 6 sums to 18 | Got: {results[18]}")
    print(f"Test 2: {'PASS' if results == expected and sorted(leaf_path_sums(tree)) == [14, 18, 40] else 'FAIL'} | the root-to-leaf sums are exactly 14, 18, 40; partial paths (8, 12, 21, 27) do not count | Got: {results}")

    print(f"Test 3: {'PASS' if has_path_sum(None, 0) is False else 'FAIL'} | an empty tree has no path")
    print(f"Test 4: {'PASS' if has_path_sum(Node(5), 5) is True and has_path_sum(Node(5), 4) is False else 'FAIL'} | a single node is a root-to-leaf path")

    tree = Node(1, Node(-2, Node(1), Node(3)), Node(-3, Node(-2)))
    print(f"Test 5: {'PASS' if has_path_sum(tree, -4) is True and has_path_sum(tree, 2) is True and has_path_sum(tree, -1) is False else 'FAIL'} | negative values: 1 + -3 + -2 = -4 and 1 + -2 + 3 = 2 (no pruning on partial sums)")

    lopsided = Node(10, Node(5))
    print(f"Test 6: {'PASS' if has_path_sum(lopsided, 15) is True and has_path_sum(lopsided, 10) is False else 'FAIL'} | a node with one child is not a leaf, so 10 alone does not count")

    test_number = 6
    rng = random.Random(194)

    def random_tree(depth):
        if depth == 0 or rng.random() < 0.2:
            return None
        return Node(rng.randint(-5, 9), random_tree(depth - 1), random_tree(depth - 1))

    test_number += 1
    bad = []
    for _ in range(1500):
        tree = random_tree(rng.randint(0, 6))
        sums = set(leaf_path_sums(tree))
        for k in range(-20, 40, 3):
            if has_path_sum(tree, k) != (k in sums):
                bad.append((k, sorted(sums)))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 1500 seeded random trees x 20 targets agree with the set of all path sums | Bad: {bad[:1]}")

    test_number += 1
    n = 100_000
    root = Node(1)
    node = root
    for _ in range(n - 1):
        node.left = Node(1)
        node = node.left
    print(f"Test {test_number}: {'PASS' if has_path_sum(root, n) is True and has_path_sum(root, n - 1) is False else 'FAIL'} | a chain {n} nodes deep (no recursion limit)")


if __name__ == "__main__":
    run_tests()
