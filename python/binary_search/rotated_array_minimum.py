"""
This problem was asked by Uber.

Suppose an array sorted in ascending order is rotated at some pivot
unknown to you beforehand. Find the minimum element in O(log N) time. You
may assume the array does not contain duplicates.

For example, given [5, 7, 10, 3, 4], return 3
"""


def find_minimum(nums):
    """
    Binary search for the rotation point. Compare the middle element with
    the right end: if nums[mid] > nums[hi], the drop (and so the minimum)
    lies strictly to the right of mid; otherwise the minimum is at mid or
    to its left, so hi = mid. The range shrinks until lo == hi. Without
    duplicates the comparison is always decisive. (With duplicates it
    would not be, and the worst case degrades to O(n).)

    A list that was not rotated (or rotated by a full turn) returns its
    first element. An empty list raises ValueError.

    Time Complexity: O(log n)
    Space Complexity: O(1)
    """
    if not nums:
        raise ValueError("array is empty")

    lo, hi = 0, len(nums) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] > nums[hi]:
            lo = mid + 1
        else:
            hi = mid
    return nums[lo]


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([5, 7, 10, 3, 4], 3),
        ([1, 2, 3, 4, 5], 1),            # not rotated
        ([2, 1], 1),
        ([9], 9),
        ([3, 4, 5, 1, 2], 1),
        ([4, 5, 6, 7, 0, 1, 2], 0),
        ([2, 3, 4, 5, 1], 1),            # pivot at the very end
        ([5, 1, 2, 3, 4], 1),            # pivot right after the first element
        ([-3, -2, -9, -8, -5], -9),
    ]

    test_number = 0
    for nums, expected in test_cases:
        test_number += 1
        result = find_minimum(nums)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | nums={nums} | Expected: {expected}, Got: {result}")

    test_number += 1
    bad = []
    for n in range(1, 40):
        base = list(range(10, 10 + 3 * n, 3))
        for r in range(n):
            rotated = base[r:] + base[:r]
            if find_minimum(rotated) != base[0]:
                bad.append(rotated)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | every rotation of sorted arrays of length 1..39 | Bad: {bad[:1]}")

    test_number += 1
    # Count comparisons through a wrapper to confirm logarithmic behaviour.
    class Counting(list):
        reads = 0

        def __getitem__(self, i):
            Counting.reads += 1
            return super().__getitem__(i)

    big = Counting(list(range(500000, 1000000)) + list(range(0, 500000)))
    result = find_minimum(big)
    ok = result == 0 and Counting.reads < 100
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | 1,000,000 elements read in O(log n) | Reads: {Counting.reads}")

    test_number += 1
    try:
        find_minimum([])
        print(f"Test {test_number}: FAIL | empty array | Expected: ValueError")
    except ValueError:
        print(f"Test {test_number}: PASS | empty array raises ValueError")


if __name__ == "__main__":
    run_tests()
