"""
This problem was asked by Stripe.

Given an array of integers, find the first missing positive integer in
linear time and constant space. In other words, find the lowest positive
integer that does not exist in the array. The array can contain duplicates
and negative numbers as well.

For example, the input [3, 4, -1, 1] should give 2. The input [1, 2, 0]
should give 3.

You can modify the input array in-place.
"""


def first_missing_positive(nums):
    """
    Cyclic-sort / index-placement approach: place each value v (1 <= v <= n)
    at index v - 1 by swapping in place, then scan for the first index whose
    value doesn't match index + 1. Uses no auxiliary set/dict, so it holds
    to true O(1) extra space.

    Time Complexity: O(n)
    Space Complexity: O(1) (in-place, no extra set/dict)
    """
    n = len(nums)

    i = 0
    while i < n:
        v = nums[i]
        target = v - 1
        if 1 <= v <= n and nums[target] != v:
            nums[i], nums[target] = nums[target], nums[i]
        else:
            i += 1

    for i in range(n):
        if nums[i] != i + 1:
            return i + 1

    return n + 1


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([3, 4, -1, 1], 2),
        ([1, 2, 0], 3),
        ([1, 2, 3], 4),
        ([], 1),
        ([-1, -2, -3], 1),
        ([1, 1, 2, 2], 3),          # duplicates
        ([2, 2, 2, 2], 1),          # duplicates, missing 1
        ([7, 8, 9, 11, 12], 1),
    ]

    for i, (nums, expected) in enumerate(test_cases, 1):
        input_copy = list(nums)
        result = first_missing_positive(input_copy)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | Input: {nums} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
