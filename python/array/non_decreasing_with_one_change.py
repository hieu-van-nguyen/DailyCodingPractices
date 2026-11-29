"""
This problem was asked by Facebook.

Given an array of integers, write a function to determine whether the
array could become non-decreasing by modifying at most 1 element.

For example, given the array [10, 5, 7], you should return true, since
we can modify the 10 into a 1 to make the array non-decreasing.

Given the array [10, 5, 1], you should return false, since we can't
modify any one element to get a non-decreasing array.
"""


def can_be_non_decreasing(nums):
    """
    Scan for violations (nums[i] > nums[i + 1]). More than one violation
    means a single edit can't fix it. On the one violation found, check
    whether it can be repaired by effectively lowering nums[i] (always
    possible, since we can set it to anything, e.g. down to nums[i - 1])
    or by effectively raising nums[i + 1] -- that only works if
    nums[i - 1] <= nums[i + 1] (otherwise nums[i - 1] would still exceed
    the raised nums[i + 1]). If neither repair direction is blocked by
    the array's edges, one change suffices.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    violation_index = None

    for i in range(len(nums) - 1):
        if nums[i] > nums[i + 1]:
            if violation_index is not None:
                return False
            violation_index = i

    if violation_index is None:
        return True

    i = violation_index
    can_lower_left = (i == 0) or (nums[i - 1] <= nums[i + 1])
    can_raise_right = (i + 2 >= len(nums)) or (nums[i] <= nums[i + 2])

    return can_lower_left or can_raise_right


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([10, 5, 7], True),
        ([10, 5, 1], False),
        ([1, 2, 3], True),             # already non-decreasing
        ([], True),
        ([1], True),
        ([4, 2, 3], True),             # lower the 4 down to <=2
        ([3, 4, 2, 3], False),         # neither lowering the 4 nor raising the 2 repairs both neighbors
        ([5, 7, 1, 8], True),          # raise the 1 up to between 7 and 8
    ]

    for i, (nums, expected) in enumerate(test_cases, 1):
        result = can_be_non_decreasing(nums)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | nums={nums} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
