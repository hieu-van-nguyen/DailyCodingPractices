r"""
This problem was asked by Yelp.

The horizontal distance of a binary tree node describes how far left or
right the node will be when the tree is printed out.

More rigorously, we can define it as follows:

- The horizontal distance of the root is 0.
- The horizontal distance of a left child is hd(parent) - 1.
- The horizontal distance of a right child is hd(parent) + 1.

For example, for the following tree, hd(1) = -2, and hd(6) = 0.

             5
          /     \
        3         7
      /  \      /   \
    1     4    6     9
   /                /
  0                8

The bottom view of a tree, then, consists of the lowest node at each
horizontal distance. If there are two nodes at the same depth and
horizontal distance, either is acceptable.

For this tree, for example, the bottom view could be [0, 1, 3, 6, 8, 9].

Given the root to a binary tree, return its bottom view.
"""

from collections import deque


class Node:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def bottom_view(root):
    """
    Breadth-first traversal, tracking each node's horizontal distance.
    Levels are visited from the top down, so simply overwriting the entry
    for a distance with every newer node leaves the deepest node there.
    When two nodes tie on depth and distance, the one later in left-to-
    right order wins (in the prompt's tree that is 6, not 4, matching the
    prompt's sample output; either is acceptable). The result lists the
    values from the leftmost distance to the rightmost.

    Time Complexity: O(n + w log w) for w distinct distances (the final sort)
    Space Complexity: O(n)
    """
    if root is None:
        return []

    lowest = {}
    queue = deque([(root, 0)])
    while queue:
        node, distance = queue.popleft()
        lowest[distance] = node.val
        if node.left:
            queue.append((node.left, distance - 1))
        if node.right:
            queue.append((node.right, distance + 1))
    return [lowest[d] for d in sorted(lowest)]


def acceptable_bottom_views(root):
    """
    Independent oracle: for every horizontal distance, ALL values at the
    maximum depth (a DFS records (distance, depth, value) for every node).
    Returns the list of those sets ordered by distance.
    """
    by_distance = {}

    def walk(node, distance, depth):
        if node is None:
            return
        by_distance.setdefault(distance, []).append((depth, node.val))
        walk(node.left, distance - 1, depth + 1)
        walk(node.right, distance + 1, depth + 1)

    walk(root, 0, 0)
    views = []
    for distance in sorted(by_distance):
        deepest = max(depth for depth, _ in by_distance[distance])
        views.append({val for depth, val in by_distance[distance] if depth == deepest})
    return views


# --- Test Suite ---

def run_tests():
    tree = Node(5,
                Node(3, Node(1, Node(0)), Node(4)),
                Node(7, Node(6), Node(9, Node(8))))
    result = bottom_view(tree)
    print(f"Test 1: {'PASS' if result == [0, 1, 3, 6, 8, 9] else 'FAIL'} | prompt example | Expected: [0, 1, 3, 6, 8, 9], Got: {result}")

    acceptable = acceptable_bottom_views(tree)
    ok = acceptable == [{0}, {1}, {3}, {4, 6}, {8}, {9}]
    print(f"Test 2: {'PASS' if ok else 'FAIL'} | the tie at distance 0 is between 4 and 6 (oracle) | Got: {acceptable}")

    print(f"Test 3: {'PASS' if bottom_view(None) == [] else 'FAIL'} | empty tree")
    print(f"Test 4: {'PASS' if bottom_view(Node(1)) == [1] else 'FAIL'} | single node")

    left_chain = Node(1, Node(2, Node(3)))
    print(f"Test 5: {'PASS' if bottom_view(left_chain) == [3, 2, 1] else 'FAIL'} | left chain is one node per distance | Got: {bottom_view(left_chain)}")

    # 1 has children 2 and 3; 2's right child 4 and 3's left child 5 land on distance 0 with the root,
    # all at different depths: 4 and 5 (depth 2) hide the root and each other's tie.
    crossing = Node(1, Node(2, None, Node(4)), Node(3, Node(5)))
    result = bottom_view(crossing)
    print(f"Test 6: {'PASS' if result == [2, 5, 3] else 'FAIL'} | deeper nodes hide shallower ones at the same distance; later of a tie wins | Got: {result}")

    import random
    rng = random.Random(38)
    labels = iter(range(10 ** 6))

    def random_tree(depth):
        if depth == 0 or rng.random() < 0.3:
            return None
        return Node(next(labels), random_tree(depth - 1), random_tree(depth - 1))

    bad = []
    for _ in range(300):
        root = random_tree(5)
        view = bottom_view(root)
        expected_sets = acceptable_bottom_views(root)
        if len(view) != len(expected_sets) or any(v not in s for v, s in zip(view, expected_sets)):
            bad.append(root)
    print(f"Test 7: {'PASS' if not bad else 'FAIL'} | 300 seeded random trees: every distance holds a deepest node | Bad: {len(bad)}")


if __name__ == "__main__":
    run_tests()
