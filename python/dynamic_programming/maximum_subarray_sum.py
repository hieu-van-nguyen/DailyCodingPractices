"""
This problem was asked by Amazon.

Given an array of numbers, find the maximum sum of any contiguous
subarray of the array.

For example, given the array [34, -50, 42, 14, -5, 86], the maximum sum
would be 137, since we would take elements 42, 14, -5, and 86.

Given the array [-5, -1, -8, -9], the maximum sum would be 0, since we
would not take any elements.

Do this in O(N) time.
"""


def max_subarray_sum(nums):
    """
    Kadane's algorithm, with the empty subarray (sum 0) always available
    as a fallback per this problem's variant: at each position, either
    extend the best running subarray ending at the previous position, or
    -- if that running sum has gone negative -- abandon it and start
    fresh from 0 rather than from the current element, since even a
    single-element subarray isn't required to be taken.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    best = 0
    current = 0

    for num in nums:
        current = max(0, current + num)
        best = max(best, current)

    return best


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([34, -50, 42, 14, -5, 86], 137),
        ([-5, -1, -8, -9], 0),
        ([], 0),
        ([5], 5),
        ([-5], 0),
        ([1, 2, 3, 4], 10),
    ]

    for i, (nums, expected) in enumerate(test_cases, 1):
        result = max_subarray_sum(nums)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | Input: {nums} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
