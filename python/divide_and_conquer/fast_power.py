"""
This problem was asked by Google.

Implement integer exponentiation. That is, implement the pow(x, y)
function, where x and y are integers and returns x^y.

Do this faster than the naive method of repeated multiplication.

For example, pow(2, 10) should return 1024.
"""


def fast_pow(x, y):
    """
    Exponentiation by squaring: x^y = (x^(y//2))^2, with an extra factor
    of x folded in when y is odd. Halving the exponent each recursive
    call turns O(y) multiplications into O(log y).

    Negative exponents are handled by computing the positive-exponent
    result and inverting it (1 / x^|y|), which returns a float -- the
    only sensible meaning for integer x and negative integer y.

    Time Complexity: O(log y)
    Space Complexity: O(log y) recursion depth
    """
    if y < 0:
        return 1 / fast_pow(x, -y)

    if y == 0:
        return 1

    half = fast_pow(x, y // 2)
    if y % 2 == 0:
        return half * half
    return half * half * x


# --- Test Suite ---

def run_tests():
    test_cases = [
        (2, 10, 1024),
        (2, 0, 1),
        (5, 1, 5),
        (3, 4, 81),
        (2, -2, 0.25),
        (-2, 3, -8),
        (-2, 2, 4),
        (0, 5, 0),
    ]

    for i, (x, y, expected) in enumerate(test_cases, 1):
        result = fast_pow(x, y)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | fast_pow({x}, {y}) | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
