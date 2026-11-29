r"""
This problem was asked by Facebook.

Given a binary tree, return all paths from the root to leaves.

For example, given the tree:

   1
  / \
 2   3
    / \
   4   5

Return [[1, 2], [1, 3, 4], [1, 3, 5]].
"""


class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def root_to_leaf_paths(root):
    """
    DFS carrying one shared `path` list: push on the way down, pop on the
    way back up, and snapshot a copy whenever a leaf (no children) is
    reached. Visiting left before right yields paths in left-to-right
    leaf order.

    Time Complexity: O(n * h) -- each of up to n leaves copies a path of
    length up to h
    Space Complexity: O(h) recursion, plus the output
    """
    paths = []
    path = []

    def dfs(node):
        if node is None:
            return
        path.append(node.val)
        if node.left is None and node.right is None:
            paths.append(path[:])
        else:
            dfs(node.left)
            dfs(node.right)
        path.pop()

    dfs(root)
    return paths


# --- Test Suite ---

def run_tests():
    #   1
    #  / \
    # 2   3
    #    / \
    #   4   5
    tree = Node(1, Node(2), Node(3, Node(4), Node(5)))
    result1 = root_to_leaf_paths(tree)
    print(f"Test 1: {'PASS' if result1 == [[1, 2], [1, 3, 4], [1, 3, 5]] else 'FAIL'} | Prompt example | Expected: [[1, 2], [1, 3, 4], [1, 3, 5]], Got: {result1}")

    result2 = root_to_leaf_paths(Node(1))
    print(f"Test 2: {'PASS' if result2 == [[1]] else 'FAIL'} | Single node | Expected: [[1]], Got: {result2}")

    result3 = root_to_leaf_paths(None)
    print(f"Test 3: {'PASS' if result3 == [] else 'FAIL'} | Empty tree | Expected: [], Got: {result3}")

    chain = Node(1, Node(2, Node(3)))
    result4 = root_to_leaf_paths(chain)
    print(f"Test 4: {'PASS' if result4 == [[1, 2, 3]] else 'FAIL'} | Left chain | Expected: [[1, 2, 3]], Got: {result4}")

    # Each returned path must be its own list -- if the shared working
    # path were appended without copying, mutating one would corrupt
    # the others (and they'd all be empty after the final pop).
    result5 = root_to_leaf_paths(tree)
    result5[0].append(99)
    untouched = result5[1] == [1, 3, 4] and result5[2] == [1, 3, 5]
    print(f"Test 5: {'PASS' if untouched else 'FAIL'} | Paths are independent lists | Got: {result5}")


if __name__ == "__main__":
    run_tests()
