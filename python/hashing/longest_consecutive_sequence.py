"""
This problem was asked by Microsoft.

Given an unsorted array of integers, find the length of the longest
consecutive elements sequence.

For example, given [100, 4, 200, 1, 3, 2], the longest consecutive
element sequence is [1, 2, 3, 4]. Return its length: 4.

Your algorithm should run in O(n) complexity.

This problem was asked by Facebook.

Given a list of integers L, find the maximum length of a sequence of consecutive numbers that can be formed using elements from L.

For example, given L = [5, 2, 99, 3, 4, 1, 100], return 5 as we can build a sequence [1, 2, 3, 4, 5] which has length 5.
"""


def longest_consecutive(nums):
    """
    Put every number in a set for O(1) membership checks, then only
    start counting a run from numbers that are the *start* of a run
    (i.e. num - 1 is not in the set). Without that guard, every member
    of a run of length k would independently walk the whole run,
    degrading to O(n^2) in the worst case (e.g. a fully consecutive
    input) despite looking like an O(n) algorithm.

    Time Complexity: O(n) -- each number is the start of a walked run at
    most once across the whole function
    Space Complexity: O(n), for the set
    """
    num_set = set(nums)
    longest = 0

    for num in num_set:
        if num - 1 not in num_set:
            length = 1
            current = num
            while current + 1 in num_set:
                current += 1
                length += 1
            longest = max(longest, length)

    return longest


def longest_consecutive_by_sorting(nums):
    """Independent oracle: sort the distinct values and take the longest run of +1 steps."""
    values = sorted(set(nums))
    best = run = 1 if values else 0
    for previous, current in zip(values, values[1:]):
        run = run + 1 if current == previous + 1 else 1
        best = max(best, run)
    return best


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([100, 4, 200, 1, 3, 2], 4),
        ([], 0),
        ([1], 1),
        ([1, 2, 0, 1], 3),              # duplicates don't inflate the count
        ([9, 1, 4, 7, 3, -1, 0, 5, 8, -1, 6], 7),  # -1..5 is a 7-run
        ([5, 4, 3, 2, 1], 5),           # already consecutive, unordered input
    ]

    for i, (nums, expected) in enumerate(test_cases, 1):
        result = longest_consecutive(nums)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | nums={nums} | Expected: {expected}, Got: {result}")

    # --- second prompt: the same problem (p373) ---
    import random

    result = longest_consecutive([5, 2, 99, 3, 4, 1, 100])
    print(f"Test 7: {'PASS' if result == 5 else 'FAIL'} | second prompt: [5, 2, 99, 3, 4, 1, 100] builds 1..5 | Expected: 5, Got: {result}")

    rng = random.Random(373)
    bad = []
    for _ in range(2000):
        nums = [rng.randint(-12, 12) for _ in range(rng.randint(0, 18))]
        if longest_consecutive(nums) != longest_consecutive_by_sorting(nums):
            bad.append(nums)
    print(f"Test 8: {'PASS' if not bad else 'FAIL'} | 2000 seeded random lists (duplicates, negatives) match the sorting method | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
