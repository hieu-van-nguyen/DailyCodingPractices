"""
This problem was asked by Etsy.

Given a sorted array, convert it into a height-balanced binary search tree.
"""


class TreeNode:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def sorted_array_to_bst(values):
    """
    Make the middle element the root: everything before it is not larger
    and goes into the left subtree, everything after it is not smaller
    and goes into the right subtree, and the two halves differ in size by
    at most one. Doing the same recursively keeps every node's two
    subtrees within one level of each other, so the tree is height-balanced
    (and, in fact, as short as a tree of that size can be:
    n.bit_length() levels). For an even count, the lower of the two
    middle elements is the root.

    The recursion works on index ranges, so no sub-lists are copied, and
    its depth is only about log2(n). Raises ValueError if the array is not
    sorted (non-decreasing; equal values are allowed). An empty array gives
    None.

    Time Complexity: O(n)
    Space Complexity: O(log n) of recursion, plus the O(n) tree
    """
    if any(values[i] > values[i + 1] for i in range(len(values) - 1)):
        raise ValueError("input must be sorted")

    def build(low, high):
        if low > high:
            return None
        mid = (low + high) // 2
        return TreeNode(values[mid], build(low, mid - 1), build(mid + 1, high))

    return build(0, len(values) - 1)


# --- Test Suite ---

def run_tests():
    def in_order(node):
        return in_order(node.left) + [node.val] + in_order(node.right) if node else []

    def height(node):
        return 0 if node is None else 1 + max(height(node.left), height(node.right))

    def is_balanced(node):
        return node is None or (abs(height(node.left) - height(node.right)) <= 1 and is_balanced(node.left) and is_balanced(node.right))

    def is_bst(node, low=float("-inf"), high=float("inf")):
        return node is None or (low <= node.val <= high and is_bst(node.left, low, node.val) and is_bst(node.right, node.val, high))

    def shape(node):
        return None if node is None else (node.val, shape(node.left), shape(node.right))

    print(f"Test 1: {'PASS' if sorted_array_to_bst([]) is None else 'FAIL'} | empty array gives no tree")
    print(f"Test 2: {'PASS' if shape(sorted_array_to_bst([7])) == (7, None, None) else 'FAIL'} | one element")

    result = shape(sorted_array_to_bst([1, 2, 3]))
    print(f"Test 3: {'PASS' if result == (2, (1, None, None), (3, None, None)) else 'FAIL'} | three elements: the middle is the root | Got: {result}")

    result = shape(sorted_array_to_bst([1, 2, 3, 4]))
    print(f"Test 4: {'PASS' if result == (2, (1, None, None), (3, None, (4, None, None))) else 'FAIL'} | four elements: the lower middle is the root | Got: {result}")

    result = shape(sorted_array_to_bst([1, 2, 3, 4, 5, 6, 7]))
    expected = (4, (2, (1, None, None), (3, None, None)), (6, (5, None, None), (7, None, None)))
    print(f"Test 5: {'PASS' if result == expected else 'FAIL'} | seven elements make a perfect tree | Got: {result}")

    bad = []
    for n in range(0, 200):
        values = list(range(n))
        root = sorted_array_to_bst(values)
        if not (in_order(root) == values and is_bst(root) and is_balanced(root) and height(root) == n.bit_length()):
            bad.append(n)
    print(f"Test 6: {'PASS' if not bad else 'FAIL'} | sizes 0-199: in-order equals the input, valid BST, height-balanced, and the minimum possible height | Bad: {bad[:5]}")

    values = [1, 1, 2, 2, 2, 3, 3]
    root = sorted_array_to_bst(values)
    print(f"Test 7: {'PASS' if in_order(root) == values and is_bst(root) and is_balanced(root) else 'FAIL'} | duplicates are kept and the tree stays balanced")

    values = [-9, -3, 0, 5, 9]
    root = sorted_array_to_bst(values)
    print(f"Test 8: {'PASS' if shape(root) == (0, (-9, None, (-3, None, None)), (5, None, (9, None, None))) and is_balanced(root) else 'FAIL'} | negative numbers | Got: {shape(root)}")

    errors = []
    for bad_input in ([2, 1], [1, 3, 2], [5, 4, 3]):
        try:
            sorted_array_to_bst(bad_input)
            errors.append(bad_input)
        except ValueError:
            pass
    print(f"Test 9: {'PASS' if not errors else 'FAIL'} | unsorted input raises ValueError | Accepted: {errors}")

    values = list(range(100_000))
    root = sorted_array_to_bst(values)
    print(f"Test 10: {'PASS' if height(root) == 17 and in_order(root) == values else 'FAIL'} | 100000 elements: height 17 = ceil(log2(100001))")

    original = [1, 2, 3, 4]
    sorted_array_to_bst(original)
    print(f"Test 11: {'PASS' if original == [1, 2, 3, 4] else 'FAIL'} | the input is not modified")


if __name__ == "__main__":
    run_tests()
