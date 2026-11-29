"""
This problem was asked by Facebook.

Given a list of integers, return the largest product that can be made
by multiplying any three integers.

For example, if the list is [-10, -10, 5, 2], we should return 500,
since that's -10 * -10 * 5.

You can assume the list has at least three integers.
"""


def max_product_of_three(nums):
    """
    The maximum product of three numbers is either the product of the
    three largest values, or the product of the two smallest (most
    negative, so their product is a large positive) values times the
    single largest value. Sorting makes both candidates O(1) to read off
    the ends of the array.

    Time Complexity: O(n log n), dominated by the sort
    Space Complexity: O(n) for the sorted copy (O(log n) if sorting in place)
    """
    nums = sorted(nums)
    three_largest = nums[-1] * nums[-2] * nums[-3]
    two_smallest_and_largest = nums[0] * nums[1] * nums[-1]
    return max(three_largest, two_smallest_and_largest)


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([-10, -10, 5, 2], 500),
        ([1, 2, 3], 6),
        ([1, 2, 3, 4], 24),
        ([-1, -2, -3], -6),              # all negative -- forced to take the least-negative product
        ([-5, -6, 1, 2, 3], 90),         # -5 * -6 * 3
        ([0, 0, 2, 3], 0),
    ]

    for i, (nums, expected) in enumerate(test_cases, 1):
        result = max_product_of_three(nums)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | nums={nums} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
