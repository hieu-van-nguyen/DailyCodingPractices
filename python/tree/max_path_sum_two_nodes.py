"""
This problem was asked by Google.

Given a binary tree of integers, find the maximum path sum between two
nodes. The path must go through at least one node, and does not need to
go through the root.
"""


class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def max_path_sum(root):
    """
    Post-order: for each node, compute the best sum obtainable by
    continuing a path *downward* from it through at most one child
    (needed by its parent to extend a path further up). While computing
    that, also check the best path that bends *at* this node, using both
    children -- that candidate can't be extended further by the parent,
    but it's a valid standalone path and a candidate for the global
    answer. Negative-sum branches are clipped to 0 so a path can simply
    skip a child subtree that would only hurt it.

    Time Complexity: O(n)
    Space Complexity: O(h), recursion depth
    """
    best = [float('-inf')]

    def downward(node):
        if node is None:
            return 0

        left_gain = max(downward(node.left), 0)
        right_gain = max(downward(node.right), 0)

        best[0] = max(best[0], node.val + left_gain + right_gain)

        return node.val + max(left_gain, right_gain)

    downward(root)
    return best[0]


# --- Test Suite ---

def run_tests():
    # Single node.
    result1 = max_path_sum(Node(5))
    print(f"Test 1: {'PASS' if result1 == 5 else 'FAIL'} | Single node | Expected: 5, Got: {result1}")

    #    1
    #   / \
    #  2   3
    # Best path: 2 -> 1 -> 3 = 6 (goes through the root).
    through_root = Node(1, left=Node(2), right=Node(3))
    result2 = max_path_sum(through_root)
    print(f"Test 2: {'PASS' if result2 == 6 else 'FAIL'} | Path through root | Expected: 6, Got: {result2}")

    #      -10
    #      /  \
    #     9    20
    #         /  \
    #        15   7
    # Best path: 15 -> 20 -> 7 = 42, doesn't touch the root at all.
    not_through_root = Node(-10, left=Node(9), right=Node(20, left=Node(15), right=Node(7)))
    result3 = max_path_sum(not_through_root)
    print(f"Test 3: {'PASS' if result3 == 42 else 'FAIL'} | Best path skips the root | Expected: 42, Got: {result3}")

    # All-negative tree: the best "path" is just the single least
    # negative node (a path must include at least one node).
    all_negative = Node(-3, left=Node(-5), right=Node(-1))
    result4 = max_path_sum(all_negative)
    print(f"Test 4: {'PASS' if result4 == -1 else 'FAIL'} | All-negative tree | Expected: -1, Got: {result4}")

    # Linear chain (no branching) -- the whole chain is the best path.
    chain = Node(1, left=Node(2, left=Node(3)))
    result5 = max_path_sum(chain)
    print(f"Test 5: {'PASS' if result5 == 6 else 'FAIL'} | Linear chain | Expected: 6, Got: {result5}")


if __name__ == "__main__":
    run_tests()
