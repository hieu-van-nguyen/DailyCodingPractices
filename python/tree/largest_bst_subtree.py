"""
This problem was asked by Apple.

Given a tree, find the largest tree/subtree that is a BST.

Given a tree, return the size of the largest tree/subtree that is a BST.

(Using the same BST definition as p89: the left subtree's values are all
<= the root, and the right subtree's values are all >= the root.)
"""


class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def largest_bst_subtree(root):
    """
    Post-order: for each node, first learn whether its left and right
    subtrees are themselves valid BSTs (and their size/min/max), then
    decide whether the current node extends that into a larger valid
    BST or whether the subtree is broken. Returns
    (is_bst, size, min_val, max_val) per subtree so each parent can
    check the <=/>= constraint against its children's min/max without
    re-walking the subtree.

    Whenever a subtree turns out not to be a BST, its reported size is
    irrelevant to the parent (the parent can never be a BST either), but
    the running best-size-found-so-far has already recorded it.

    Time Complexity: O(n)
    Space Complexity: O(h), recursion depth
    """
    best = [0]

    def helper(node):
        if node is None:
            return True, 0, float('inf'), float('-inf')

        left_is_bst, left_size, left_min, left_max = helper(node.left)
        right_is_bst, right_size, right_min, right_max = helper(node.right)

        if left_is_bst and right_is_bst and left_max <= node.val <= right_min:
            size = left_size + right_size + 1
            best[0] = max(best[0], size)
            return True, size, min(left_min, node.val), max(right_max, node.val)

        return False, 0, float('-inf'), float('inf')

    helper(root)
    return best[0]


# --- Test Suite ---

def run_tests():
    # Entire tree is a valid BST -> answer is the whole tree's size.
    whole_bst = Node(5, left=Node(3), right=Node(8))
    result1 = largest_bst_subtree(whole_bst)
    print(f"Test 1: {'PASS' if result1 == 3 else 'FAIL'} | Entire tree is a BST | Expected: 3, Got: {result1}")

    #        10
    #       /  \
    #      5    15
    #     / \     \
    #    1   8     7   <- 7 breaks the BST property at the root (7 < 10
    #                     but sits in the right subtree), and also at 15
    #                     (7 < 15, fine) -- but the left subtree {5,1,8}
    #                     is itself a valid 3-node BST.
    left_subtree_bst = Node(
        10,
        left=Node(5, left=Node(1), right=Node(8)),
        right=Node(15, right=Node(7)),
    )
    result2 = largest_bst_subtree(left_subtree_bst)
    print(f"Test 2: {'PASS' if result2 == 3 else 'FAIL'} | Largest valid BST is the left subtree | Expected: 3, Got: {result2}")

    # Single node.
    result3 = largest_bst_subtree(Node(42))
    print(f"Test 3: {'PASS' if result3 == 1 else 'FAIL'} | Single node | Expected: 1, Got: {result3}")

    # Empty tree.
    result4 = largest_bst_subtree(None)
    print(f"Test 4: {'PASS' if result4 == 0 else 'FAIL'} | Empty tree | Expected: 0, Got: {result4}")

    # Equal values allowed (per the <=/>= rule) without breaking the BST.
    equal_values = Node(5, left=Node(5), right=Node(5))
    result5 = largest_bst_subtree(equal_values)
    print(f"Test 5: {'PASS' if result5 == 3 else 'FAIL'} | Equal values form a valid BST | Expected: 3, Got: {result5}")


if __name__ == "__main__":
    run_tests()
