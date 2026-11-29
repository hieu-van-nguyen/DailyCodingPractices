"""
This problem was asked by Amazon.

Write a function that takes a natural number as input and returns the number of digits the input has.

Constraint: don't use any loops.
"""

from math import log10


def count_digits(n):
    """
    The decimal representation of n is a string, and its length is the
    answer: len(str(n)). No loop appears in the source, and 0 correctly
    has one digit. Natural numbers only (negatives and non-integers raise
    ValueError).

    Numbers past about 4300 digits cannot be converted to text on newer Pythons
    (a safety limit), so for those the arithmetic version below is used.

    Time Complexity: O(d^2) for d digits in CPython's int-to-string conversion (O(d) for ordinary sizes)
    Space Complexity: O(d)
    """
    _check(n)
    try:
        return len(str(n))
    except ValueError:                     # Python 3.11+ refuses to convert integers beyond 4300 digits to text
        return count_digits_log(n)


def count_digits_log(n):
    """
    The arithmetic route: a positive n has floor(log10(n)) + 1 digits. A
    float log10 can be off by one right at a power of ten for very large
    numbers, so the estimate d is verified with exact integer
    comparisons against 10**(d-1) <= n < 10**d and corrected by one step each
    way (no loop: the error is never more than one). n = 0 is handled
    separately because log10(0) is undefined.

    Time Complexity: O(1) arithmetic operations on d-digit integers (big powers cost more)
    Space Complexity: O(1)
    """
    _check(n)
    if n == 0:
        return 1
    d = int(log10(n)) + 1
    d -= 10 ** (d - 1) > n                 # estimate too high by one
    d += 10 ** d <= n                      # estimate too low by one
    return d


def count_digits_recursive(n):
    """The same count by recursion (still no loop): every division by ten drops one digit."""
    _check(n)
    return 1 if n < 10 else 1 + count_digits_recursive(n // 10)


def _check(n):
    if isinstance(n, bool) or not isinstance(n, int) or n < 0:
        raise ValueError("n must be a natural number (0 or a positive integer)")


# --- Test Suite ---

def run_tests():
    import ast
    import inspect
    import random
    import sys

    sys.setrecursionlimit(5000)

    test_cases = [(0, 1), (1, 1), (9, 1), (10, 2), (99, 2), (100, 3), (12345, 5), (999999, 6), (10 ** 18, 19), (10 ** 18 - 1, 18)]
    test_number = 0
    for n, expected in test_cases:
        test_number += 1
        results = (count_digits(n), count_digits_log(n), count_digits_recursive(n))
        print(f"Test {test_number}: {'PASS' if results == (expected,) * 3 else 'FAIL'} | n={n} | Expected: {expected}, Got: {results}")

    test_number += 1
    loops = (ast.For, ast.While, ast.AsyncFor, ast.ListComp, ast.SetComp, ast.DictComp, ast.GeneratorExp)
    offenders = [f.__name__ for f in (count_digits, count_digits_log, count_digits_recursive, _check)
                 if any(isinstance(node, loops) for node in ast.walk(ast.parse(inspect.getsource(f))))]
    print(f"Test {test_number}: {'PASS' if not offenders else 'FAIL'} | the solution functions contain no for/while loops or comprehensions (checked on the source) | Offenders: {offenders}")

    test_number += 1
    bad = []
    for exponent in range(0, 400):
        for n in (10 ** exponent - 1, 10 ** exponent, 10 ** exponent + 1):
            if n >= 0 and count_digits_log(n) != len(str(n)):
                bad.append(n)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | the log10 version is exact on, just below and just above every power of ten up to 10^399 | Bad: {bad[:3]}")

    test_number += 1
    rng = random.Random(181)
    bad = []
    for _ in range(3000):
        n = rng.randint(0, 10 ** rng.randint(1, 60))
        digits = 0
        m = n
        while True:                              # the test itself may loop: this is the independent count
            digits += 1
            m //= 10
            if m == 0:
                break
        if not (count_digits(n) == count_digits_log(n) == digits):
            bad.append(n)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 3000 seeded random numbers up to 60 digits agree with a counting loop | Bad: {bad[:2]}")

    test_number += 1
    huge = [10 ** 5000, 10 ** 5000 - 1, 10 ** 20000 + 1]
    results = [(count_digits(n), count_digits_log(n)) for n in huge]
    print(f"Test {test_number}: {'PASS' if results == [(5001, 5001), (5000, 5000), (20001, 20001)] else 'FAIL'} | numbers beyond the 4300-digit text-conversion limit still work (10^5000, 10^5000 - 1, 10^20000 + 1) | Got: {results}")

    test_number += 1
    errors = []
    for bad_input in (-1, 2.5, "12", None, True):
        for function in (count_digits, count_digits_log, count_digits_recursive):
            try:
                function(bad_input)
                errors.append((function.__name__, bad_input))
            except ValueError:
                pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | negative, fractional, string, None and bool input raise ValueError | Accepted: {errors}")


if __name__ == "__main__":
    run_tests()
