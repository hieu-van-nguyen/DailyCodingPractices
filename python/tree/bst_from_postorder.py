"""
This problem was asked by Google.

Given the sequence of keys visited by a postorder traversal of a binary
search tree, reconstruct the tree.

For example, given the sequence 2, 4, 3, 8, 7, 5, you should construct
the following tree:

    5
   / \\
  3   7
 / \\   \\
2   4   8
"""


class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def build_bst_from_postorder(postorder):
    """
    Postorder is left, right, root, so the LAST key is the root. Read the
    sequence backwards (root, then right subtree, then left subtree) and
    keep an open interval (low, high) that the next key must fall in: a
    key outside it belongs to some ancestor's other side, so the current
    subtree ends there. Going right first is essential, because reversed
    postorder visits the right subtree before the left one.

    Keys are assumed distinct. If the sequence is not the postorder of any
    BST (a key out of range is left over, or a key repeats), ValueError
    is raised. An empty sequence returns None.

    Time Complexity: O(n)
    Space Complexity: O(h) recursion, h up to n for a skewed tree
    """
    index = len(postorder) - 1

    def build(low, high):
        nonlocal index
        if index < 0 or not (low < postorder[index] < high):
            return None
        node = Node(postorder[index])
        index -= 1
        node.right = build(node.val, high)
        node.left = build(low, node.val)
        return node

    root = build(float("-inf"), float("inf"))
    if index != -1:
        raise ValueError("sequence is not the postorder traversal of a BST")
    return root


def postorder_of(node):
    if node is None:
        return []
    return postorder_of(node.left) + postorder_of(node.right) + [node.val]


def to_tuple(node):
    """Structure as (val, left, right) tuples, None for an empty child."""
    if node is None:
        return None
    return (node.val, to_tuple(node.left), to_tuple(node.right))


def insert(root, val):
    if root is None:
        return Node(val)
    if val < root.val:
        root.left = insert(root.left, val)
    else:
        root.right = insert(root.right, val)
    return root


# --- Test Suite ---

def run_tests():
    result = to_tuple(build_bst_from_postorder([2, 4, 3, 8, 7, 5]))
    expected = (5, (3, (2, None, None), (4, None, None)), (7, None, (8, None, None)))
    print(f"Test 1: {'PASS' if result == expected else 'FAIL'} | prompt example | Expected: {expected}, Got: {result}")

    print(f"Test 2: {'PASS' if build_bst_from_postorder([]) is None else 'FAIL'} | empty sequence -> None")

    result = to_tuple(build_bst_from_postorder([7]))
    print(f"Test 3: {'PASS' if result == (7, None, None) else 'FAIL'} | single key | Got: {result}")

    result = to_tuple(build_bst_from_postorder([1, 2, 3]))
    expected = (3, (2, (1, None, None), None), None)
    print(f"Test 4: {'PASS' if result == expected else 'FAIL'} | left-skewed chain | Got: {result}")

    result = to_tuple(build_bst_from_postorder([3, 2, 1]))
    expected = (1, None, (2, None, (3, None, None)))
    print(f"Test 5: {'PASS' if result == expected else 'FAIL'} | right-skewed chain | Got: {result}")

    # Round trip against independently built trees: insert a random
    # permutation, take its postorder, rebuild, and compare structure.
    import random
    rng = random.Random(11)
    mismatches = []
    for _ in range(300):
        keys = rng.sample(range(100), rng.randint(1, 12))
        original = None
        for key in keys:
            original = insert(original, key)
        rebuilt = build_bst_from_postorder(postorder_of(original))
        if to_tuple(rebuilt) != to_tuple(original):
            mismatches.append(keys)
    print(f"Test 6: {'PASS' if not mismatches else 'FAIL'} | 300 seeded random BSTs round-trip with identical structure | Mismatches: {mismatches[:2]}")

    for number, name, bad in ((7, "not a BST postorder", [3, 1, 2]), (8, "duplicate key", [1, 1])):
        try:
            build_bst_from_postorder(bad)
            print(f"Test {number}: FAIL | {name} {bad} | Expected: ValueError, Got: no exception")
        except ValueError:
            print(f"Test {number}: PASS | {name} {bad} raises ValueError")

    sequence = [2, 4, 3, 8, 7, 5]
    ok = postorder_of(build_bst_from_postorder(sequence)) == sequence
    print(f"Test 9: {'PASS' if ok else 'FAIL'} | the rebuilt tree's postorder is the input")


if __name__ == "__main__":
    run_tests()
