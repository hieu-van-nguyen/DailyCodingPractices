"""
This problem was asked by Oracle.

Given a binary search tree, find the floor and ceiling of a given integer.
The floor is the highest element in the tree less than or equal to an
integer, while the ceiling is the lowest element in the tree greater than
or equal to an integer.

If either value does not exist, return None.
"""


class TreeNode:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def floor_and_ceiling(root, x):
    """
    Walk down from the root once, remembering the best candidate seen.
    For the floor (the largest value <= x): at a node with val <= x, the
    node is a candidate, and anything better must be larger, so go right;
    at a node with val > x, the node is too big, so go left. The ceiling is
    the mirror image. Both searches share the same descent, so one pass
    finds both, and an exact match ends it early (floor = ceiling = x).

    Returns (floor, ceiling); either is None if no such element exists.

    Time Complexity: O(h), h = height of the tree
    Space Complexity: O(1)
    """
    floor = ceiling = None
    node = root
    while node is not None:
        if node.val == x:
            return x, x
        if node.val < x:
            floor = node.val
            node = node.right
        else:
            ceiling = node.val
            node = node.left
    return floor, ceiling


def insert(root, value):
    """Plain BST insertion (used to build test trees); duplicates are ignored."""
    if root is None:
        return TreeNode(value)
    node = root
    while True:
        if value == node.val:
            return root
        side = "left" if value < node.val else "right"
        if getattr(node, side) is None:
            setattr(node, side, TreeNode(value))
            return root
        node = getattr(node, side)


def floor_and_ceiling_by_sorting(root, x):
    """Independent oracle: flatten the tree in order and scan the sorted values."""
    values, stack, node = [], [], root
    while stack or node:
        while node:
            stack.append(node)
            node = node.left
        node = stack.pop()
        values.append(node.val)
        node = node.right
    below = [v for v in values if v <= x]
    above = [v for v in values if v >= x]
    return (max(below) if below else None, min(above) if above else None)


# --- Test Suite ---

def run_tests():
    root = None
    for value in (8, 3, 10, 1, 6, 14, 4, 7, 13):
        root = insert(root, value)

    test_cases = [
        (8, (8, 8)),          # exact match
        (5, (4, 6)),
        (2, (1, 3)),
        (0, (None, 1)),       # below everything: no floor
        (15, (14, None)),     # above everything: no ceiling
        (11, (10, 13)),
        (14, (14, 14)),
        (1, (1, 1)),
        (-100, (None, 1)),
        (9, (8, 10)),
    ]
    test_number = 0
    for x, expected in test_cases:
        test_number += 1
        result = floor_and_ceiling(root, x)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | x={x} | Expected: {expected}, Got: {result}")

    test_number += 1
    print(f"Test {test_number}: {'PASS' if floor_and_ceiling(None, 5) == (None, None) else 'FAIL'} | empty tree")
    test_number += 1
    single = TreeNode(5)
    ok = floor_and_ceiling(single, 5) == (5, 5) and floor_and_ceiling(single, 4) == (None, 5) and floor_and_ceiling(single, 6) == (5, None)
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | single-node tree")

    import random
    test_number += 1
    rng = random.Random(122)
    bad = []
    for _ in range(300):
        tree = None
        for value in rng.sample(range(-20, 40), rng.randint(0, 15)):
            tree = insert(tree, value)
        for x in range(-23, 43):
            if floor_and_ceiling(tree, x) != floor_and_ceiling_by_sorting(tree, x):
                bad.append(x)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 300 seeded random BSTs, every x from -23 to 42: matches the flatten-and-scan oracle | Bad x: {bad[:3]}")

    test_number += 1
    deep = TreeNode(0)
    node = deep
    for value in range(1, 100_000):
        node.right = TreeNode(value)
        node = node.right
    print(f"Test {test_number}: {'PASS' if floor_and_ceiling(deep, 77_777.5) == (77_777, 77_778) else 'FAIL'} | a 100000-node degenerate (linked-list shaped) tree is searched without recursion")


if __name__ == "__main__":
    run_tests()
