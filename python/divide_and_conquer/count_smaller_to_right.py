"""
This problem was asked by Google.

Given an array of integers, return a new array where each element in the
new array is the number of smaller elements to the right of that element
in the original input array.

For example, given the array [3, 4, 9, 6, 1], return [1, 1, 2, 1, 0],
since:

- There is 1 smaller element to the right of 3
- There is 1 smaller element to the right of 4
- There are 2 smaller elements to the right of 9
- There is 1 smaller element to the right of 6
- There are no smaller elements to the right of 1

(Same merge-sort counting idea as `count_inversions.py`, but attributing
the count to each element instead of summing it.)
"""

import random


def count_smaller(nums):
    """
    Merge sort over *indices*, ordered by value. While merging a sorted
    left half with a sorted right half, every right element taken before
    a given left element is strictly smaller than it (ties take the left
    element first, so equal values are not counted) and sits to its
    right in the original array, so that left element's count grows by
    the number of right elements already taken.

    Time Complexity: O(n log n)
    Space Complexity: O(n)
    """
    n = len(nums)
    counts = [0] * n
    order = list(range(n))

    def sort(lo, hi):
        if hi - lo <= 1:
            return
        mid = (lo + hi) // 2
        sort(lo, mid)
        sort(mid, hi)

        left, right = order[lo:mid], order[mid:hi]
        i = j = 0
        for k in range(lo, hi):
            if j == len(right) or (i < len(left) and nums[left[i]] <= nums[right[j]]):
                counts[left[i]] += j
                order[k] = left[i]
                i += 1
            else:
                order[k] = right[j]
                j += 1

    sort(0, n)
    return counts


def count_smaller_brute_force(nums):
    """Independent O(n^2) oracle used only to cross-check small inputs."""
    return [sum(1 for later in nums[i + 1:] if later < nums[i]) for i in range(len(nums))]


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([3, 4, 9, 6, 1], [1, 1, 2, 1, 0]),
        ([], []),
        ([5], [0]),
        ([5, 4, 3, 2, 1], [4, 3, 2, 1, 0]),    # strictly decreasing
        ([1, 2, 3, 4], [0, 0, 0, 0]),          # strictly increasing
        ([2, 2, 2], [0, 0, 0]),                # equal values are not "smaller"
        ([2, 0, 1], [2, 0, 0]),
        ([-1, -1], [0, 0]),
    ]

    test_number = 0
    for nums, expected in test_cases:
        test_number += 1
        snapshot = list(nums)
        result = count_smaller(nums)
        ok = result == expected and nums == snapshot
        status = "PASS" if ok else "FAIL"
        print(f"Test {test_number}: {status} | nums={nums} | Expected: {expected}, Got: {result}")

    test_number += 1
    rng = random.Random(2026)
    mismatches = []
    for _ in range(300):
        nums = [rng.randint(-5, 5) for _ in range(rng.randint(0, 12))]
        if count_smaller(nums) != count_smaller_brute_force(nums):
            mismatches.append(nums)
    status = "PASS" if not mismatches else "FAIL"
    print(f"Test {test_number}: {status} | 300 seeded random arrays (with duplicates) match the O(n^2) oracle | Mismatches: {mismatches[:3]}")


if __name__ == "__main__":
    run_tests()
