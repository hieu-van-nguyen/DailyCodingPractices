"""
This problem was asked by Twitter.

Given a list of numbers, create an algorithm that arranges them in order
to form the largest possible integer. For example, given
[10, 7, 76, 415], you should return 77641510.
"""

from functools import cmp_to_key


def largest_number(nums):
    """
    Order the numbers by a pairwise rule: a goes before b when the text
    a + b is greater than b + a ("7" before "76" because 776 > 767; "9"
    before "91" because 991 > 919). This comparison is a consistent total
    order, so sorting with it and joining the result gives the largest
    concatenation. Comparing plain numbers or plain strings would be wrong,
    because a prefix like "7" has to be treated as if it repeated itself
    ("76" vs "7": the 7 wins at 776).

    Returns an int; a list of zeros gives 0 (not 000), and an empty list
    gives 0. Negative numbers raise ValueError because they have no digits
    to concatenate in the intended sense.

    Time Complexity: O(n log n * d) for d digits per number
    Space Complexity: O(n * d)
    """
    if any(x < 0 for x in nums):
        raise ValueError("numbers must be non-negative")

    texts = [str(x) for x in nums]
    texts.sort(key=cmp_to_key(lambda a, b: -1 if a + b > b + a else (1 if a + b < b + a else 0)))
    return int("".join(texts)) if texts else 0


def largest_number_brute_force(nums):
    """Independent oracle: try every ordering."""
    from itertools import permutations
    if not nums:
        return 0
    return max(int("".join(map(str, p))) for p in permutations(nums))


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([10, 7, 76, 415], 77641510),
        ([], 0),
        ([5], 5),
        ([0, 0, 0], 0),
        ([3, 30, 34, 5, 9], 9534330),
        ([1, 11, 111], 111111),
        ([9, 91, 919], 991991),      # order 9, 919, 91
        ([121, 12], 12121),
        ([0, 10], 100),
        ([20, 1], 201),
    ]

    test_number = 0
    for nums, expected in test_cases:
        test_number += 1
        result = largest_number(nums)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | nums={nums} | Expected: {expected}, Got: {result}")

    import random
    test_number += 1
    rng = random.Random(47)
    bad = []
    for _ in range(300):
        nums = [rng.choice([0, 1, 2, 9, 10, 11, 12, 19, 21, 90, 91, 100, 121, 919]) for _ in range(rng.randint(0, 6))]
        if largest_number(nums) != largest_number_brute_force(nums):
            bad.append(nums)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 300 seeded random lists (heavy on shared prefixes) match all-permutations | Bad: {bad[:2]}")

    test_number += 1
    try:
        largest_number([3, -1])
        print(f"Test {test_number}: FAIL | negative | Expected: ValueError")
    except ValueError:
        print(f"Test {test_number}: PASS | negative number raises ValueError")


if __name__ == "__main__":
    run_tests()
