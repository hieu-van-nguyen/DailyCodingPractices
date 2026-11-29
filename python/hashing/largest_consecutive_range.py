"""
This problem was asked by Airbnb.

Given an array of integers, return the largest range, inclusive, of integers that are all included in the array.

For example, given the array [9, 6, 1, 3, 8, 10, 12, 11], return (8, 12) since 8, 9, 10, 11, and 12 are all in the array
"""


def largest_range(nums):
    """
    Put the numbers in a set. A number n starts a range exactly when n - 1
    is NOT in the set; from each such start, walk upward while the next
    integer is present. Each number is visited a constant number of times
    (once as a possible start check, and at most once inside a walk,
    because walks only begin at range starts), so the whole thing is linear.
    Returns (low, high), both inclusive. Ties between ranges of equal size go to the
    smaller range start. An empty array returns None; duplicates are fine.

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    present = set(nums)
    best = None
    for start in present:
        if start - 1 in present:
            continue
        end = start
        while end + 1 in present:
            end += 1
        if best is None or end - start > best[1] - best[0] or (end - start == best[1] - best[0] and start < best[0]):
            best = (start, end)
    return best


def largest_range_by_sorting(nums):
    """Independent oracle: sort the distinct values and scan for the longest run of consecutive integers."""
    values = sorted(set(nums))
    if not values:
        return None
    best = run_start = values[0]
    best_end = values[0]
    for previous, current in zip(values, values[1:]):
        if current != previous + 1:
            run_start = current
        if current - run_start > best_end - best:
            best, best_end = run_start, current
    return (best, best_end)


# --- Test Suite ---

def run_tests():
    import random

    result = largest_range([9, 6, 1, 3, 8, 10, 12, 11])
    print(f"Test 1: {'PASS' if result == (8, 12) else 'FAIL'} | prompt example | Expected: (8, 12), Got: {result}")

    test_cases = [([], None), ([5], (5, 5)), ([1, 2, 3], (1, 3)), ([3, 2, 1], (1, 3)), ([1, 3, 5], (1, 1)), ([10, 10, 10], (10, 10)),
                  ([-3, -2, -1, 0, 1], (-3, 1)), ([100, 4, 200, 1, 3, 2], (1, 4)), ([1, 2, 10, 11], (1, 2)), ([0, 1, 5, 6, 7, 20], (5, 7))]
    test_number = 1
    for nums, expected in test_cases:
        test_number += 1
        result = largest_range(nums)
        print(f"Test {test_number}: {'PASS' if result == expected == largest_range_by_sorting(nums) else 'FAIL'} | {nums} | Expected: {expected}, Got: {result}")

    test_number += 1
    rng = random.Random(193)
    bad = []
    for _ in range(2000):
        nums = [rng.randint(-15, 15) for _ in range(rng.randint(0, 20))]
        if largest_range(nums) != largest_range_by_sorting(nums):
            bad.append(nums)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 2000 seeded random arrays (with duplicates and negatives) match the sorting method | Bad: {bad[:1]}")

    test_number += 1
    n = 300_000
    nums = list(range(0, n, 2)) + list(range(1, n, 2))
    random.Random(7).shuffle(nums)
    print(f"Test {test_number}: {'PASS' if largest_range(nums) == (0, n - 1) else 'FAIL'} | {n} shuffled numbers forming one range, in linear time")


if __name__ == "__main__":
    run_tests()
