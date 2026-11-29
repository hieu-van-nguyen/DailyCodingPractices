"""
This problem was asked by Amazon.

A tree is symmetric if its data and shape remain unchanged when it is
reflected about the root node. The following tree is an example:

        4
      / | \
    3   5   3
  /           \
9              9

Given a k-ary tree, determine whether it is symmetric
"""


class Node:
    def __init__(self, val, children=None):
        self.val = val
        self.children = children if children is not None else []


def is_symmetric(root):
    """
    Reflecting a tree reverses the order of every node's children, at
    every level. The tree is symmetric when that reflection gives back an
    equal tree, which means: the first child's subtree mirrors the last
    child's, the second mirrors the second-to-last, and so on (a middle
    child must mirror itself). Walk matching pairs of nodes with a stack:
    a pair must have the same value and the same number of children, and
    then child i of one pairs with child (m - 1 - i) of the other. The
    root is paired with itself.

    A node's children are an ordered list, so a lone child has no left or
    right side; the prompt's picture (one 9 on the left of one 3 and one on
    the right of the other) is therefore a symmetric tree. An empty tree
    (None) is symmetric.

    Time Complexity: O(n)
    Space Complexity: O(n) worst case for the stack
    """
    if root is None:
        return True

    stack = [(root, root)]
    while stack:
        a, b = stack.pop()
        if a.val != b.val or len(a.children) != len(b.children):
            return False
        count = len(a.children)
        for i in range(count):
            stack.append((a.children[i], b.children[count - 1 - i]))
    return True


def mirror_shape(node):
    """Independent oracle: the reflected tree as nested tuples, (value, (children reflected in reverse order))."""
    if node is None:
        return None
    return (node.val, tuple(mirror_shape(child) for child in reversed(node.children)))


def plain_shape(node):
    if node is None:
        return None
    return (node.val, tuple(plain_shape(child) for child in node.children))


# --- Test Suite ---

def run_tests():
    N = Node
    prompt_tree = N(4, [N(3, [N(9)]), N(5), N(3, [N(9)])])
    print(f"Test 1: {'PASS' if is_symmetric(prompt_tree) is True else 'FAIL'} | prompt example | Expected: True")

    print(f"Test 2: {'PASS' if is_symmetric(None) is True and is_symmetric(N(1)) is True else 'FAIL'} | empty tree and a single node")

    different_value = N(4, [N(3, [N(9)]), N(5), N(3, [N(8)])])
    print(f"Test 3: {'PASS' if is_symmetric(different_value) is False else 'FAIL'} | mirrored positions hold different data | Expected: False")

    different_shape = N(4, [N(3, [N(9)]), N(5), N(3)])
    print(f"Test 4: {'PASS' if is_symmetric(different_shape) is False else 'FAIL'} | mirrored nodes have different shapes | Expected: False")

    ok = is_symmetric(N(4, [N(3), N(5, [N(1), N(1)]), N(3)])) and not is_symmetric(N(4, [N(3), N(5, [N(1), N(2)]), N(3)]))
    print(f"Test 5: {'PASS' if ok else 'FAIL'} | the middle child must itself be symmetric (5[1,1] yes, 5[1,2] no)")

    print(f"Test 6: {'PASS' if is_symmetric(N(1, [N(2), N(3)])) is False else 'FAIL'} | children 2 and 3 do not mirror each other | Expected: False")
    print(f"Test 7: {'PASS' if is_symmetric(N(1, [N(2), N(2), N(2), N(2)])) is True else 'FAIL'} | four equal children | Expected: True")

    chain = N(0)
    node = chain
    for i in range(1, 5000):
        child = N(i)
        node.children.append(child)
        node = child
    print(f"Test 8: {'PASS' if is_symmetric(chain) is True else 'FAIL'} | a 5000-deep chain of single children needs no recursion")

    import random
    rng = random.Random(56)

    def random_tree(depth, symmetric):
        count = rng.randint(0, 3) if depth else 0
        kids = [random_tree(depth - 1, False) for _ in range(count)]
        if symmetric and kids:
            half = kids[: len(kids) // 2]
            middle = [Node(rng.randint(0, 2), [])] if len(kids) % 2 else []
            kids = half + middle + [_reflect(k) for k in reversed(half)]
        return Node(rng.randint(0, 2), kids)

    def _reflect(node):
        return Node(node.val, [_reflect(c) for c in reversed(node.children)])

    bad, outcomes = [], set()
    for _ in range(400):
        tree = random_tree(3, symmetric=rng.random() < 0.5)
        result = is_symmetric(tree)
        outcomes.add(result)
        if result != (mirror_shape(tree) == plain_shape(tree)):
            bad.append(plain_shape(tree))
    ok = not bad and outcomes == {True, False}
    print(f"Test 9: {'PASS' if ok else 'FAIL'} | 400 seeded random trees equal the compare-with-reflected-copy oracle (both outcomes occur) | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
