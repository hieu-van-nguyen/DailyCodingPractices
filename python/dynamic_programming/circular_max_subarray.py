"""
This problem was asked by Facebook.

Given a circular array, compute its maximum subarray sum in O(n) time. A
subarray can be empty, and in this case the sum is 0.

For example, given [8, -1, 3, 4], return 15 as we choose the numbers 3,
4, and 8 where the 8 is obtained from wrapping around.

Given [-4, 5, 1, 0], return 6 as we choose the numbers 5 and 1
"""


def max_circular_subarray_sum(nums):
    """
    A best circular subarray is either an ordinary one, or one that wraps
    around the ends; the elements it leaves out form an ordinary
    contiguous block in the middle. Maximising the wrapped sum is
    therefore total - (minimum ordinary subarray sum). So run Kadane
    twice, once for the maximum and once for the minimum, with empty
    subarrays allowed (each starts from 0), and take
    max(max_sum, total - min_sum).

    Empty is allowed, so the answer is never negative: with all-negative
    input the minimum block is the whole array and the wrapped candidate
    is 0, matching the empty subarray. A subarray never uses an element
    twice, since it excludes the (possibly empty) middle block.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    total = max_ending = min_ending = 0
    max_sum = min_sum = 0
    for x in nums:
        total += x
        max_ending = max(0, max_ending + x)
        min_ending = min(0, min_ending + x)
        max_sum = max(max_sum, max_ending)
        min_sum = min(min_sum, min_ending)
    return max(max_sum, total - min_sum)


def max_circular_subarray_sum_brute_force(nums):
    """Independent oracle: every start and every length 0..n, wrapping with modulo."""
    n = len(nums)
    best = 0
    for start in range(n):
        running = 0
        for length in range(n):
            running += nums[(start + length) % n]
            best = max(best, running)
    return best


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([8, -1, 3, 4], 15),
        ([-4, 5, 1, 0], 6),
        ([-3, -1, -2], 0),                  # empty subarray beats any negative one
        ([], 0),
        ([5], 5),
        ([-5], 0),
        ([1, 2, 3], 6),                     # the whole circle
        ([5, -3, 5], 10),                   # wraps: 5 + 5
        ([3, -2, 2, -3], 3),
        ([-2, 4, -5, 4, -5, 9, 4], 15),     # 9 + 4 + (wrap) 4 + ... hand-checked below
    ]

    test_number = 0
    for nums, expected in test_cases:
        test_number += 1
        result = max_circular_subarray_sum(nums)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {test_number}: {status} | nums={nums} | Expected: {expected}, Got: {result}")

    import random
    test_number += 1
    rng = random.Random(15)
    bad = []
    for _ in range(600):
        nums = [rng.randint(-6, 6) for _ in range(rng.randint(0, 10))]
        if max_circular_subarray_sum(nums) != max_circular_subarray_sum_brute_force(nums):
            bad.append(nums)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 600 seeded random arrays match the circular brute force | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
