"""
This problem was asked by Uber.

Given an array of integers, return a new array such that each element at
index i of the new array is the product of all the numbers in the original
array except the one at i.

For example, if our input was [1, 2, 3, 4, 5], the expected output would be
[120, 60, 40, 30, 24]. If our input was [3, 2, 1], the expected output
would be [2, 3, 6].

Follow-up: what if you can't use division?
"""


def product_except_self(nums):
    """
    No-division solution (the follow-up): for each index, the answer is the
    product of everything to its left times the product of everything to
    its right. Build a prefix-product pass and a suffix-product pass and
    combine them.

    Time Complexity: O(n)
    Space Complexity: O(1) extra (output array not counted)
    """
    n = len(nums)
    result = [1] * n

    prefix = 1
    for i in range(n):
        result[i] = prefix
        prefix *= nums[i]

    suffix = 1
    for i in range(n - 1, -1, -1):
        result[i] *= suffix
        suffix *= nums[i]

    return result


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([1, 2, 3, 4, 5], [120, 60, 40, 30, 24]),
        ([3, 2, 1], [2, 3, 6]),
        ([1, 1], [1, 1]),
        ([0, 4, 3], [12, 0, 0]),          # single zero
        ([0, 4, 0], [0, 0, 0]),           # two zeros
        ([-1, 2, -3], [-6, 3, -2]),       # negative numbers
    ]

    for i, (nums, expected) in enumerate(test_cases, 1):
        result = product_except_self(nums)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | Input: {nums} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
