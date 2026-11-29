"""
This problem was asked by Salesforce.

Write a program to merge two binary trees. Each node in the new tree should
hold a value equal to the sum of the values of the corresponding nodes of
the input trees.

If only one input tree has a node in a given position, the corresponding
node in the new tree should match that input node.
"""


class TreeNode:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def _copy(node):
    """Iterative deep copy of a whole subtree."""
    if node is None:
        return None
    root = TreeNode(node.val)
    stack = [(node, root)]
    while stack:
        original, duplicate = stack.pop()
        for side in ("left", "right"):
            child = getattr(original, side)
            if child is not None:
                new_child = TreeNode(child.val)
                setattr(duplicate, side, new_child)
                stack.append((child, new_child))
    return root


def merge_trees(first, second):
    """
    Walk both trees together, position by position. Where both have a node,
    create a new node holding the sum of the two values and continue into
    each pair of children. Where only one tree has a node, the merged tree
    gets a copy of that node's entire subtree (nothing in the other tree to
    add to it).

    The result is a brand-new tree: it shares no nodes with either input,
    and the inputs are left unchanged. An explicit stack replaces
    recursion so that very deep trees cannot overflow it.

    Time Complexity: O(min(n, m)) to combine, plus O(size of the larger
    leftover subtrees) to copy them: O(n + m) in the worst case
    Space Complexity: O(h) for the stack, plus the output
    """
    if first is None or second is None:
        return _copy(first or second)
    root = TreeNode(first.val + second.val)
    stack = [(first, second, root)]
    while stack:
        a, b, merged = stack.pop()
        for side in ("left", "right"):
            child_a, child_b = getattr(a, side), getattr(b, side)
            if child_a is not None and child_b is not None:
                child = TreeNode(child_a.val + child_b.val)
                stack.append((child_a, child_b, child))
            elif child_a is not None or child_b is not None:
                child = _copy(child_a or child_b)
            else:
                continue
            setattr(merged, side, child)
    return root


def values_by_path(root):
    """
    Independent view of a tree: {path: value}, where a path is a string of
    'L' and 'R' moves from the root ('' is the root itself).
    """
    mapping = {}
    stack = [("", root)] if root else []
    while stack:
        path, node = stack.pop()
        mapping[path] = node.val
        if node.left:
            stack.append((path + "L", node.left))
        if node.right:
            stack.append((path + "R", node.right))
    return mapping


def from_nested(spec):
    """Builds a tree from nested tuples (value, left, right), with None for an empty side."""
    if spec is None:
        return None
    value, left, right = spec
    return TreeNode(value, from_nested(left), from_nested(right))


def to_nested(root):
    return None if root is None else (root.val, to_nested(root.left), to_nested(root.right))


# --- Test Suite ---

def run_tests():
    a = from_nested((1, (3, (5, None, None), None), (2, None, None)))
    b = from_nested((2, (1, None, (4, None, None)), (3, None, (7, None, None))))
    merged = merge_trees(a, b)
    expected = (3, (4, (5, None, None), (4, None, None)), (5, None, (7, None, None)))
    print(f"Test 1: {'PASS' if to_nested(merged) == expected else 'FAIL'} | overlapping trees: values add, one-sided positions are copied | Expected: {expected}, Got: {to_nested(merged)}")

    print(f"Test 2: {'PASS' if merge_trees(None, None) is None else 'FAIL'} | two empty trees")
    only = from_nested((4, (2, None, None), None))
    ok = to_nested(merge_trees(only, None)) == to_nested(only) == to_nested(merge_trees(None, only))
    print(f"Test 3: {'PASS' if ok else 'FAIL'} | merging with an empty tree gives a copy of the other")

    left_only = from_nested((1, (2, (3, None, None), None), None))
    right_only = from_nested((10, None, (20, None, (30, None, None))))
    result = to_nested(merge_trees(left_only, right_only))
    print(f"Test 4: {'PASS' if result == (11, (2, (3, None, None), None), (20, None, (30, None, None))) else 'FAIL'} | trees that only overlap at the root keep each other's branches | Got: {result}")

    def collect(root):
        nodes, stack = [], [root] if root else []
        while stack:
            node = stack.pop()
            nodes.append(node)
            stack.extend(child for child in (node.left, node.right) if child)
        return nodes

    snapshot_a, snapshot_b = to_nested(a), to_nested(b)
    merged = merge_trees(a, b)
    input_ids = {id(node) for node in collect(a)} | {id(node) for node in collect(b)}
    shared = [node for node in collect(merged) if id(node) in input_ids]
    print(f"Test 5: {'PASS' if to_nested(a) == snapshot_a and to_nested(b) == snapshot_b and not shared else 'FAIL'} | the inputs are unchanged and no node is shared with them | Shared: {len(shared)}")

    mutating = merge_trees(only, None)
    mutating.val = 999
    print(f"Test 6: {'PASS' if only.val == 4 else 'FAIL'} | even a one-sided merge returns a copy: editing it does not touch the input")

    same = from_nested((1, (2, None, None), (3, None, None)))
    result = to_nested(merge_trees(same, same))
    print(f"Test 7: {'PASS' if result == (2, (4, None, None), (6, None, None)) else 'FAIL'} | merging a tree with itself doubles every value | Got: {result}")

    import random
    rng = random.Random(138)

    def random_tree(size):
        if size == 0:
            return None
        root = TreeNode(rng.randint(-9, 9))
        nodes = [root]
        for _ in range(size - 1):
            while True:
                parent, side = rng.choice(nodes), rng.choice(("left", "right"))
                if getattr(parent, side) is None:
                    node = TreeNode(rng.randint(-9, 9))
                    setattr(parent, side, node)
                    nodes.append(node)
                    break
        return root

    bad = []
    for _ in range(800):
        first, second = random_tree(rng.randint(0, 12)), random_tree(rng.randint(0, 12))
        paths_a, paths_b = values_by_path(first), values_by_path(second)
        expected_paths = {path: paths_a.get(path, 0) + paths_b.get(path, 0) for path in paths_a.keys() | paths_b.keys()}
        if values_by_path(merge_trees(first, second)) != expected_paths:
            bad.append((to_nested(first), to_nested(second)))
    print(f"Test 8: {'PASS' if not bad else 'FAIL'} | 800 seeded random pairs: the merged tree has a node at every position either input has, holding the sum | Bad: {bad[:1]}")

    n = 60_000
    chain_a = TreeNode(1)
    chain_b = TreeNode(2)
    node_a, node_b = chain_a, chain_b
    for _ in range(n):
        node_a.left, node_b.left = TreeNode(1), TreeNode(2)
        node_a, node_b = node_a.left, node_b.left
    merged = merge_trees(chain_a, chain_b)
    depth, walker = 0, merged
    while walker.left:
        depth, walker = depth + 1, walker.left
    print(f"Test 9: {'PASS' if depth == n and walker.val == 3 else 'FAIL'} | two chains of 60000 nodes merge without recursion")


if __name__ == "__main__":
    run_tests()
