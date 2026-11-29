"""
This problem was asked by Nvidia.

Find the maximum of two numbers without using any if-else statements,
branching, or direct comparisons
"""


def max_of_two(a, b):
    """
    The sign of the difference selects the answer. With diff = a - b:
    `diff >> diff.bit_length()` shifts all the value bits out, leaving
    only the sign: -1 (all 1-bits) when diff is negative, 0 otherwise.
    ANDing diff with that mask gives diff when a < b and 0 when a >= b, so
        a - (diff & mask)
    is a - (a - b) = b when a < b, and a otherwise. No if, no comparison
    operator, no branching, and no overflow concern because Python
    integers have unlimited width.

    Works for integers of any size and sign (floats have no bit_length).

    Time Complexity: O(log |a - b|) bit operations (O(1) for fixed-width integers)
    Space Complexity: O(1)
    """
    diff = a - b
    sign_mask = diff >> diff.bit_length()        # -1 if diff < 0, else 0
    return a - (diff & sign_mask)


def min_of_two(a, b):
    """The mirror image: b + (diff & mask) is a when a < b and b otherwise."""
    diff = a - b
    sign_mask = diff >> diff.bit_length()
    return b + (diff & sign_mask)


# --- Test Suite ---

def run_tests():
    test_cases = [
        (3, 7, 7),
        (7, 3, 7),
        (5, 5, 5),
        (0, 0, 0),
        (-1, 1, 1),
        (-5, -9, -5),
        (-9, -5, -5),
        (0, -1, 0),
        (10 ** 30, 10 ** 30 + 1, 10 ** 30 + 1),
        (-10 ** 30, -10 ** 30 - 1, -10 ** 30),
    ]

    test_number = 0
    for a, b, expected in test_cases:
        test_number += 1
        result = max_of_two(a, b)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | max({a}, {b}) | Expected: {expected}, Got: {result}")

    import random
    test_number += 1
    rng = random.Random(67)
    bad = []
    for _ in range(20000):
        a, b = rng.randint(-10 ** 6, 10 ** 6), rng.randint(-10 ** 6, 10 ** 6)
        if max_of_two(a, b) != max(a, b) or min_of_two(a, b) != min(a, b):
            bad.append((a, b))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 20000 seeded random pairs agree with the built-in max and min | Bad: {bad[:3]}")

    import ast
    import inspect
    import textwrap
    test_number += 1
    tree = ast.parse(textwrap.dedent(inspect.getsource(max_of_two)))
    forbidden = [type(node).__name__ for node in ast.walk(tree)
                 if isinstance(node, (ast.If, ast.IfExp, ast.Compare, ast.BoolOp, ast.While, ast.For, ast.Call))
                 and not (isinstance(node, ast.Call) and getattr(node.func, "attr", "") == "bit_length")]
    print(f"Test {test_number}: {'PASS' if not forbidden else 'FAIL'} | the function body has no if, conditional expression, comparison, boolean operator or loop | Found: {forbidden}")


if __name__ == "__main__":
    run_tests()
