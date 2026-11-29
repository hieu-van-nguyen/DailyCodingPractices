"""
This problem was asked by Alibaba.

Given an even number (greater than 2), return two prime numbers whose sum
will be equal to the given number.

A solution will always exist. See Goldbach's conjecture.

Example:

Input: 4
Output: 2 + 2 = 4

If there are more than one solution possible, return the
lexicographically smaller solution.

If [a, b] is one solution with a <= b, and [c, d] is another solution
with c <= d, then

[a, b] < [c, d]

If a < c OR a==c AND b < d.
"""

from math import isqrt


def is_prime(n):
    if n < 2:
        return False
    if n % 2 == 0:
        return n == 2
    for divisor in range(3, isqrt(n) + 1, 2):
        if n % divisor == 0:
            return False
    return True


def goldbach_pair(n):
    """
    Iterate the smaller addend `a` upward from 2; the first a for which
    both a and n - a are prime is, by construction, the lexicographically
    smallest pair (smallest a wins, and b = n - a is then forced).

    Raises ValueError if n is not an even number greater than 2.

    Time Complexity: O(n * sqrt(n)) worst case (trial-division primality)
    Space Complexity: O(1)
    """
    if n <= 2 or n % 2 != 0:
        raise ValueError("n must be an even number greater than 2")

    for a in range(2, n // 2 + 1):
        if is_prime(a) and is_prime(n - a):
            return (a, n - a)

    return None  # unreachable if Goldbach's conjecture holds for n


# --- Test Suite ---

def run_tests():
    test_cases = [
        (4, (2, 2)),
        (6, (3, 3)),
        (10, (3, 7)),      # lexicographically smaller than (5, 5)
        (28, (5, 23)),
        (98, (19, 79)),
        (100, (3, 97)),
    ]

    test_number = 0
    for n, expected in test_cases:
        test_number += 1
        result = goldbach_pair(n)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {test_number}: {status} | goldbach_pair({n}) | Expected: {expected}, Got: {result}")

    for bad in (2, 7):
        test_number += 1
        try:
            goldbach_pair(bad)
            print(f"Test {test_number}: FAIL | goldbach_pair({bad}) | Expected: ValueError, Got: no exception")
        except ValueError:
            print(f"Test {test_number}: PASS | goldbach_pair({bad}) raises ValueError")


if __name__ == "__main__":
    run_tests()
