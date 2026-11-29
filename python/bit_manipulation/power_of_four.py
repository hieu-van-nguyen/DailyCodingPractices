"""
This problem was asked by Indeed.

Given a 32-bit positive integer N, determine whether it is a power of four
in faster than O(log N) time
"""


def is_power_of_four(n):
    """
    Constant-time bit test, no loop and no division:
      1. n > 0 and n & (n - 1) == 0: exactly one bit is set, so n is a
         power of two (n - 1 turns that bit off and all lower bits on);
      2. n & 0x55555555 != 0: powers of four are 4^k = 2^(2k), so the set
         bit sits at an EVEN position, and 0x55555555 (binary 0101...01)
         has ones at exactly the even positions of a 32-bit word.
    Together they mean "a single bit, at an even position".

    Valid for 32-bit positive integers (up to 2^32 - 1); a larger value
    raises ValueError since the mask would be too short. Zero and
    negative numbers are simply not powers of four.

    Time Complexity: O(1)
    Space Complexity: O(1)
    """
    if n >= 1 << 32:
        raise ValueError("n must fit in 32 bits")
    return n > 0 and n & (n - 1) == 0 and n & 0x55555555 != 0


def is_power_of_four_any_size(n):
    """The same idea for integers of any size: one set bit whose position (bit_length - 1) is even."""
    return n > 0 and n & (n - 1) == 0 and (n.bit_length() - 1) % 2 == 0


def is_power_of_four_by_division(n):
    """Independent oracle: the O(log n) loop the prompt wants to beat."""
    if n < 1:
        return False
    while n % 4 == 0:
        n //= 4
    return n == 1


# --- Test Suite ---

def run_tests():
    test_cases = [
        (1, True), (4, True), (16, True), (64, True), (256, True), (4 ** 15, True),
        (2, False), (8, False), (32, False), (2 ** 31, False),
        (0, False), (-4, False), (3, False), (5, False), (12, False), (17, False),
        (4 ** 15 + 1, False), (2 ** 32 - 1, False),
    ]

    test_number = 0
    for n, expected in test_cases:
        test_number += 1
        result = is_power_of_four(n)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | n={n} | Expected: {expected}, Got: {result}")

    test_number += 1
    bad = [n for n in range(0, 70000) if is_power_of_four(n) != is_power_of_four_by_division(n)]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 0..69999 match the division loop | Bad: {bad[:3]}")

    test_number += 1
    powers = [1 << i for i in range(32)]
    bad = [p for p in powers if is_power_of_four(p) != (p.bit_length() % 2 == 1)]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | each of the 32 powers of two is a power of four exactly when its exponent is even | Bad: {bad[:3]}")

    test_number += 1
    ok = (is_power_of_four_any_size(4 ** 200) and not is_power_of_four_any_size(2 * 4 ** 200)
          and all(is_power_of_four_any_size(n) == is_power_of_four_by_division(n) for n in range(0, 5000)))
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | the any-size variant handles 4^200 and agrees with the loop on 0..4999")

    test_number += 1
    try:
        is_power_of_four(1 << 32)
        print(f"Test {test_number}: FAIL | 2^32 | Expected: ValueError")
    except ValueError:
        print(f"Test {test_number}: PASS | a value that does not fit in 32 bits raises ValueError")

    import ast
    import inspect
    import textwrap
    test_number += 1
    tree = ast.parse(textwrap.dedent(inspect.getsource(is_power_of_four)))
    loops = [type(node).__name__ for node in ast.walk(tree) if isinstance(node, (ast.For, ast.While, ast.Div, ast.FloorDiv, ast.Mod))]
    print(f"Test {test_number}: {'PASS' if not loops else 'FAIL'} | the function has no loop and no division or modulo (also inside augmented assignments) | Found: {loops}")


if __name__ == "__main__":
    run_tests()
