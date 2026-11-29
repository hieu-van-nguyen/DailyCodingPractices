"""
This problem was asked by Jane Street.

Generate a finite, but an arbitrarily large binary tree quickly in O(1).

That is, generate() should return a tree whose size is unbounded but
finite.
"""

import random


class LazyNode:
    """
    A node that knows only its remaining height and creates its children
    the first time they are accessed. Nothing below a node exists until
    someone walks there, which is what lets generate() return in O(1)
    regardless of how large the tree is going to be.
    """

    created = 0    # how many nodes have actually been materialized

    def __init__(self, height):
        LazyNode.created += 1
        self.height = height
        self._left = None
        self._right = None

    @property
    def left(self):
        if self.height > 0 and self._left is None:
            self._left = LazyNode(self.height - 1)
        return self._left

    @property
    def right(self):
        if self.height > 0 and self._right is None:
            self._right = LazyNode(self.height - 1)
        return self._right


def generate(coin=None):
    """
    Choose the tree's height by counting consecutive heads from a fair
    coin, then return only the root; the tree is a complete binary tree
    of that height whose nodes are built on demand.

    Every outcome is a finite integer height, so every tree returned is
    finite (size 2^(height + 1) - 1), yet no height is impossible, so the
    size is unbounded. The number of coin flips is geometric, so the
    expected setup cost is O(1) and independent of the tree's size.

    Note: the *expected* size of the tree is infinite (a heavy tail), so
    fully traversing a tree from the default coin is not safe in
    general; tests inject a seeded coin.

    `coin` is a zero-argument function returning True for heads.

    Time Complexity: O(1) expected, independent of the tree's size
    Space Complexity: O(1) until nodes are accessed
    """
    if coin is None:
        coin = lambda: random.random() < 0.5

    height = 0
    while coin():
        height += 1
    return LazyNode(height)


def count_nodes(root):
    count = 0
    stack = [root]
    while stack:
        node = stack.pop()
        count += 1
        for child in (node.left, node.right):
            if child is not None:
                stack.append(child)
    return count


# --- Test Suite ---

def run_tests():
    def coin_from(flips):
        it = iter(flips)
        return lambda: next(it)

    # Height 3: three heads, then a tail.
    LazyNode.created = 0
    root = generate(coin_from([True, True, True, False]))
    print(f"Test 1: {'PASS' if LazyNode.created == 1 else 'FAIL'} | generate() materializes only the root | Expected: 1, Got: {LazyNode.created}")

    left = root.left
    same_again = root.left
    ok = LazyNode.created == 2 and left is same_again
    print(f"Test 2: {'PASS' if ok else 'FAIL'} | children appear on first access and are cached | Expected: created=2, Got: {LazyNode.created}")

    total = count_nodes(root)
    ok = total == 15 and LazyNode.created == 15
    print(f"Test 3: {'PASS' if ok else 'FAIL'} | full traversal of a height-3 tree | Expected: 15 nodes, Got: {total} (created {LazyNode.created})")

    LazyNode.created = 0
    leaf = generate(coin_from([False]))
    ok = leaf.left is None and leaf.right is None and count_nodes(leaf) == 1
    print(f"Test 4: {'PASS' if ok else 'FAIL'} | height 0 gives a single leaf")

    # Arbitrarily large: 1000 heads in a row still returns instantly with
    # one node, and the tree is exactly 1000 levels deep when walked.
    LazyNode.created = 0
    deep = generate(coin_from([True] * 1000 + [False]))
    created_at_start = LazyNode.created
    depth = 0
    node = deep
    while node.left is not None:
        node = node.left
        depth += 1
    ok = created_at_start == 1 and depth == 1000 and LazyNode.created == 1001
    print(f"Test 5: {'PASS' if ok else 'FAIL'} | height-1000 tree is lazy but finite | Expected: start=1, depth=1000, Got: start={created_at_start}, depth={depth}")

    # Live generator path with a seeded coin (deterministic, bounded):
    # every tree must be finite and complete, i.e. size + 1 is a power
    # of two.
    rng = random.Random(7)
    sizes = [count_nodes(generate(lambda: rng.random() < 0.5)) for _ in range(50)]
    all_complete = all((size + 1) & size == 0 for size in sizes)
    print(f"Test 6: {'PASS' if all_complete else 'FAIL'} | 50 seeded trees are all finite complete trees | sizes: {sorted(set(sizes))}")


if __name__ == "__main__":
    run_tests()
