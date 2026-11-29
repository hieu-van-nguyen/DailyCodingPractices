"""
This problem was asked by Google.

Given an array of numbers and an index i, return the index of the
nearest larger number of the number at index i, where distance is
measured in array indices.

For example, given [4, 1, 3, 5, 6] and index 0, you should return 3.

If two distances to larger numbers are the equal, then return any one of
them. If the array at i doesn't have a nearest larger integer, then
return null.

Follow-up: If you can preprocess the array, can you do this in constant
time?
"""


def nearest_larger_scan(nums, i):
    """
    Single-query version: expand outward from i one step at a time and
    return the first index holding a larger value. On a tie in distance
    the left index is returned.

    Time Complexity: O(n) per query
    Space Complexity: O(1)
    """
    for distance in range(1, len(nums)):
        left, right = i - distance, i + distance
        if left >= 0 and nums[left] > nums[i]:
            return left
        if right < len(nums) and nums[right] > nums[i]:
            return right
    return None


def _nearest_larger_one_side(nums, indices):
    """Index of the nearest larger value on one side, via a monotonic stack."""
    result = [None] * len(nums)
    stack = []
    for j in indices:
        while stack and nums[stack[-1]] <= nums[j]:
            stack.pop()
        result[j] = stack[-1] if stack else None
        stack.append(j)
    return result


def preprocess_nearest_larger(nums):
    """
    Follow-up: with O(n) preprocessing every query becomes an O(1) table
    lookup. Two monotonic-stack sweeps find, for each index, the nearest
    larger value to its left and to its right; the closer of the two
    (left on a tie) is stored as the answer.

    Time Complexity: O(n) preprocessing, O(1) per query afterwards
    Space Complexity: O(n)
    """
    n = len(nums)
    left = _nearest_larger_one_side(nums, range(n))
    right = _nearest_larger_one_side(nums, range(n - 1, -1, -1))

    answers = []
    for i in range(n):
        l, r = left[i], right[i]
        if l is None:
            answers.append(r)
        elif r is None:
            answers.append(l)
        else:
            answers.append(l if i - l <= r - i else r)
    return answers


# --- Test Suite ---

def run_tests():
    nums = [4, 1, 3, 5, 6]
    cases = [
        (nums, 0, 3),
        (nums, 1, 0),
        (nums, 2, 3),                       # left neighbour is smaller; 5 at index 3 is adjacent
        (nums, 4, None),                    # the maximum has no larger element
        ([5], 0, None),
    ]
    # Tie: equal distance on both sides -> either answer is acceptable.
    tie = [9, 1, 9]

    test_number = 0
    for arr, i, expected in cases:
        test_number += 1
        scan = nearest_larger_scan(arr, i)
        table = preprocess_nearest_larger(arr)[i]
        status = "PASS" if scan == expected and table == expected else "FAIL"
        print(f"Test {test_number}: {status} | nums={arr}, i={i} | Expected: {expected}, scan: {scan}, preprocessed: {table}")

    test_number += 1
    scan = nearest_larger_scan(tie, 1)
    table = preprocess_nearest_larger(tie)[1]
    status = "PASS" if scan in (0, 2) and table in (0, 2) else "FAIL"
    print(f"Test {test_number}: {status} | tie at equal distance -> either index | scan: {scan}, preprocessed: {table}")

    # The two strategies must agree (up to ties) on every index of varied arrays.
    test_number += 1
    samples = [[4, 1, 3, 5, 6], [6, 5, 4, 3], [1, 2, 3, 4], [3, 1, 4, 1, 5, 9, 2, 6], [2, 2, 2]]
    mismatches = []
    for arr in samples:
        table = preprocess_nearest_larger(arr)
        for i in range(len(arr)):
            scan = nearest_larger_scan(arr, i)
            if scan is None or table[i] is None:
                if scan != table[i]:
                    mismatches.append((arr, i))
            elif abs(scan - i) != abs(table[i] - i) or arr[table[i]] <= arr[i]:
                mismatches.append((arr, i))
    print(f"Test {test_number}: {'PASS' if not mismatches else 'FAIL'} | scan and preprocessed table agree on every index | Mismatches: {mismatches[:3]}")

    test_number += 1
    print(f"Test {test_number}: {'PASS' if preprocess_nearest_larger([]) == [] else 'FAIL'} | empty array")


if __name__ == "__main__":
    run_tests()
