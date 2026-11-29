r"""
This problem was asked by Google.

Given the root of a binary search tree, and a target K, return two nodes
in the tree whose sum equals K.

For example, given the following tree and K of 20

    10
   /   \
 5      15
       /  \
     11    15

Return the nodes 5 and 15
"""


class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def find_two_sum(root, k):
    """
    An in-order traversal of a BST yields its nodes in sorted order, so
    the problem becomes the classic sorted two-sum: one pointer at the
    smallest node, one at the largest, move the low pointer up when the
    sum is too small and the high pointer down when it is too large.
    The two pointers always refer to different list positions, so the
    same node is never used twice (while duplicate *values* in different
    nodes are fine).

    Returns a (lower_node, higher_node) tuple, or None if no pair exists.

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    ordered = []
    stack = []
    node = root
    while stack or node is not None:
        while node is not None:
            stack.append(node)
            node = node.left
        node = stack.pop()
        ordered.append(node)
        node = node.right

    lo, hi = 0, len(ordered) - 1
    while lo < hi:
        total = ordered[lo].val + ordered[hi].val
        if total == k:
            return ordered[lo], ordered[hi]
        if total < k:
            lo += 1
        else:
            hi -= 1
    return None


# --- Test Suite ---

def run_tests():
    #     10
    #    /   \
    #  5      15
    #        /  \
    #      11    15
    n5, n11, n15b = Node(5), Node(11), Node(15)
    n15a = Node(15, n11, n15b)
    tree = Node(10, n5, n15a)
    all_nodes = {id(n) for n in (tree, n5, n11, n15a, n15b)}

    result = find_two_sum(tree, 20)
    values = sorted(n.val for n in result) if result else None
    ok = values == [5, 15] and result[0] is not result[1] and all(id(n) in all_nodes for n in result)
    print(f"Test 1: {'PASS' if ok else 'FAIL'} | prompt example, K=20 | Expected: [5, 15], Got: {values}")

    result = find_two_sum(tree, 100)
    print(f"Test 2: {'PASS' if result is None else 'FAIL'} | no pair sums to 100 | Expected: None, Got: {result}")

    result = find_two_sum(Node(10), 20)
    print(f"Test 3: {'PASS' if result is None else 'FAIL'} | a single node can't be used twice | Expected: None, Got: {result}")

    dup = Node(10, Node(10))
    result = find_two_sum(dup, 20)
    ok = result is not None and result[0] is not result[1] and result[0].val + result[1].val == 20
    print(f"Test 4: {'PASS' if ok else 'FAIL'} | two distinct nodes with equal values | Expected: a pair summing to 20")

    result = find_two_sum(tree, 21)
    values = sorted(n.val for n in result) if result else None
    print(f"Test 5: {'PASS' if values == [10, 11] else 'FAIL'} | K=21 | Expected: [10, 11], Got: {values}")

    result = find_two_sum(None, 5)
    print(f"Test 6: {'PASS' if result is None else 'FAIL'} | empty tree | Expected: None, Got: {result}")


if __name__ == "__main__":
    run_tests()
