"""
This problem was asked by Google.

Given an array of elements, return the length of the longest subarray
where all its elements are distinct.

For example, given the array [5, 1, 3, 5, 2, 3, 4, 1], return 5 as the
longest subarray of distinct elements is [5, 2, 3, 4, 1]
"""


def longest_distinct_subarray(nums):
    """
    Sliding window [left, right] that always holds distinct elements.
    `last_seen` maps each value to the index where it most recently
    appeared. When nums[right] was seen at an index inside the current
    window, jump `left` just past that earlier occurrence; the window is
    distinct again without ever moving `left` backwards.

    Time Complexity: O(n)
    Space Complexity: O(k), k = distinct values
    """
    last_seen = {}
    left = best = 0
    for right, value in enumerate(nums):
        if value in last_seen and last_seen[value] >= left:
            left = last_seen[value] + 1
        last_seen[value] = right
        best = max(best, right - left + 1)
    return best


def longest_distinct_subarray_brute_force(nums):
    """Independent oracle: try every start and extend while elements stay distinct."""
    best = 0
    for start in range(len(nums)):
        seen = set()
        for value in nums[start:]:
            if value in seen:
                break
            seen.add(value)
        best = max(best, len(seen))
    return best


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([5, 1, 3, 5, 2, 3, 4, 1], 5),
        ([], 0),
        ([7], 1),
        ([1, 1, 1, 1], 1),
        ([1, 2, 3, 4], 4),                  # already all distinct
        ([1, 2, 1, 3, 4, 2, 3], 4),         # [1, 3, 4, 2]
        ([2, 1, 2, 1, 2], 2),
        ([1, 2, 3, 1, 2, 3], 3),
        (["a", "b", "a", "c"], 3),          # not limited to numbers
    ]

    test_number = 0
    for nums, expected in test_cases:
        test_number += 1
        result = longest_distinct_subarray(nums)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {test_number}: {status} | nums={nums} | Expected: {expected}, Got: {result}")

    import random
    test_number += 1
    rng = random.Random(9)
    bad = []
    for _ in range(500):
        nums = [rng.randint(0, 5) for _ in range(rng.randint(0, 14))]
        if longest_distinct_subarray(nums) != longest_distinct_subarray_brute_force(nums):
            bad.append(nums)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 500 seeded random arrays match the oracle | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
