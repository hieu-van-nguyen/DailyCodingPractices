"""
This problem was asked by PayPal.

Given a binary tree, determine whether or not it is height-balanced. A
height-balanced binary tree can be defined as one in which the heights of
the two subtrees of any node never differ by more than one.
"""


class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def is_balanced(root):
    """
    One post-order pass that computes every node's height from its
    children's heights and checks the balance rule on the way, instead of
    recomputing heights at every node (which would cost O(n^2) on a long
    chain). The first node whose subtrees differ in height by more than
    one ends the search with False. The traversal uses an explicit stack,
    so a very deep tree cannot hit the recursion limit. An empty tree has
    height 0 and is balanced.

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    heights = {}                                  # id(node) -> height, filled children-first

    def height_of(child):
        return heights[id(child)] if child is not None else 0

    stack = [(root, False)]
    while stack:
        node, children_done = stack.pop()
        if node is None:
            continue
        if not children_done:
            stack.append((node, True))
            stack.append((node.right, False))
            stack.append((node.left, False))
        else:
            left, right = height_of(node.left), height_of(node.right)
            if abs(left - right) > 1:
                return False
            heights[id(node)] = 1 + max(left, right)
    return True


def is_balanced_naive(node):
    """Independent oracle: the textbook recursion that recomputes heights at every node."""
    def height(n):
        return 0 if n is None else 1 + max(height(n.left), height(n.right))

    if node is None:
        return True
    return (abs(height(node.left) - height(node.right)) <= 1
            and is_balanced_naive(node.left) and is_balanced_naive(node.right))


# --- Test Suite ---

def run_tests():
    N = Node
    print(f"Test 1: {'PASS' if is_balanced(None) is True else 'FAIL'} | empty tree | Expected: True")
    print(f"Test 2: {'PASS' if is_balanced(N(1)) is True else 'FAIL'} | single node | Expected: True")
    print(f"Test 3: {'PASS' if is_balanced(N(1, N(2))) is True else 'FAIL'} | a child on one side only: heights 1 and 0 | Expected: True")
    print(f"Test 4: {'PASS' if is_balanced(N(1, N(2, N(3)))) is False else 'FAIL'} | a chain of three: heights 2 and 0 | Expected: False")
    print(f"Test 5: {'PASS' if is_balanced(N(1, N(2, N(4), N(5)), N(3, N(6), N(7)))) is True else 'FAIL'} | perfect tree | Expected: True")

    # The root's two subtrees both have height 3, but the left one is itself unbalanced:
    # node 2 has a chain of height 2 on the left and nothing on the right.
    unbalanced_inside = N(1, N(2, N(4, N(8)), None), N(3, N(5, N(9)), N(6)))
    print(f"Test 6: {'PASS' if is_balanced(unbalanced_inside) is False else 'FAIL'} | balanced at the root but not deeper down | Expected: False")

    chain = None
    for i in range(5000):
        chain = N(i, chain)
    print(f"Test 7: {'PASS' if is_balanced(chain) is False else 'FAIL'} | a 5000-deep chain is handled without recursion | Expected: False")

    import random
    rng = random.Random(66)

    def random_tree(depth):
        if depth == 0 or rng.random() < 0.2:
            return None
        return N(0, random_tree(depth - 1), random_tree(depth - 1))

    bad, outcomes = [], set()
    for _ in range(400):
        tree = random_tree(5)
        result = is_balanced(tree)
        outcomes.add(result)
        if result != is_balanced_naive(tree):
            bad.append(tree)
    ok = not bad and outcomes == {True, False}
    print(f"Test 8: {'PASS' if ok else 'FAIL'} | 400 seeded random trees match the naive recursion (both outcomes occur) | Bad: {len(bad)}")


if __name__ == "__main__":
    run_tests()
