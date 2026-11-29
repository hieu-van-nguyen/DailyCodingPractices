"""
This problem was asked by Palantir.

Given a number represented by a list of digits, find the next greater
permutation of a number, in terms of lexicographic ordering. If there is
not a greater permutation possible, return the permutation with the
lowest value/ordering.

For example, the list [1,2,3] should return [1,3,2]. The list [1,3,2]
should return [2,1,3]. The list [3,2,1] should return [1,2,3].

Can you perform the operation without allocating extra memory
(disregarding the input memory)?

This problem was asked by IBM.

Given an integer, find the next permutation of it in absolute order. For
example, given 48975, the next permutation would be 49578.

(Same algorithm on the integer's digits: `next_permutation_of_integer`.)
"""


def next_permutation(digits):
    """
    In place, O(1) extra space:
    1. Scan from the right to find the first index i where
       digits[i] < digits[i + 1] (the first place the sequence stops
       being non-increasing from the right). Everything right of i is
       currently the highest possible arrangement for those digits, so
       if no such i exists, the whole list is the highest permutation --
       reverse it entirely to wrap around to the lowest.
    2. Otherwise, scan from the right again to find the smallest digit
       right of i that's still greater than digits[i], swap them in
       (this is the smallest valid increase at position i).
    3. Reverse everything right of i, turning that suffix (which was
       non-increasing) into its lowest arrangement (non-decreasing),
       giving the smallest possible permutation greater than the input.

    Mutates `digits` in place and also returns it for convenience.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    n = len(digits)
    i = n - 2
    while i >= 0 and digits[i] >= digits[i + 1]:
        i -= 1

    if i >= 0:
        j = n - 1
        while digits[j] <= digits[i]:
            j -= 1
        digits[i], digits[j] = digits[j], digits[i]

    digits[i + 1:] = reversed(digits[i + 1:])
    return digits


def next_permutation_of_integer(n):
    """
    The smallest integer greater than n that uses exactly the same
    digits, or None if n is already the largest arrangement (for example
    321, or a single digit). Unlike the list version this does not wrap
    around: the lowest arrangement can start with 0 and so isn't a
    sensible integer. Negative input raises ValueError.

    Time Complexity: O(d), d = number of digits
    Space Complexity: O(d)
    """
    if n < 0:
        raise ValueError("n must be non-negative")
    digits = [int(c) for c in str(n)]
    i = len(digits) - 2
    while i >= 0 and digits[i] >= digits[i + 1]:
        i -= 1
    if i < 0:
        return None
    next_permutation(digits)
    return int("".join(map(str, digits)))


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([1, 2, 3], [1, 3, 2]),
        ([1, 3, 2], [2, 1, 3]),
        ([3, 2, 1], [1, 2, 3]),     # highest permutation wraps to lowest
        ([1, 1, 5], [1, 5, 1]),
        ([1], [1]),
        ([2, 3, 1], [3, 1, 2]),
    ]

    for i, (digits, expected) in enumerate(test_cases, 1):
        original_object = digits
        result = next_permutation(digits)
        mutated_in_place = result is original_object
        status = "PASS" if result == expected and mutated_in_place else "FAIL"
        print(f"Test {i}: {status} | Expected: {expected}, Got: {result} | In-place: {mutated_in_place}")

    import itertools
    number = len(test_cases)
    integer_cases = [(48975, 49578), (123, 132), (132, 213), (321, None), (7, None),
                     (1000, None), (115, 151), (120, 201), (99, None)]
    for n, expected in integer_cases:
        number += 1
        result = next_permutation_of_integer(n)
        print(f"Test {number}: {'PASS' if result == expected else 'FAIL'} | integer {n} | Expected: {expected}, Got: {result}")

    number += 1
    bad = []
    for n in range(0, 2000):
        greater = [m for m in {int("".join(p)) for p in itertools.permutations(str(n))
                               if p[0] != "0" or len(p) == 1} if m > n]
        expected = min(greater) if greater else None
        if next_permutation_of_integer(n) != expected:
            bad.append(n)
    print(f"Test {number}: {'PASS' if not bad else 'FAIL'} | every integer 0..1999 matches an itertools.permutations oracle | Bad: {bad[:5]}")

    number += 1
    try:
        next_permutation_of_integer(-5)
        print(f"Test {number}: FAIL | negative input | Expected: ValueError")
    except ValueError:
        print(f"Test {number}: PASS | negative input raises ValueError")


if __name__ == "__main__":
    run_tests()
