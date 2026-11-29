"""
This problem was asked by Facebook.

Given a binary tree, return the level of the tree with minimum sum.
"""

from collections import deque


class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def min_sum_level(root):
    """
    Level-order traversal, summing each level as it is drained. Levels
    are numbered from 0 at the root. Node values may be negative, so a
    deeper level can easily beat a shallower one. On a tie the shallowest
    level is returned. An empty tree has no levels, so returns None.

    Time Complexity: O(n)
    Space Complexity: O(w), where w is the maximum width of the tree
    """
    if root is None:
        return None

    best_level, best_sum = 0, None
    level = 0
    queue = deque([root])
    while queue:
        level_sum = 0
        for _ in range(len(queue)):
            node = queue.popleft()
            level_sum += node.val
            if node.left is not None:
                queue.append(node.left)
            if node.right is not None:
                queue.append(node.right)
        if best_sum is None or level_sum < best_sum:
            best_level, best_sum = level, level_sum
        level += 1

    return best_level


# --- Test Suite ---

def run_tests():
    test_cases = [
        # sums by level: [1, 5, 9]
        ("minimum at the root", Node(1, Node(2, Node(4), Node(5)), Node(3)), 0),
        # sums by level: [10, -3, -2]
        ("negative values, middle level wins", Node(10, Node(-5, Node(-3)), Node(2, Node(1))), 1),
        # sums by level: [1, -2, -9]
        ("deepest level wins", Node(1, Node(-2, Node(-9))), 2),
        # sums by level: [2, 2] -> tie goes to the shallowest
        ("tie returns shallowest", Node(2, Node(1), Node(1)), 0),
        ("empty tree", None, None),
        ("single node", Node(7), 0),
    ]

    for i, (name, tree, expected) in enumerate(test_cases, 1):
        result = min_sum_level(tree)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | {name} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
