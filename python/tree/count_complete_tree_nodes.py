"""
This problem was asked by Amazon.

Given a complete binary tree, count the number of nodes in faster than
O(n) time. Recall that a complete binary tree has every level filled
except the last, and the nodes in the last level are filled starting from
the left.
"""


class Node:
    def __init__(self, val=None, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def count_nodes(root):
    """
    Compare the heights of the leftmost path and the rightmost path. If
    they are equal, the tree is perfect, with 2^h - 1 nodes and nothing
    more to look at. Otherwise count the root plus both subtrees
    recursively. In a complete tree at most one subtree of any node is
    not perfect, so only one branch keeps recursing: one O(log n) height
    walk per level of an O(log n) descent.

    Time Complexity: O(log^2 n)
    Space Complexity: O(log n) for the recursion
    """
    if root is None:
        return 0

    left_height, node = 0, root
    while node is not None:
        left_height += 1
        node = node.left
    right_height, node = 0, root
    while node is not None:
        right_height += 1
        node = node.right

    if left_height == right_height:
        return (1 << left_height) - 1
    return 1 + count_nodes(root.left) + count_nodes(root.right)


def build_complete_tree(n, node_class=Node):
    """A complete tree with n nodes: node i has children 2i and 2i + 1 (heap numbering)."""
    nodes = [None] + [node_class(i) for i in range(1, n + 1)]
    for i in range(1, n + 1):
        if 2 * i <= n:
            nodes[i].left = nodes[2 * i]
        if 2 * i + 1 <= n:
            nodes[i].right = nodes[2 * i + 1]
    return nodes[1] if n else None


# --- Test Suite ---

def run_tests():
    print(f"Test 1: {'PASS' if count_nodes(None) == 0 else 'FAIL'} | empty tree | Expected: 0")
    print(f"Test 2: {'PASS' if count_nodes(Node(1)) == 1 else 'FAIL'} | single node | Expected: 1")

    # Hand-built: root with two children and one grandchild on the left.
    tree = Node(1, Node(2, Node(4)), Node(3))
    result = count_nodes(tree)
    print(f"Test 3: {'PASS' if result == 4 else 'FAIL'} | last level only partly filled | Expected: 4, Got: {result}")

    bad = [n for n in range(0, 300) if count_nodes(build_complete_tree(n)) != n]
    print(f"Test 4: {'PASS' if not bad else 'FAIL'} | complete trees of every size from 0 to 299 | Bad: {bad[:5]}")

    # Prove sub-linear work: count how many times child pointers are read.
    reads = [0]

    class CountingNode(Node):
        @property
        def left(self):
            reads[0] += 1
            return self._left

        @left.setter
        def left(self, value):
            self._left = value

        @property
        def right(self):
            reads[0] += 1
            return self._right

        @right.setter
        def right(self, value):
            self._right = value

    n = 100000
    big = build_complete_tree(n, CountingNode)
    reads[0] = 0
    result = count_nodes(big)
    ok = result == n and reads[0] < 2000
    print(f"Test 5: {'PASS' if ok else 'FAIL'} | {n} nodes counted with far fewer than n child reads | Got: {result}, reads: {reads[0]}")

    perfect = build_complete_tree(1023)
    print(f"Test 6: {'PASS' if count_nodes(perfect) == 1023 else 'FAIL'} | perfect tree is answered from its height | Expected: 1023")


if __name__ == "__main__":
    run_tests()
