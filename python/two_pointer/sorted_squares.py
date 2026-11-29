"""
This problem was asked by Google.

Given a sorted list of integers, square the elements and give the output
in sorted order.

For example, given [-9, -2, 0, 2, 3], return [0, 4, 4, 9, 81].
"""


def sorted_squares(nums):
    """
    The largest square is always at one of the two ends of the sorted
    input (the most negative or the most positive value). Keep one
    pointer at each end, repeatedly take the end with the larger
    absolute value, and write its square into the output from the back
    toward the front. The input is not modified.

    Time Complexity: O(n)
    Space Complexity: O(n) for the output
    """
    result = [0] * len(nums)
    lo, hi = 0, len(nums) - 1

    for write in range(len(nums) - 1, -1, -1):
        if abs(nums[lo]) > abs(nums[hi]):
            result[write] = nums[lo] ** 2
            lo += 1
        else:
            result[write] = nums[hi] ** 2
            hi -= 1

    return result


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([-9, -2, 0, 2, 3], [0, 4, 4, 9, 81]),
        ([], []),
        ([-5], [25]),
        ([-3, -2, -1], [1, 4, 9]),
        ([1, 2, 3], [1, 4, 9]),
        ([-2, -2, 2, 2], [4, 4, 4, 4]),
        ([-7, -3, 2, 3, 11], [4, 9, 9, 49, 121]),
    ]

    test_number = 0
    for nums, expected in test_cases:
        test_number += 1
        result = sorted_squares(nums)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {test_number}: {status} | nums={nums} | Expected: {expected}, Got: {result}")

    test_number += 1
    original = [-4, -1, 0, 3]
    snapshot = list(original)
    sorted_squares(original)
    status = "PASS" if original == snapshot else "FAIL"
    print(f"Test {test_number}: {status} | input is not modified | Expected: {snapshot}, Got: {original}")


if __name__ == "__main__":
    run_tests()
