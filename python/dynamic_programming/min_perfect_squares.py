"""
This problem was asked by Facebook.

Given a positive integer n, find the smallest number of squared integers
which sum to n.

For example, given n = 13, return 2 since 13 = 3^2 + 2^2 = 9 + 4.

Given n = 27, return 3 since 27 = 3^2 + 3^2 + 3^2 = 9 + 9 + 9.

This problem was asked by Uber.

Write a program that determines the smallest number of perfect squares that
sum up to N.

Here are a few examples:

Given N = 4, return 1 (4)
Given N = 17, return 2 (16 + 1)
Given N = 18, return 2 (9 + 9)
"""

from math import isqrt


def min_squares(n):
    """
    best[k] is the fewest perfect squares summing to k:
    best[k] = 1 + min(best[k - s*s]) over squares s*s <= k. (Lagrange's
    four-square theorem guarantees the answer is never more than 4.)

    Raises ValueError for n < 0; n = 0 needs zero squares.

    Time Complexity: O(n * sqrt(n))
    Space Complexity: O(n)
    """
    if n < 0:
        raise ValueError("n must be non-negative")

    best = [0] * (n + 1)
    for k in range(1, n + 1):
        best[k] = 1 + min(best[k - s * s] for s in range(1, isqrt(k) + 1))
    return best[n]


def min_squares_fast(n):
    """
    Number theory instead of a table (Lagrange's four-square theorem plus
    Legendre's three-square theorem), O(sqrt(n)) time and O(1) space:
      - 0 if n = 0;
      - 1 if n is itself a perfect square;
      - 4 if n has the form 4^a * (8b + 7): strip factors of 4, and if the
        remainder is 7 mod 8 it is NOT a sum of three squares, so it needs four;
      - 2 if n = x^2 + y^2 for some x (try each x up to sqrt(n));
      - otherwise 3.
    Raises ValueError for n < 0.
    """
    if n < 0:
        raise ValueError("n must be non-negative")
    if n == 0:
        return 0
    if isqrt(n) ** 2 == n:
        return 1
    rest = n
    while rest % 4 == 0:
        rest //= 4
    if rest % 8 == 7:
        return 4
    for x in range(1, isqrt(n) + 1):
        remainder = n - x * x
        if isqrt(remainder) ** 2 == remainder:
            return 2
    return 3


# --- Test Suite ---

def run_tests():
    test_cases = [
        (13, 2),
        (27, 3),
        (0, 0),
        (1, 1),
        (2, 2),         # 1 + 1
        (4, 1),         # a perfect square
        (7, 4),         # 4 + 1 + 1 + 1 -- needs the full four
        (12, 3),        # 4 + 4 + 4
        (100, 1),
        (99, 3),        # 81 + 9 + 9
        (6175, 4),      # of the form 4^a (8b + 7) -> needs four
    ]

    test_number = 0
    for n, expected in test_cases:
        test_number += 1
        result = min_squares(n)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {test_number}: {status} | min_squares({n}) | Expected: {expected}, Got: {result}")

    # Lagrange: nothing needs more than 4.
    test_number += 1
    worst = max(min_squares(n) for n in range(0, 300))
    print(f"Test {test_number}: {'PASS' if worst == 4 else 'FAIL'} | no n below 300 needs more than 4 squares | Max: {worst}")

    for n, expected in ((4, 1), (17, 2), (18, 2)):             # the second prompt's examples
        test_number += 1
        result = min_squares(n)
        print(f"Test {test_number}: {'PASS' if result == expected == min_squares_fast(n) else 'FAIL'} | second prompt: N = {n} | Expected: {expected}, Got: {result}, number theory: {min_squares_fast(n)}")

    test_number += 1
    bad = [n for n in range(0, 3000) if min_squares(n) != min_squares_fast(n)]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | the O(sqrt n) number-theory version equals the DP for every n below 3000 | Bad: {bad[:3]}")

    test_number += 1
    print(f"Test {test_number}: {'PASS' if min_squares_fast(10 ** 12 + 7) in (1, 2, 3, 4) and min_squares_fast(4 ** 20 * 7) == 4 and min_squares_fast(10 ** 14) == 1 else 'FAIL'} | huge n (10^12 + 7, 7 * 4^20, 10^14) need no table")

    test_number += 1
    try:
        min_squares_fast(-1)
        print(f"Test {test_number}: FAIL | n=-1 (fast version) | Expected: ValueError")
    except ValueError:
        print(f"Test {test_number}: PASS | n=-1 raises ValueError (fast version)")

    test_number += 1
    try:
        min_squares(-1)
        print(f"Test {test_number}: FAIL | n=-1 | Expected: ValueError, Got: no exception")
    except ValueError:
        print(f"Test {test_number}: PASS | n=-1 raises ValueError")


if __name__ == "__main__":
    run_tests()
