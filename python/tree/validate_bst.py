"""
This problem was asked by LinkedIn.

Determine whether a tree is a valid binary search tree.

A binary search tree is a tree with two children, left and right, and
satisfies the constraint that the key in the left child must be less
than or equal to the root and the key in the right child must be
greater than or equal to the root.
"""


class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def is_valid_bst(root, lower=float('-inf'), upper=float('inf')):
    """
    Carry a (lower, upper) bound down from the root, not just a check
    against the immediate parent -- a node must respect every ancestor's
    constraint, not only its direct parent's. Each step down narrows the
    bound: going left tightens the upper bound to the current value,
    going right tightens the lower bound.

    Time Complexity: O(n)
    Space Complexity: O(h), recursion depth
    """
    if root is None:
        return True

    if not (lower <= root.val <= upper):
        return False

    return (is_valid_bst(root.left, lower, root.val)
            and is_valid_bst(root.right, root.val, upper))


# --- Test Suite ---

def run_tests():
    #   5
    #  / \
    # 3   8
    valid = Node(5, left=Node(3), right=Node(8))
    result1 = is_valid_bst(valid)
    print(f"Test 1: {'PASS' if result1 is True else 'FAIL'} | Valid small BST | Expected: True, Got: {result1}")

    #   5
    #  / \
    # 8   3   <- direct children swapped relative to the root
    invalid_direct = Node(5, left=Node(8), right=Node(3))
    result2 = is_valid_bst(invalid_direct)
    print(f"Test 2: {'PASS' if result2 is False else 'FAIL'} | Direct child violation | Expected: False, Got: {result2}")

    # Ancestor-bound violation that a parent-only check would miss:
    #      10
    #     /
    #    5
    #     \
    #      15     <- 15 > 5 passes a check against its immediate parent,
    #                 but 15 sits in 10's LEFT subtree, where every value
    #                 must be < 10. A BST checker that only compares each
    #                 node to its direct parent would wrongly call this
    #                 valid.
    grandparent_violation = Node(10, left=Node(5, right=Node(15)))
    result3 = is_valid_bst(grandparent_violation)
    print(f"Test 3: {'PASS' if result3 is False else 'FAIL'} | 15 violates ancestor 10 despite passing parent 5 | Expected: False, Got: {result3}")

    # Equal values allowed on both sides, per this prompt's <= / >= rule.
    equal_values = Node(5, left=Node(5), right=Node(5))
    result4 = is_valid_bst(equal_values)
    print(f"Test 4: {'PASS' if result4 is True else 'FAIL'} | Equal values allowed | Expected: True, Got: {result4}")

    # Single node and empty tree.
    print(f"Test 5: {'PASS' if is_valid_bst(Node(1)) is True else 'FAIL'} | Single node | Expected: True")
    print(f"Test 6: {'PASS' if is_valid_bst(None) is True else 'FAIL'} | Empty tree | Expected: True")


if __name__ == "__main__":
    run_tests()
