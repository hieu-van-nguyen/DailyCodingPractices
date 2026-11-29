"""
This problem was asked by Google.

Given the root of a binary tree, return a deepest node. For example, in
the following tree, return d.

    a
   / \
  b   c
 /
d
"""


class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def deepest_node(root):
    """
    Level-order (BFS) traversal: the last node dequeued is guaranteed to
    be on the deepest level, since every shallower level is fully
    drained from the queue before any deeper node is added.

    Time Complexity: O(n)
    Space Complexity: O(n) for the queue (worst case, a full last level)
    """
    if root is None:
        return None

    queue = [root]
    last = root

    while queue:
        next_queue = []
        for node in queue:
            last = node
            if node.left is not None:
                next_queue.append(node.left)
            if node.right is not None:
                next_queue.append(node.right)
        queue = next_queue

    return last


# --- Test Suite ---

def run_tests():
    #     a
    #    / \
    #   b   c
    #  /
    # d
    d = Node('d')
    b = Node('b', left=d)
    c = Node('c')
    a = Node('a', left=b, right=c)

    result1 = deepest_node(a)
    print(f"Test 1: {'PASS' if result1 is d else 'FAIL'} | Unique deepest node | Expected: d, Got: {result1.val if result1 else None}")

    # Two nodes tied for deepest -- assert membership, not one hardcoded node.
    e = Node('e')
    f = Node('f')
    b2 = Node('b', left=e)
    c2 = Node('c', right=f)
    a2 = Node('a', left=b2, right=c2)
    result2 = deepest_node(a2)
    print(f"Test 2: {'PASS' if result2 in (e, f) else 'FAIL'} | Two-deepest tie | Expected: e or f, Got: {result2.val if result2 else None}")

    # Single node tree.
    single = Node('x')
    result3 = deepest_node(single)
    print(f"Test 3: {'PASS' if result3 is single else 'FAIL'} | Single-node tree | Expected: x, Got: {result3.val if result3 else None}")

    # Empty tree.
    result4 = deepest_node(None)
    print(f"Test 4: {'PASS' if result4 is None else 'FAIL'} | Empty tree | Expected: None, Got: {result4}")


if __name__ == "__main__":
    run_tests()
