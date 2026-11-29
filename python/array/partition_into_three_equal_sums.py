"""
This problem was asked by Facebook.

Given a list of strictly positive integers, partition the list into 3 contiguous partitions which each sum up to the same value. If not possible, return null.

For example, given the following list:

```python
[3, 5, 8, 0, 8]
```

Return the following 3 partitions:

```python
[[3, 5],
 [8, 0],
 [8]]
```

Which each add up to 8.
"""


def partition_in_three(nums):
    """
    One third of the total, T, must be a whole number, and the first
    partition ends where the running (prefix) sum reaches T and the second
    where it reaches 2T; the rest then sums to T automatically. Scan once,
    recording the LAST index at which the prefix sum equals T and the last one
    at which it equals 2T. Taking the last cut points keeps any zeros with the
    partition before them, which is how the prompt's answer is laid out
    ([8, 0] rather than [8] and [0, 8]). With a positive total the prefix
    sums never decrease, so the first cut always lies before the second, and
    because the grand total 3T exceeds 2T there is always something left for
    the third partition.

    The prompt says "strictly positive" but its own example contains a 0, so
    non-negative integers are accepted (negative numbers raise ValueError).
    When the whole list sums to zero (all zeros) any three non-empty parts
    work; the first two elements and the rest are returned, if there are
    at least three elements. Otherwise returns None (including lists shorter
    than three, where three non-empty partitions cannot exist).

    Time Complexity: O(n)
    Space Complexity: O(n) for the returned slices
    """
    if any(isinstance(x, bool) or not isinstance(x, int) or x < 0 for x in nums):
        raise ValueError("nums must be non-negative integers")
    n = len(nums)
    total = sum(nums)
    if n < 3 or total % 3:
        return None
    target = total // 3
    if target == 0:
        return [[nums[0]], [nums[1]], list(nums[2:])]
    first_cut = second_cut = None
    running = 0
    for index, value in enumerate(nums):
        running += value
        if running == target:
            first_cut = index
        elif running == 2 * target:
            second_cut = index
    if first_cut is None or second_cut is None:
        return None
    return [list(nums[:first_cut + 1]), list(nums[first_cut + 1:second_cut + 1]), list(nums[second_cut + 1:])]


def can_partition_by_brute_force(nums):
    """Independent oracle: try every pair of cut points."""
    n = len(nums)
    return any(sum(nums[:i]) == sum(nums[i:j]) == sum(nums[j:]) for i in range(1, n) for j in range(i + 1, n))


# --- Test Suite ---

def run_tests():
    import random

    result = partition_in_three([3, 5, 8, 0, 8])
    print(f"Test 1: {'PASS' if result == [[3, 5], [8, 0], [8]] else 'FAIL'} | prompt example | Got: {result}")

    test_cases = [
        ([1, 1, 1], [[1], [1], [1]]), ([1, 2, 3], None), ([2, 2, 2, 2], None), ([], None), ([9], None), ([3, 3], None),
        ([1, 2, 1, 2, 1, 2], [[1, 2], [1, 2], [1, 2]]), ([6, 3, 4, 5], None), ([6, 3, 3, 6], [[6], [3, 3], [6]]), ([4, 4, 4], [[4], [4], [4]]), ([1, 1, 2, 0, 2], [[1, 1], [2, 0], [2]]),
        ([0, 0, 0], [[0], [0], [0]]), ([0, 0, 0, 0, 0], [[0], [0], [0, 0, 0]]), ([0, 5, 0, 5, 0, 5, 0], [[0, 5, 0], [5, 0], [5, 0]]),
        ([5, 5, 5, 5, 5, 5, 5, 5, 5], [[5, 5, 5], [5, 5, 5], [5, 5, 5]]),
    ]
    test_number = 1
    for nums, expected in test_cases:
        test_number += 1
        result = partition_in_three(nums)
        valid = result is None or (len(result) == 3 and all(result) and sum(result[0]) == sum(result[1]) == sum(result[2]) and result[0] + result[1] + result[2] == nums)
        print(f"Test {test_number}: {'PASS' if result == expected and valid and (result is not None) == can_partition_by_brute_force(nums) else 'FAIL'} | {nums} | Expected: {expected}, Got: {result}")

    test_number += 1
    errors = []
    for bad in ([1, -1, 2], [1.5, 1, 1], [True, 1, 1], ["1", 1, 1]):
        try:
            partition_in_three(bad)
            errors.append(bad)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | negative or non-integer values raise ValueError | Accepted: {errors}")

    test_number += 1
    rng = random.Random(198)
    bad, found = [], 0
    for _ in range(3000):
        nums = [rng.randint(0, 4) for _ in range(rng.randint(0, 11))]
        result = partition_in_three(nums)
        found += result is not None
        valid = result is None or (len(result) == 3 and all(result) and sum(result[0]) == sum(result[1]) == sum(result[2]) and result[0] + result[1] + result[2] == nums)
        if not valid or (result is not None) != can_partition_by_brute_force(nums):
            bad.append(nums)
    print(f"Test {test_number}: {'PASS' if not bad and found > 100 else 'FAIL'} | 3000 seeded random lists with zeros ({found} partitionable): possible/impossible matches brute force over all cut pairs and each answer is three non-empty contiguous equal-sum parts | Bad: {bad[:2]}")

    test_number += 1
    nums = [1, 2] * 150_000
    result = partition_in_three(nums)
    print(f"Test {test_number}: {'PASS' if result is not None and len(result[0]) == len(result[1]) == len(result[2]) == 100_000 else 'FAIL'} | 300000 numbers in one pass")


if __name__ == "__main__":
    run_tests()
