"""
This problem was asked by Amazon.

An sorted array of integers was rotated an unknown number of times.

Given such an array, find the index of the element in the array in
faster than linear time. If the element doesn't exist in the array,
return null.

For example, given the array [13, 18, 25, 2, 8, 10] and the element 8,
return 4 (the index of 8 in the array).

You can assume all the integers in the array are unique.
"""


def search_rotated(nums, target):
    """
    Modified binary search: at each step, at least one half of
    [lo, mid] / [mid, hi] is guaranteed to be normally sorted (since the
    array is just one sorted array rotated once). Check which half is
    sorted via the endpoints, then check whether the target falls
    within that sorted half's range to decide which side to recurse
    into -- same halving as plain binary search, just with an extra
    branch to find the sorted half first.

    Time Complexity: O(log n)
    Space Complexity: O(1)
    """
    lo, hi = 0, len(nums) - 1

    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid

        if nums[lo] <= nums[mid]:          # left half [lo, mid] is sorted
            if nums[lo] <= target < nums[mid]:
                hi = mid - 1
            else:
                lo = mid + 1
        else:                              # right half [mid, hi] is sorted
            if nums[mid] < target <= nums[hi]:
                lo = mid + 1
            else:
                hi = mid - 1

    return None


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([13, 18, 25, 2, 8, 10], 8, 4),
        ([13, 18, 25, 2, 8, 10], 13, 0),
        ([13, 18, 25, 2, 8, 10], 10, 5),
        ([13, 18, 25, 2, 8, 10], 99, None),   # not present
        ([1, 2, 3, 4, 5], 4, 3),              # not rotated at all
        ([1], 1, 0),                          # single element
        ([], 5, None),                        # empty array
    ]

    for i, (nums, target, expected) in enumerate(test_cases, 1):
        result = search_rotated(nums, target)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | nums={nums}, target={target} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
