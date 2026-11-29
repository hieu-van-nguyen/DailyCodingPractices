r"""
This problem was asked by Apple.

Given the root of a binary tree, find the most frequent subtree sum. The
subtree sum of a node is the sum of all values under a node, including
the node itself.

For example, given the following tree:

  5
 / \
2  -5

Return 2 as it occurs twice: once as the left leaf, and once as the sum
of 2 + 5 - 5
"""

from collections import Counter


class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def subtree_sum_counts(root):
    """
    One post-order pass: a node's subtree sum is its value plus its
    children's subtree sums, so each sum is computed once from already-
    known child results and tallied in a Counter. Iterative, so a deeply
    skewed tree can't hit the recursion limit.

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    counts = Counter()
    if root is None:
        return counts

    sums = {}                               # id(node) -> its subtree sum
    stack = [(root, False)]
    while stack:
        node, children_done = stack.pop()
        if not children_done:
            stack.append((node, True))
            for child in (node.left, node.right):
                if child is not None:
                    stack.append((child, False))
        else:
            total = node.val
            for child in (node.left, node.right):
                if child is not None:
                    total += sums.pop(id(child))
            sums[id(node)] = total
            counts[total] += 1
    return counts


def most_frequent_subtree_sums(root):
    """All subtree sums tied for the highest frequency, sorted ascending ([] for an empty tree)."""
    counts = subtree_sum_counts(root)
    if not counts:
        return []
    top = max(counts.values())
    return sorted(total for total, count in counts.items() if count == top)


def most_frequent_subtree_sum(root):
    """
    The most frequent subtree sum; if several sums tie, the smallest is
    returned (use most_frequent_subtree_sums for all of them). None for
    an empty tree.
    """
    best = most_frequent_subtree_sums(root)
    return best[0] if best else None


def subtree_sum_counts_brute_force(root):
    """Independent oracle: for every node, re-walk its whole subtree (O(n^2))."""
    def values_under(node):
        if node is None:
            return []
        return [node.val] + values_under(node.left) + values_under(node.right)

    def nodes_of(node):
        if node is None:
            return []
        return [node] + nodes_of(node.left) + nodes_of(node.right)

    return Counter(sum(values_under(node)) for node in nodes_of(root))


# --- Test Suite ---

def run_tests():
    tree = Node(5, Node(2), Node(-5))
    result = most_frequent_subtree_sum(tree)
    print(f"Test 1: {'PASS' if result == 2 else 'FAIL'} | prompt example | Expected: 2, Got: {result}")

    counts = subtree_sum_counts(tree)
    print(f"Test 2: {'PASS' if counts == {2: 2, -5: 1} else 'FAIL'} | tally is {{2: 2, -5: 1}} | Got: {dict(counts)}")

    print(f"Test 3: {'PASS' if most_frequent_subtree_sum(None) is None and most_frequent_subtree_sums(None) == [] else 'FAIL'} | empty tree")
    print(f"Test 4: {'PASS' if most_frequent_subtree_sum(Node(9)) == 9 else 'FAIL'} | single node")

    #      1
    #     / \
    #    2   3        sums: 2, 3, 6 each once -> tie, smallest wins
    tie = Node(1, Node(2), Node(3))
    ok = most_frequent_subtree_sums(tie) == [2, 3, 6] and most_frequent_subtree_sum(tie) == 2
    print(f"Test 5: {'PASS' if ok else 'FAIL'} | ties: all returned sorted, single call returns the smallest | Got: {most_frequent_subtree_sums(tie)}")

    #       3
    #      / \
    #     1   2
    #    /     \
    #   -1      -2     sums: -1, 0, -2, 0, 3 -> 0 twice
    tree = Node(3, Node(1, Node(-1)), Node(2, None, Node(-2)))
    result = most_frequent_subtree_sum(tree)
    print(f"Test 6: {'PASS' if result == 0 else 'FAIL'} | zero sums from two branches | Expected: 0, Got: {result}")

    chain = None
    for _ in range(5000):
        chain = Node(1, chain)
    counts = subtree_sum_counts(chain)
    ok = len(counts) == 5000 and counts[5000] == 1
    print(f"Test 7: {'PASS' if ok else 'FAIL'} | 5000-deep chain without recursion | distinct sums: {len(counts)}")

    import random
    rng = random.Random(19)

    def random_tree(depth):
        if depth == 0 or rng.random() < 0.25:
            return None
        return Node(rng.randint(-3, 3), random_tree(depth - 1), random_tree(depth - 1))

    bad = []
    for _ in range(300):
        root = random_tree(5)
        if subtree_sum_counts(root) != subtree_sum_counts_brute_force(root):
            bad.append(root)
    print(f"Test 8: {'PASS' if not bad else 'FAIL'} | 300 seeded random trees match the O(n^2) oracle | Bad: {len(bad)}")


if __name__ == "__main__":
    run_tests()
