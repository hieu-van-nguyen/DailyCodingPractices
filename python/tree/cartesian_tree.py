r"""
This problem was asked by Netflix.

A Cartesian tree with sequence S is a binary tree defined by the following
two properties:

- It is heap-ordered, so that each parent value is strictly less than that
  of its children.
- An in-order traversal of the tree produces nodes with values that
  correspond exactly to S.

For example, given the sequence [3, 2, 6, 1, 9], the resulting Cartesian
tree would be:

      1
    /   \
  2       9
 / \
3   6

Given a sequence S, construct the corresponding Cartesian tree
"""


class TreeNode:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def build_cartesian_tree(sequence):
    """
    Builds the tree in one left-to-right pass with a stack holding the
    "right spine" of the tree built so far (the path from the root going
    right), whose values increase from bottom to top.
    For each new value v:
      - pop every spine node larger than v. The last one popped (the one
        highest in the tree) becomes v's LEFT child: it and its whole
        subtree come before v in the sequence and are larger than v;
      - v becomes the RIGHT child of the node now on top of the stack, if
        any (that node is smaller than v and nothing between them is);
      - push v.
    The bottom of the stack at the end is the root. Every element is pushed
    and popped at most once, so this is O(n), against O(n log n) or worse
    for repeatedly splitting at the minimum. No recursion is used, so even a
    sorted input (a tree as deep as it is long) is fine.

    Values must be distinct and comparable: "strictly less than its
    children" cannot be satisfied if the minimum of some part appears twice
    (one copy would have to be a descendant of the other), so duplicates raise ValueError.
    An empty sequence gives None.

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    if len(set(sequence)) != len(sequence):
        raise ValueError("a Cartesian tree with strict heap order needs distinct values")
    stack = []
    for value in sequence:
        node = TreeNode(value)
        last_popped = None
        while stack and stack[-1].val > value:
            last_popped = stack.pop()
        node.left = last_popped
        if stack:
            stack[-1].right = node
        stack.append(node)
    return stack[0] if stack else None


def build_by_splitting(sequence):
    """Independent oracle: the definition itself. The minimum is the root; what lies before it forms the left subtree, what lies after it the right one."""
    if not sequence:
        return None
    position = sequence.index(min(sequence))
    return TreeNode(sequence[position], build_by_splitting(sequence[:position]), build_by_splitting(sequence[position + 1:]))


def shape(node):
    """Nested tuple (value, left, right) of the tree; recursive, for small trees."""
    return None if node is None else (node.val, shape(node.left), shape(node.right))


def in_order(root):
    """Iterative in-order traversal (safe for very deep trees)."""
    values, stack, node = [], [], root
    while stack or node:
        while node:
            stack.append(node)
            node = node.left
        node = stack.pop()
        values.append(node.val)
        node = node.right
    return values


def is_heap_ordered(root):
    """Iterative check that every parent is strictly less than its children."""
    stack = [root] if root else []
    while stack:
        node = stack.pop()
        for child in (node.left, node.right):
            if child is not None:
                if not node.val < child.val:
                    return False
                stack.append(child)
    return True


# --- Test Suite ---

def run_tests():
    tree = build_cartesian_tree([3, 2, 6, 1, 9])
    expected = (1, (2, (3, None, None), (6, None, None)), (9, None, None))
    print(f"Test 1: {'PASS' if shape(tree) == expected else 'FAIL'} | prompt example | Expected: {expected}, Got: {shape(tree)}")

    print(f"Test 2: {'PASS' if build_cartesian_tree([]) is None else 'FAIL'} | empty sequence gives no tree")
    print(f"Test 3: {'PASS' if shape(build_cartesian_tree([7])) == (7, None, None) else 'FAIL'} | one element")

    result = shape(build_cartesian_tree([1, 2, 3]))
    print(f"Test 4: {'PASS' if result == (1, None, (2, None, (3, None, None))) else 'FAIL'} | an increasing sequence leans right | Got: {result}")

    result = shape(build_cartesian_tree([3, 2, 1]))
    print(f"Test 5: {'PASS' if result == (1, (2, (3, None, None), None), None) else 'FAIL'} | a decreasing sequence leans left | Got: {result}")

    result = shape(build_cartesian_tree([2, 1, 3]))
    print(f"Test 6: {'PASS' if result == (1, (2, None, None), (3, None, None)) else 'FAIL'} | a valley: the minimum is the root")

    errors = []
    for bad in ([1, 1], [3, 2, 3], [5, 4, 5, 4]):
        try:
            build_cartesian_tree(bad)
            errors.append(bad)
        except ValueError:
            pass
    print(f"Test 7: {'PASS' if not errors else 'FAIL'} | duplicate values raise ValueError | Accepted: {errors}")

    import random
    rng = random.Random(137)
    bad = []
    for _ in range(1000):
        values = rng.sample(range(-30, 60), rng.randint(0, 14))
        built = build_cartesian_tree(values)
        if shape(built) != shape(build_by_splitting(values)) or in_order(built) != values or not is_heap_ordered(built):
            bad.append(values)
    print(f"Test 8: {'PASS' if not bad else 'FAIL'} | 1000 seeded random sequences: same tree as splitting at the minimum, in-order equals the input, heap-ordered | Bad: {bad[:1]}")

    n = 100_000
    ascending, descending = build_cartesian_tree(list(range(n))), build_cartesian_tree(list(range(n, 0, -1)))
    ok = (in_order(ascending) == list(range(n)) and is_heap_ordered(ascending)
          and in_order(descending) == list(range(n, 0, -1)) and is_heap_ordered(descending))
    print(f"Test 9: {'PASS' if ok else 'FAIL'} | 100000 sorted values give trees 100000 deep, built (and checked) without recursion")

    big = rng.sample(range(10 ** 7), 200_000)
    built = build_cartesian_tree(big)
    print(f"Test 10: {'PASS' if in_order(built) == big and is_heap_ordered(built) else 'FAIL'} | 200000 random values in a single linear pass")


if __name__ == "__main__":
    run_tests()
