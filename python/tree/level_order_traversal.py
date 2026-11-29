r"""
This problem was asked by Microsoft.

Print the nodes in a binary tree level-wise. For example, the following
should print 1, 2, 3, 4, 5.

  1
 / \
2   3
   / \
  4   5
"""

import io
from collections import deque
from contextlib import redirect_stdout


class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def level_order(root):
    """
    Breadth-first traversal that processes one whole level per loop
    iteration, returning a list of levels (each a list of values, left
    to right).

    Time Complexity: O(n)
    Space Complexity: O(w), where w is the maximum width of the tree
    """
    if root is None:
        return []

    levels = []
    queue = deque([root])
    while queue:
        level = []
        for _ in range(len(queue)):
            node = queue.popleft()
            level.append(node.val)
            if node.left is not None:
                queue.append(node.left)
            if node.right is not None:
                queue.append(node.right)
        levels.append(level)
    return levels


def print_level_order(root):
    flat = [val for level in level_order(root) for val in level]
    print(", ".join(str(v) for v in flat))


# --- Test Suite ---

def run_tests():
    #   1
    #  / \
    # 2   3
    #    / \
    #   4   5
    tree = Node(1, Node(2), Node(3, Node(4), Node(5)))

    result1 = level_order(tree)
    print(f"Test 1: {'PASS' if result1 == [[1], [2, 3], [4, 5]] else 'FAIL'} | Levels | Expected: [[1], [2, 3], [4, 5]], Got: {result1}")

    flat = [v for level in result1 for v in level]
    print(f"Test 2: {'PASS' if flat == [1, 2, 3, 4, 5] else 'FAIL'} | Flattened order | Expected: [1, 2, 3, 4, 5], Got: {flat}")

    result3 = level_order(None)
    print(f"Test 3: {'PASS' if result3 == [] else 'FAIL'} | Empty tree | Expected: [], Got: {result3}")

    buffer = io.StringIO()
    with redirect_stdout(buffer):
        print_level_order(tree)
    printed = buffer.getvalue()
    print(f"Test 4: {'PASS' if printed == '1, 2, 3, 4, 5' + chr(10) else 'FAIL'} | Printed output | Expected: '1, 2, 3, 4, 5\\n', Got: {printed!r}")

    result5 = level_order(Node(9))
    print(f"Test 5: {'PASS' if result5 == [[9]] else 'FAIL'} | Single node | Expected: [[9]], Got: {result5}")

    chain = Node(1, Node(2, Node(3)))
    result6 = level_order(chain)
    print(f"Test 6: {'PASS' if result6 == [[1], [2], [3]] else 'FAIL'} | Left-skewed chain | Expected: [[1], [2], [3]], Got: {result6}")


if __name__ == "__main__":
    run_tests()
