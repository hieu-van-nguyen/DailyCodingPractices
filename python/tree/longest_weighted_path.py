r"""
This problem was asked by Uber.

Given a tree where each edge has a weight, compute the length of the
longest path in the tree.

For example, given the following tree:

   a
  /|\
 b c d
    / \
   e   f
  / \
 g   h

and the weights: a-b: 3, a-c: 5, a-d: 8, d-e: 2, d-f: 4, e-g: 1, e-h: 1,
the longest path would be c -> a -> d -> f, with a length of 17.

The path does not have to pass through the root, and each node can have
any amount of children

(Unlike `max_path_sum_two_nodes.py`, this tree is n-ary and the weights
sit on the edges, not the nodes.)
"""


class Node:
    def __init__(self, name):
        self.name = name
        self.children = []       # list of (child_node, edge_weight)

    def add(self, child, weight):
        self.children.append((child, weight))
        return self


def longest_path(root):
    """
    The longest path in a tree bends at exactly one "top" node, where it
    joins the two deepest branches hanging below that node. So for each
    node, compute the longest downward path from it, and consider
    (largest branch + second-largest branch) as a candidate for the
    global answer, where a branch's length is its edge weight plus the
    child's own longest downward path. The best candidate over all nodes
    is the answer.

    Edge weights must be non-negative (with negative weights the longest
    path may be a single node, which this does not model); a negative
    weight raises ValueError. An empty tree or a single node has length
    0. Iterative post-order, so deep trees don't hit the recursion limit.

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    if root is None:
        return 0

    down = {}              # node -> longest downward path starting at it
    best = 0
    order = []
    stack = [root]
    while stack:
        node = stack.pop()
        order.append(node)
        for child, weight in node.children:
            if weight < 0:
                raise ValueError("edge weights must be non-negative")
            stack.append(child)

    for node in reversed(order):         # children are processed before parents
        branches = sorted((weight + down[child] for child, weight in node.children), reverse=True)
        down[node] = branches[0] if branches else 0
        through = sum(branches[:2])
        best = max(best, through)
    return best


def build(edges, root_name):
    """Builds a tree from (parent, child, weight) triples."""
    nodes = {root_name: Node(root_name)}
    for parent, child, weight in edges:
        nodes.setdefault(child, Node(child))
        nodes[parent].add(nodes[child], weight)
    return nodes[root_name]


# --- Test Suite ---

def run_tests():
    prompt_edges = [('a', 'b', 3), ('a', 'c', 5), ('a', 'd', 8), ('d', 'e', 2),
                    ('d', 'f', 4), ('e', 'g', 1), ('e', 'h', 1)]
    result = longest_path(build(prompt_edges, 'a'))
    print(f"Test 1: {'PASS' if result == 17 else 'FAIL'} | prompt example (c -> a -> d -> f) | Expected: 17, Got: {result}")

    result = longest_path(build([('a', 'b', 6)], 'a'))
    print(f"Test 2: {'PASS' if result == 6 else 'FAIL'} | single edge | Expected: 6, Got: {result}")

    print(f"Test 3: {'PASS' if longest_path(Node('x')) == 0 else 'FAIL'} | single node | Expected: 0")
    print(f"Test 4: {'PASS' if longest_path(None) == 0 else 'FAIL'} | empty tree | Expected: 0")

    # The best path bends at a deep node and never touches the root:
    # p and q hang below y with heavy edges, while the root's own
    # branches are tiny.
    deep_edges = [('r', 'x', 1), ('x', 'y', 1), ('y', 'p', 10), ('y', 'q', 10), ('r', 'z', 1)]
    result = longest_path(build(deep_edges, 'r'))
    print(f"Test 5: {'PASS' if result == 20 else 'FAIL'} | path that bends below the root (p-y-q) | Expected: 20, Got: {result}")

    # A plain chain: the whole chain is the path.
    chain = [('a', 'b', 2), ('b', 'c', 3), ('c', 'd', 4)]
    result = longest_path(build(chain, 'a'))
    print(f"Test 6: {'PASS' if result == 9 else 'FAIL'} | chain | Expected: 9, Got: {result}")

    # A star: the two heaviest spokes win.
    star = [('hub', 's1', 4), ('hub', 's2', 9), ('hub', 's3', 7), ('hub', 's4', 1)]
    result = longest_path(build(star, 'hub'))
    print(f"Test 7: {'PASS' if result == 16 else 'FAIL'} | star graph: two heaviest spokes | Expected: 16, Got: {result}")

    try:
        longest_path(build([('a', 'b', -1)], 'a'))
        print("Test 8: FAIL | negative weight | Expected: ValueError, Got: no exception")
    except ValueError:
        print("Test 8: PASS | negative weight raises ValueError")

    # Deep tree (10,000-node chain) must not hit the recursion limit.
    long_chain = [(i, i + 1, 1) for i in range(10000)]
    result = longest_path(build(long_chain, 0))
    print(f"Test 9: {'PASS' if result == 10000 else 'FAIL'} | 10,000-edge chain works without recursion | Expected: 10000, Got: {result}")


if __name__ == "__main__":
    run_tests()
