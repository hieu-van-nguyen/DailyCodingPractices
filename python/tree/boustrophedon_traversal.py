r"""
This problem was asked by Morgan Stanley.

In Ancient Greece, it was common to write text with the first line going
left to right, the second line going right to left, and continuing to go
back and forth. This style was called "boustrophedon".

Given a binary tree, write an algorithm to print the nodes in
boustrophedon order.

For example, given the following tree:

       1
    /     \
  2         3
 / \       / \
4   5     6   7

You should return [1, 3, 2, 4, 5, 6, 7]
"""

from collections import deque


class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def boustrophedon(root):
    """
    Level-order traversal in which every second level is read backwards.
    Process one whole level at a time from a queue, collecting its values
    left to right; reverse that level's list when the level number is odd
    (the first level, number 0, goes left to right; the next goes right to
    left; and so on). The levels are concatenated into one list. An empty
    tree gives [].

    Time Complexity: O(n)
    Space Complexity: O(w) for the widest level w, plus the output
    """
    if root is None:
        return []

    order, queue, level = [], deque([root]), 0
    while queue:
        values = []
        for _ in range(len(queue)):
            node = queue.popleft()
            values.append(node.val)
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        order.extend(reversed(values) if level % 2 else values)
        level += 1
    return order


def boustrophedon_by_depth(root):
    """Independent oracle: a depth-first walk groups values by depth; odd depths are reversed."""
    levels = {}

    def walk(node, depth):
        if node is None:
            return
        levels.setdefault(depth, []).append(node.val)
        walk(node.left, depth + 1)
        walk(node.right, depth + 1)

    walk(root, 0)
    result = []
    for depth in sorted(levels):
        result.extend(reversed(levels[depth]) if depth % 2 else levels[depth])
    return result


# --- Test Suite ---

def run_tests():
    N = Node
    tree = N(1, N(2, N(4), N(5)), N(3, N(6), N(7)))
    result = boustrophedon(tree)
    print(f"Test 1: {'PASS' if result == [1, 3, 2, 4, 5, 6, 7] else 'FAIL'} | prompt example | Expected: [1, 3, 2, 4, 5, 6, 7], Got: {result}")

    print(f"Test 2: {'PASS' if boustrophedon(None) == [] else 'FAIL'} | empty tree")
    print(f"Test 3: {'PASS' if boustrophedon(N(9)) == [9] else 'FAIL'} | single node")

    # Four levels so the third level goes right to left again: 8..15 read as 8 9 10 11? No: level 3 is odd -> reversed.
    perfect = N(1, N(2, N(4, N(8), N(9)), N(5, N(10), N(11))), N(3, N(6, N(12), N(13)), N(7, N(14), N(15))))
    result = boustrophedon(perfect)
    expected = [1, 3, 2, 4, 5, 6, 7, 15, 14, 13, 12, 11, 10, 9, 8]
    print(f"Test 4: {'PASS' if result == expected else 'FAIL'} | four levels: left-to-right, right-to-left, left-to-right, right-to-left | Got: {result}")

    left_chain = N(1, N(2, N(3, N(4))))
    right_chain = N(1, None, N(2, None, N(3)))
    ok = boustrophedon(left_chain) == [1, 2, 3, 4] and boustrophedon(right_chain) == [1, 2, 3]
    print(f"Test 5: {'PASS' if ok else 'FAIL'} | chains have one node per level, so the order is unchanged")

    uneven = N(1, N(2, None, N(5)), N(3, N(6)))
    result = boustrophedon(uneven)
    print(f"Test 6: {'PASS' if result == [1, 3, 2, 5, 6] else 'FAIL'} | missing children are skipped, levels stay aligned | Got: {result}")

    import random
    rng = random.Random(77)
    labels = iter(range(10 ** 6))

    def random_tree(depth):
        if depth == 0 or rng.random() < 0.25:
            return None
        return N(next(labels), random_tree(depth - 1), random_tree(depth - 1))

    bad = []
    for _ in range(400):
        tree = random_tree(6)
        if boustrophedon(tree) != boustrophedon_by_depth(tree):
            bad.append(tree)
    print(f"Test 7: {'PASS' if not bad else 'FAIL'} | 400 seeded random trees match the depth-grouped oracle | Bad: {len(bad)}")


if __name__ == "__main__":
    run_tests()
