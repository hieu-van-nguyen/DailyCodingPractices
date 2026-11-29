"""
This problem was asked by Amazon.

Given an integer N, construct all possible binary search trees with N
nodes.
"""

import itertools


class TreeNode:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def all_binary_search_trees(n):
    """
    Uses the keys 1..N. Each key in turn is the root; every key below it
    must go in the left subtree and every key above it in the right
    one, and those two ranges are independent. So the trees over a range
    [low, high] are every (left tree over [low, root-1], right tree over
    [root+1, high]) pairing, for every root. The empty range has exactly
    one tree: None.

    Each returned tree is a separate, fully independent structure: no node
    object is shared with another tree (the subtree lists are cloned when
    they are paired up), so changing one tree never changes another.

    N = 0 returns [None]: there is exactly one tree with no nodes, the
    empty tree. The count is the Catalan number C(N) = 1, 1, 2, 5, 14, 42,
    ...; the output itself is that many trees of N nodes each.

    Time Complexity: O(N * C(N)) to build and copy the output (the intermediate subtree lists are
    smaller than the final list, and cloning costs O(N) per tree)
    Space Complexity: O(N * C(N)) for the output
    """
    if n < 0:
        raise ValueError("N must not be negative")

    def clone(node):
        if node is None:
            return None
        return TreeNode(node.val, clone(node.left), clone(node.right))

    def build(low, high):
        if low > high:
            return [None]
        trees = []
        for root in range(low, high + 1):
            lefts, rights = build(low, root - 1), build(root + 1, high)       # each side is built once per root
            for left in lefts:
                for right in rights:
                    trees.append(TreeNode(root, clone(left), clone(right)))
        return trees

    return build(1, n)


def catalan(n):
    """Independent count: C(n) = C(0) C(n-1) + C(1) C(n-2) + ... + C(n-1) C(0)."""
    counts = [1]
    for size in range(1, n + 1):
        counts.append(sum(counts[i] * counts[size - 1 - i] for i in range(size)))
    return counts[n]


def serialize(node):
    """A string that identifies the tree's exact shape and keys."""
    if node is None:
        return "#"
    return f"({node.val} {serialize(node.left)} {serialize(node.right)})"


def shapes_by_insertion(n):
    """Independent oracle: insert each permutation of 1..N into a plain BST and collect the distinct results."""
    def insert(root, key):
        if root is None:
            return TreeNode(key)
        if key < root.val:
            root.left = insert(root.left, key)
        else:
            root.right = insert(root.right, key)
        return root

    shapes = set()
    for order in itertools.permutations(range(1, n + 1)):
        root = None
        for key in order:
            root = insert(root, key)
        shapes.add(serialize(root))
    return shapes


# --- Test Suite ---

def run_tests():
    def in_order(node):
        return in_order(node.left) + [node.val] + in_order(node.right) if node else []

    def is_bst(node, low=float("-inf"), high=float("inf")):
        return node is None or (low < node.val < high and is_bst(node.left, low, node.val) and is_bst(node.right, node.val, high))

    def node_ids(node):
        return [] if node is None else [id(node)] + node_ids(node.left) + node_ids(node.right)

    result = all_binary_search_trees(0)
    print(f"Test 1: {'PASS' if result == [None] else 'FAIL'} | N = 0: the single empty tree | Got: {result}")

    result = all_binary_search_trees(1)
    print(f"Test 2: {'PASS' if [serialize(t) for t in result] == ['(1 # #)'] else 'FAIL'} | N = 1")

    result = sorted(serialize(t) for t in all_binary_search_trees(2))
    print(f"Test 3: {'PASS' if result == ['(1 # (2 # #))', '(2 (1 # #) #)'] else 'FAIL'} | N = 2: two trees | Got: {result}")

    result = sorted(serialize(t) for t in all_binary_search_trees(3))
    expected = sorted(["(1 # (2 # (3 # #)))", "(1 # (3 (2 # #) #))", "(2 (1 # #) (3 # #))", "(3 (1 # (2 # #)) #)", "(3 (2 (1 # #) #) #)"])
    print(f"Test 4: {'PASS' if result == expected else 'FAIL'} | N = 3: the five trees | Got: {result}")

    counts = [len(all_binary_search_trees(n)) for n in range(0, 10)]
    print(f"Test 5: {'PASS' if counts == [1, 1, 2, 5, 14, 42, 132, 429, 1430, 4862] == [catalan(n) for n in range(10)] else 'FAIL'} | counts are the Catalan numbers 1..4862 for N = 0..9 | Got: {counts}")

    bad = []
    for n in range(1, 8):
        trees = all_binary_search_trees(n)
        serials = [serialize(t) for t in trees]
        if len(set(serials)) != len(trees) or not all(is_bst(t) and in_order(t) == list(range(1, n + 1)) for t in trees):
            bad.append(n)
    print(f"Test 6: {'PASS' if not bad else 'FAIL'} | N = 1..7: every tree is a valid BST holding exactly 1..N, and all trees are distinct | Bad N: {bad}")

    bad = [n for n in range(1, 7) if {serialize(t) for t in all_binary_search_trees(n)} != shapes_by_insertion(n)]
    print(f"Test 7: {'PASS' if not bad else 'FAIL'} | N = 1..6: the same set of trees as inserting every permutation into a BST | Bad N: {bad}")

    trees = all_binary_search_trees(5)
    ids = [i for tree in trees for i in node_ids(tree)]
    print(f"Test 8: {'PASS' if len(ids) == len(set(ids)) == 5 * len(trees) else 'FAIL'} | no node object is shared between (or within) trees")

    trees = all_binary_search_trees(4)
    before = [serialize(t) for t in trees]
    trees[0].val = 999
    walker = trees[0]
    while walker.left or walker.right:
        walker = walker.left or walker.right
    walker.val = -1
    ok = [serialize(t) for t in trees[1:]] == before[1:] and serialize(trees[0]) != before[0]
    print(f"Test 9: {'PASS' if ok else 'FAIL'} | editing one tree leaves all the others unchanged")

    try:
        all_binary_search_trees(-1)
        print("Test 10: FAIL | N = -1 | Expected: ValueError")
    except ValueError:
        print("Test 10: PASS | negative N raises ValueError")


if __name__ == "__main__":
    run_tests()
