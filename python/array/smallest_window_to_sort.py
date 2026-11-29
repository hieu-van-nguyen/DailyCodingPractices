"""
This problem was asked by WhatsApp.

Given an array of integers out of order, determine the bounds of the
smallest window that must be sorted in order for the entire array to be
sorted.

For example, given [3, 7, 5, 6, 9], you should return (1, 3)
"""


def smallest_window_to_sort(nums):
    """
    Two scans decide the window's edges.
    - Scanning left to right with a running maximum, any element smaller
      than the maximum before it is out of place; the LAST such index is
      the window's right edge (everything after it is already at least
      as large as everything before it).
    - Scanning right to left with a running minimum, any element larger
      than the minimum after it is out of place; the LAST such index
      found (the leftmost) is the window's left edge.
    Sorting exactly that window, and nothing smaller, sorts the whole
    array. Returns (start, end) as inclusive indices, or None if the array
    is already sorted (no window needed).

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    n = len(nums)
    start, end = None, None

    running_max = float("-inf")
    for i in range(n):
        if nums[i] < running_max:
            end = i
        else:
            running_max = nums[i]

    running_min = float("inf")
    for i in range(n - 1, -1, -1):
        if nums[i] > running_min:
            start = i
        else:
            running_min = nums[i]

    if end is None:
        return None
    return start, end


def smallest_window_brute_force(nums):
    """Independent oracle: the shortest slice that, once sorted, makes the whole list sorted."""
    target = sorted(nums)
    if nums == target:
        return None
    n = len(nums)
    for length in range(1, n + 1):
        for start in range(n - length + 1):
            candidate = nums[:start] + sorted(nums[start:start + length]) + nums[start + length:]
            if candidate == target:
                return start, start + length - 1


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([3, 7, 5, 6, 9], (1, 3)),
        ([1, 2, 3, 4], None),
        ([], None),
        ([5], None),
        ([4, 3, 2, 1], (0, 3)),
        ([2, 1], (0, 1)),
        ([1, 3, 2, 4], (1, 2)),
        ([1, 2, 2, 1], (1, 3)),              # duplicates: the equal 2s still have to move
        ([1, 2, 5, 3, 4, 6], (2, 4)),
        ([10, 1, 2, 3], (0, 3)),
        ([1, 2, 3, 0], (0, 3)),
        ([2, 2, 2, 2], None),
    ]

    test_number = 0
    for nums, expected in test_cases:
        test_number += 1
        snapshot = list(nums)
        result = smallest_window_to_sort(nums)
        print(f"Test {test_number}: {'PASS' if result == expected and nums == snapshot else 'FAIL'} | nums={nums} | Expected: {expected}, Got: {result}")

    import random
    test_number += 1
    rng = random.Random(76)
    bad = []
    for _ in range(600):
        nums = [rng.randint(0, 6) for _ in range(rng.randint(0, 9))]
        if smallest_window_to_sort(nums) != smallest_window_brute_force(nums):
            bad.append(nums)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 600 seeded random arrays (with duplicates) match the shortest-window brute force | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
