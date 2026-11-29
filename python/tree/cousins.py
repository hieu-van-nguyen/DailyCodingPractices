r"""
This problem was asked by Yext.

Two nodes in a binary tree can be called cousins if they are on the same
level of the tree but have different parents. For example, in the
following diagram 4 and 6 are cousins.

    1
   / \
  2   3
 / \   \
4   5   6

Given a binary tree and a particular node, find all cousins of that node.
"""


class TreeNode:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def find_cousins(root, target):
    """
    Level-order (breadth-first) search that remembers each node's parent.
    Process the tree one level at a time; when the level containing
    `target` is reached, its cousins are all the other nodes of that level
    whose parent is not target's parent. The search stops as soon as that
    level is complete, so deeper levels are never visited.

    `target` is a node of the tree, matched by identity (so equal values
    elsewhere in the tree are not confused with it). Siblings are not
    cousins, and the root, which has no level-mates, has none. Cousins are
    returned left to right. Raises ValueError if the node is not in the
    tree.

    Time Complexity: O(n)
    Space Complexity: O(w), w = the widest level
    """
    level = [(root, None)] if root is not None else []
    while level:
        target_parent = None
        found = False
        for node, parent in level:
            if node is target:
                found, target_parent = True, parent
                break
        if found:
            return [node for node, parent in level if node is not target and parent is not target_parent]
        level = [(child, node) for node, _ in level for child in (node.left, node.right) if child is not None]
    raise ValueError("target is not in the tree")


def find_cousins_by_depth_map(root, target):
    """Independent oracle: record every node's depth and parent with a recursive walk, then filter."""
    info = {}

    def walk(node, parent, depth):
        if node is None:
            return
        info[id(node)] = (node, parent, depth)
        walk(node.left, node, depth + 1)
        walk(node.right, node, depth + 1)

    walk(root, None, 0)
    if id(target) not in info:
        raise ValueError("target is not in the tree")
    _, target_parent, target_depth = info[id(target)]
    return [node for node, parent, depth in info.values()
            if depth == target_depth and parent is not target_parent and node is not target]


# --- Test Suite ---

def run_tests():
    n4, n5, n6 = TreeNode(4), TreeNode(5), TreeNode(6)
    n2, n3 = TreeNode(2, n4, n5), TreeNode(3, None, n6)
    root = TreeNode(1, n2, n3)

    def values(nodes):
        return sorted(node.val for node in nodes)

    print(f"Test 1: {'PASS' if values(find_cousins(root, n4)) == [6] else 'FAIL'} | prompt example: 4 and 6 are cousins | Got: {values(find_cousins(root, n4))}")
    print(f"Test 2: {'PASS' if values(find_cousins(root, n6)) == [4, 5] else 'FAIL'} | 6's cousins are 4 and 5")
    print(f"Test 3: {'PASS' if values(find_cousins(root, n5)) == [6] else 'FAIL'} | 5's cousin is 6; its sibling 4 is not")
    print(f"Test 4: {'PASS' if find_cousins(root, n2) == [] and find_cousins(root, n3) == [] else 'FAIL'} | 2 and 3 are siblings, not cousins")
    print(f"Test 5: {'PASS' if find_cousins(root, root) == [] else 'FAIL'} | the root has no cousins")
    print(f"Test 6: {'PASS' if [n.val for n in find_cousins(root, n6)] == [4, 5] else 'FAIL'} | cousins come out left to right")

    leaf = TreeNode(1)
    print(f"Test 7: {'PASS' if find_cousins(leaf, leaf) == [] else 'FAIL'} | single-node tree")

    stranger = TreeNode(4)
    errors = []
    for tree, node in ((root, stranger), (None, stranger)):
        try:
            find_cousins(tree, node)
            errors.append(node)
        except ValueError:
            pass
    print(f"Test 8: {'PASS' if not errors else 'FAIL'} | a node that is not in the tree (even one with an equal value) raises ValueError")

    a, b = TreeNode(7), TreeNode(7)
    twin_root = TreeNode(0, TreeNode(1, a), TreeNode(2, b))
    ok = find_cousins(twin_root, a) == [b] and find_cousins(twin_root, b) == [a]
    print(f"Test 9: {'PASS' if ok else 'FAIL'} | nodes with equal values are told apart by identity")

    import random
    rng = random.Random(106)

    def random_tree(size):
        nodes = []
        root_node = None
        for value in range(size):
            node = TreeNode(value)
            nodes.append(node)
            if root_node is None:
                root_node = node
                continue
            while True:
                parent = rng.choice(nodes[:-1])
                side = rng.choice(("left", "right"))
                if getattr(parent, side) is None:
                    setattr(parent, side, node)
                    break
        return root_node, nodes

    bad, nonempty = [], 0
    for _ in range(400):
        tree, nodes = random_tree(rng.randint(1, 14))
        for node in nodes:
            result = find_cousins(tree, node)
            nonempty += bool(result)
            if sorted(map(id, result)) != sorted(map(id, find_cousins_by_depth_map(tree, node))):
                bad.append((node.val, [n.val for n in result]))
    ok = not bad and nonempty > 200
    print(f"Test 10: {'PASS' if ok else 'FAIL'} | every node of 400 seeded random trees matches the depth-map oracle ({nonempty} non-empty answers) | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
