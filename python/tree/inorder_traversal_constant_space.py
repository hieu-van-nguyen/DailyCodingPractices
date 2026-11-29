"""
This problem was asked by Palantir.

Typically, an implementation of in-order traversal of a binary tree has
O(h) space complexity, where h is the height of the tree. Write a program
to compute the in-order traversal of a binary tree using O(1) space
"""


class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def inorder_constant_space(root):
    """
    Morris traversal. Instead of a stack, temporarily thread the tree: for
    a node with a left subtree, find the rightmost node of that subtree
    (its in-order predecessor) and point its empty right pointer back at
    the node. Reaching the node a second time through that thread shows the
    left subtree is finished, so visit the node, remove the thread, and
    move right. A node without a left child is visited immediately.

    Every thread is removed again before the traversal ends, so the tree is
    returned exactly as it was (this is why the function collects a list
    instead of being a generator: abandoning a generator half way would
    leave threads in the tree).

    Time Complexity: O(n) (each edge is walked at most about twice)
    Space Complexity: O(1) extra, apart from the output list
    """
    values = []
    node = root
    while node is not None:
        if node.left is None:
            values.append(node.val)
            node = node.right
            continue

        predecessor = node.left
        while predecessor.right is not None and predecessor.right is not node:
            predecessor = predecessor.right

        if predecessor.right is None:
            predecessor.right = node          # create the thread, then go left
            node = node.left
        else:
            predecessor.right = None          # left side done: remove the thread
            values.append(node.val)
            node = node.right
    return values


def inorder_recursive(node):
    """Independent oracle: the ordinary O(h)-space recursion."""
    if node is None:
        return []
    return inorder_recursive(node.left) + [node.val] + inorder_recursive(node.right)


def snapshot(root):
    """Every node's identity with the identities of its children, to prove the tree is unchanged."""
    state, stack = {}, [root] if root else []
    while stack:
        node = stack.pop()
        state[id(node)] = (id(node.left), id(node.right))
        stack.extend(child for child in (node.left, node.right) if child is not None)
    return state


# --- Test Suite ---

def run_tests():
    #        4
    #       / \
    #      2   6
    #     / \ / \
    #    1  3 5  7
    tree = Node(4, Node(2, Node(1), Node(3)), Node(6, Node(5), Node(7)))
    result = inorder_constant_space(tree)
    print(f"Test 1: {'PASS' if result == [1, 2, 3, 4, 5, 6, 7] else 'FAIL'} | balanced tree | Got: {result}")

    print(f"Test 2: {'PASS' if inorder_constant_space(None) == [] else 'FAIL'} | empty tree")
    print(f"Test 3: {'PASS' if inorder_constant_space(Node(9)) == [9] else 'FAIL'} | single node")

    before = snapshot(tree)
    inorder_constant_space(tree)
    print(f"Test 4: {'PASS' if snapshot(tree) == before else 'FAIL'} | the tree's pointers are exactly as before (all threads removed)")

    # Not a BST: in-order is simply left, node, right.
    odd = Node("root", Node("L", None, Node("LR")), Node("R", Node("RL")))
    result = inorder_constant_space(odd)
    print(f"Test 5: {'PASS' if result == ['L', 'LR', 'root', 'RL', 'R'] else 'FAIL'} | arbitrary values, not a search tree | Got: {result}")

    chain = None
    for value in range(100000):
        chain = Node(value, chain)           # a left-leaning chain 100000 deep
    result = inorder_constant_space(chain)
    ok = result == list(range(100000))
    print(f"Test 6: {'PASS' if ok else 'FAIL'} | 100000-deep chain, which would overflow a recursive traversal")

    import random
    rng = random.Random(43)
    labels = iter(range(10 ** 6))

    def random_tree(depth):
        if depth == 0 or rng.random() < 0.25:
            return None
        return Node(next(labels), random_tree(depth - 1), random_tree(depth - 1))

    bad = []
    for _ in range(300):
        root = random_tree(6)
        state = snapshot(root) if root else {}
        if inorder_constant_space(root) != inorder_recursive(root) or (root and snapshot(root) != state):
            bad.append(root)
    print(f"Test 7: {'PASS' if not bad else 'FAIL'} | 300 seeded random trees: same order as the recursion, structure untouched | Bad: {len(bad)}")


if __name__ == "__main__":
    run_tests()
