"""
This problem was asked by LinkedIn.

You are given a binary tree in a peculiar string representation. Each node is
written in the form (lr), where l corresponds to the left child and r
corresponds to the right child.

If either l or r is null, it will be represented as a zero. Otherwise, it will
be represented by a new (lr) pair.

Here are a few examples:

A root node with no children: (00)
A root node with two children: ((00)(00))
An unbalanced tree with three consecutive left children: ((((00)0)0)0)
Given this representation, determine the depth of the tree.
"""


def tree_depth(text):
    """
    Depth is the number of nodes on the longest root-to-leaf path, which in
    this notation is the deepest nesting of parentheses: "(00)" is 1,
    "((00)(00))" is 2 and "((((00)0)0)0)" is 4. The lone string "0" is an
    empty tree with depth 0.

    One left-to-right pass with an explicit stack (no recursion, so a tree
    100000 levels deep is fine). The stack holds, for every node still
    open, how many of its two children have been completed:
      '('  opens a node (its parent must not already have two children);
      '0'  completes a null child of the open node;
      ')'  closes the node, which must have exactly two children, and
           completes it as a child of its parent.
    The deepest the stack ever gets is the depth. Anything else (wrong
    characters, a node with fewer or more than two children, unbalanced
    brackets, text after the root) raises ValueError.

    Time Complexity: O(n)
    Space Complexity: O(depth)
    """
    if not isinstance(text, str) or not text:
        raise ValueError("expected a non-empty string")
    if text == "0":
        return 0
    open_nodes = []                  # children completed so far, per open node
    depth = 0
    root_closed = False
    for position, char in enumerate(text):
        if root_closed:
            raise ValueError(f"unexpected text after the root at position {position}")
        if char == "(":
            if open_nodes and open_nodes[-1] >= 2:
                raise ValueError(f"a node has more than two children at position {position}")
            open_nodes.append(0)
            depth = max(depth, len(open_nodes))
        elif char == "0":
            if not open_nodes or open_nodes[-1] >= 2:
                raise ValueError(f"misplaced null child at position {position}")
            open_nodes[-1] += 1
        elif char == ")":
            if not open_nodes or open_nodes[-1] != 2:
                raise ValueError(f"a node must have exactly two children at position {position}")
            open_nodes.pop()
            if open_nodes:
                open_nodes[-1] += 1
            else:
                root_closed = True
        else:
            raise ValueError(f"unexpected character {char!r} at position {position}")
    if not root_closed:
        raise ValueError("unbalanced parentheses")
    return depth


def tree_depth_recursive(text):
    """Independent oracle: recursive-descent parser that returns the depth of the subtree it reads."""
    position = 0

    def parse_child():
        nonlocal position
        if position >= len(text):
            raise ValueError("unexpected end")
        if text[position] == "0":
            position += 1
            return 0
        if text[position] != "(":
            raise ValueError("unexpected character")
        position += 1
        left = parse_child()
        right = parse_child()
        if position >= len(text) or text[position] != ")":
            raise ValueError("expected )")
        position += 1
        return 1 + max(left, right)

    depth = parse_child()
    if position != len(text):
        raise ValueError("trailing text")
    return depth


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("(00)", 1),
        ("((00)(00))", 2),
        ("((((00)0)0)0)", 4),
        ("0", 0),
        ("(0(00))", 2),
        ("((00)0)", 2),
        ("(((00)0)(0(00)))", 3),
        ("((0(00))((00)0))", 3),
    ]
    test_number = 0
    for text, expected in test_cases:
        test_number += 1
        result = tree_depth(text)
        print(f"Test {test_number}: {'PASS' if result == expected == tree_depth_recursive(text) else 'FAIL'} | {text} | Expected: {expected}, Got: {result}")

    malformed = ["", "(", ")", "(0)", "(000)", "(00", "(00))", "((00)", "(00)(00)", "00", "(0 0)",
                 "(a0)", "(0(00)0)", "((00)(00)(00))", ")(", "(()0)", "(00)0", "()"]
    test_number += 1
    accepted = []
    for text in malformed:
        try:
            tree_depth(text)
            accepted.append(text)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not accepted else 'FAIL'} | {len(malformed)} malformed strings all raise ValueError | Accepted: {accepted}")

    test_number += 1
    errors = []
    for bad in (None, 5, ["(00)"]):
        try:
            tree_depth(bad)
            errors.append(bad)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | non-string input raises ValueError | Accepted: {errors}")

    import random
    test_number += 1
    rng = random.Random(161)

    def random_tree(budget):
        if budget == 0 or rng.random() < 0.25:
            return None
        return (random_tree(budget - 1), random_tree(budget - 1)) if rng.random() < 0.85 else (None, None)

    def write(node):
        return "0" if node is None else "(" + write(node[0]) + write(node[1]) + ")"

    def true_depth(node):
        return 0 if node is None else 1 + max(true_depth(node[0]), true_depth(node[1]))

    bad, depths = [], set()
    for _ in range(1500):
        tree = random_tree(rng.randint(0, 7))
        text = write(tree)
        depths.add(true_depth(tree))
        if tree_depth(text) != true_depth(tree) or tree_depth_recursive(text) != true_depth(tree):
            bad.append(text)
    print(f"Test {test_number}: {'PASS' if not bad and len(depths) >= 6 else 'FAIL'} | 1500 seeded random trees: depth equals the structural depth (depths seen: {sorted(depths)}) | Bad: {bad[:2]}")

    test_number += 1
    bad = []
    for _ in range(1500):
        text = write(random_tree(rng.randint(1, 6)))
        mutated = list(text)
        index = rng.randrange(len(mutated))
        mutated[index] = rng.choice("()0")
        mutated = "".join(mutated)
        try:
            ours = tree_depth(mutated)
        except ValueError:
            ours = "error"
        try:
            theirs = tree_depth_recursive(mutated)
        except ValueError:
            theirs = "error"
        if ours != theirs:
            bad.append(mutated)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 1500 randomly corrupted strings: the stack parser and the recursive parser agree on validity and depth | Bad: {bad[:2]}")

    test_number += 1
    n = 100_000
    text = "(" * n + "00)" + "0)" * (n - 1)
    print(f"Test {test_number}: {'PASS' if tree_depth(text) == n else 'FAIL'} | a left-leaning tree {n} levels deep (no recursion limit) | Got: {tree_depth(text)}")


if __name__ == "__main__":
    run_tests()
