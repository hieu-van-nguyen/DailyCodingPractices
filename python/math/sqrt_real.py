"""
Given a real number n, find the square root of n. For example, given
n = 9, return 3
"""

import math


def sqrt_real(n):
    """
    Binary search on the answer. For n >= 1 the root lies in [0, n]; for
    0 <= n < 1 the root is *larger* than n (sqrt(0.25) = 0.5), so the
    upper bound must be 1, not n. Starting from hi = max(1, n) covers
    both cases. A fixed iteration count (200 halvings, far more than the
    ~60 needed to exhaust double precision) avoids the infinite loops an
    epsilon-based stop condition can hit on floats.

    Raises ValueError for negative or non-finite input.

    Time Complexity: O(1) -- a fixed number of iterations
    Space Complexity: O(1)
    """
    if not math.isfinite(n) or n < 0:
        raise ValueError("n must be a non-negative finite number")
    if n == 0:
        return 0.0

    lo, hi = 0.0, max(1.0, float(n))
    for _ in range(200):
        mid = (lo + hi) / 2
        if mid * mid > n:
            hi = mid
        else:
            lo = mid
    return (lo + hi) / 2


# --- Test Suite ---

def run_tests():
    test_cases = [
        (9, 3.0),
        (2, 1.4142135623730951),
        (0.25, 0.5),             # n < 1: the root is larger than n
        (0.01, 0.1),
        (0, 0.0),
        (1, 1.0),
        (1e12, 1e6),
        (1e-8, 1e-4),
        (16.0, 4.0),
    ]

    test_number = 0
    for n, expected in test_cases:
        test_number += 1
        result = sqrt_real(n)
        ok = abs(result - expected) <= 1e-12 * max(expected, 1e-300)
        status = "PASS" if ok else "FAIL"
        print(f"Test {test_number}: {status} | sqrt_real({n}) | Expected: {expected}, Got: {result}")

    for bad in (-4, float('inf')):
        test_number += 1
        try:
            sqrt_real(bad)
            print(f"Test {test_number}: FAIL | sqrt_real({bad}) | Expected: ValueError, Got: no exception")
        except ValueError:
            print(f"Test {test_number}: PASS | sqrt_real({bad}) raises ValueError")


if __name__ == "__main__":
    run_tests()
