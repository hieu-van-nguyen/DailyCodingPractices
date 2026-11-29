r"""
This problem was asked by Adobe.

You are given a tree with an even number of nodes. Consider each connection
between a parent and child node to be an "edge". You would like to remove
some of these edges, such that the disconnected subtrees that remain each
have an even number of nodes.

For example, suppose your input was the following tree:

   1
  / \
 2   3
    / \
   4   5
 / | \
6  7  8

In this case, removing the edge (3, 4) satisfies our requirement.

Write a function that returns the maximum number of edges you can remove
while still satisfying this requirement.
"""


class Node:
    def __init__(self, val, children=()):
        self.val = val
        self.children = list(children)


def max_removable_edges(root):
    """
    Removing the edge between a node and its parent cuts off that node's
    entire subtree, so the piece is even exactly when the subtree size is
    even. The remaining part is then even too (the total is even), and the
    argument repeats inside each piece. So an edge may be removed
    exactly when the subtree below it has an even number of nodes, and ALL such
    edges can be removed together: every piece left is the subtree of an
    "even" node minus the subtrees of the even nodes beneath it, which is
    even minus even. The answer is therefore the number of non-root nodes
    with an even subtree size.

    Subtree sizes come from one iterative post-order pass. Raises
    ValueError if the tree has an odd number of nodes (no valid removal
    exists at all). An empty tree has 0 removable edges.

    The tree is made of Node(val, children) with any number of children
    each (the prompt's node 4 has three).

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    if root is None:
        return 0
    order, stack = [], [root]
    while stack:
        node = stack.pop()
        order.append(node)
        stack.extend(node.children)
    size = {}
    for node in reversed(order):                          # children before parents
        size[id(node)] = 1 + sum(size[id(child)] for child in node.children)
    if size[id(root)] % 2:
        raise ValueError("the tree must have an even number of nodes")
    return sum(1 for node in order if node is not root and size[id(node)] % 2 == 0)


def max_removable_edges_by_subsets(root):
    """
    Independent oracle for small trees: try every subset of edges to
    remove and keep the biggest one for which every remaining piece has an
    even number of nodes.
    """
    nodes, edges, stack = [], [], [root] if root else []
    while stack:
        node = stack.pop()
        nodes.append(node)
        for child in node.children:
            edges.append((node, child))
            stack.append(child)
    if len(nodes) % 2:
        raise ValueError("odd")
    index = {id(node): i for i, node in enumerate(nodes)}
    best = 0
    for mask in range(1 << len(edges)):
        parent = list(range(len(nodes)))

        def find(x):
            while parent[x] != x:
                parent[x] = parent[parent[x]]
                x = parent[x]
            return x

        for i, (a, b) in enumerate(edges):
            if not mask >> i & 1:                          # edge kept
                parent[find(index[id(a)])] = find(index[id(b)])
        pieces = {}
        for i in range(len(nodes)):
            pieces[find(i)] = pieces.get(find(i), 0) + 1
        if all(count % 2 == 0 for count in pieces.values()):
            best = max(best, bin(mask).count("1"))
    return best


# --- Test Suite ---

def run_tests():
    n6, n7, n8 = Node(6), Node(7), Node(8)
    n4, n5 = Node(4, [n6, n7, n8]), Node(5)
    n2, n3 = Node(2), Node(3, [n4, n5])
    root = Node(1, [n2, n3])
    result = max_removable_edges(root)
    print(f"Test 1: {'PASS' if result == 2 and max_removable_edges_by_subsets(root) == 2 else 'FAIL'} | prompt tree: the edges (3, 4) AND (1, 3) can both go (the prompt only mentions the first) | Expected: 2, Got: {result}")

    print(f"Test 2: {'PASS' if max_removable_edges(Node(1, [Node(2)])) == 0 else 'FAIL'} | two nodes: the single edge would leave two odd pieces")
    print(f"Test 3: {'PASS' if max_removable_edges(None) == 0 else 'FAIL'} | empty tree")

    path = Node(1, [Node(2, [Node(3, [Node(4)])])])
    print(f"Test 4: {'PASS' if max_removable_edges(path) == 1 and max_removable_edges_by_subsets(path) == 1 else 'FAIL'} | a path of four: cut it in the middle")

    star = Node(0, [Node(i) for i in range(1, 6)])
    print(f"Test 5: {'PASS' if max_removable_edges(star) == 0 else 'FAIL'} | a star with five leaves (6 nodes): no edge leaves two even pieces")

    errors = []
    try:
        max_removable_edges(Node(1, [Node(2), Node(3)]))
        errors.append("odd")
    except ValueError:
        pass
    print(f"Test 6: {'PASS' if not errors else 'FAIL'} | an odd number of nodes raises ValueError")

    import random
    rng = random.Random(151)

    def random_tree(size):
        nodes = [Node(0)]
        for value in range(1, size):
            child = Node(value)
            rng.choice(nodes).children.append(child)
            nodes.append(child)
        return nodes[0]

    bad, positive = [], 0
    for _ in range(300):
        tree = random_tree(rng.choice([2, 4, 6, 8, 10]))
        result = max_removable_edges(tree)
        positive += result > 0
        if result != max_removable_edges_by_subsets(tree):
            bad.append(result)
    print(f"Test 7: {'PASS' if not bad and positive > 100 else 'FAIL'} | 300 seeded random trees of 2-10 nodes match trying every subset of edges ({positive} allow at least one removal) | Bad: {bad[:3]}")

    deep = Node(0)
    walker = deep
    for value in range(1, 100_000):
        walker.children.append(Node(value))
        walker = walker.children[0]
    print(f"Test 8: {'PASS' if max_removable_edges(deep) == 49_999 else 'FAIL'} | a 100000-node chain (no recursion): every second edge, 49999 of them")


if __name__ == "__main__":
    run_tests()
