"""
This problem was asked by Amazon.

Given an array and a number k that's smaller than the length of the
array, rotate the array to the right k elements in-place
"""


def rotate_right(nums, k):
    """
    Three reversals, entirely in place: reverse the whole array, then
    reverse the first k elements and the remaining n - k. For
    [1, 2, 3, 4, 5] and k = 2: [5, 4, 3, 2, 1] -> [4, 5, 3, 2, 1] ->
    [4, 5, 1, 2, 3].

    The same list object is modified and returned. Though the prompt
    promises k < n, k is reduced modulo n so any integer works (a
    negative k rotates left); an empty list is returned unchanged.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    n = len(nums)
    if n == 0:
        return nums
    k %= n

    _reverse(nums, 0, n - 1)
    _reverse(nums, 0, k - 1)
    _reverse(nums, k, n - 1)
    return nums


def _reverse(nums, left, right):
    while left < right:
        nums[left], nums[right] = nums[right], nums[left]
        left += 1
        right -= 1


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([1, 2, 3, 4, 5], 2, [4, 5, 1, 2, 3]),
        ([1, 2, 3, 4, 5, 6], 1, [6, 1, 2, 3, 4, 5]),
        ([1, 2, 3, 4, 5], 0, [1, 2, 3, 4, 5]),
        ([1, 2, 3, 4, 5], 4, [2, 3, 4, 5, 1]),
        ([1, 2, 3, 4, 5], 5, [1, 2, 3, 4, 5]),      # a full turn
        ([1, 2, 3, 4, 5], 7, [4, 5, 1, 2, 3]),      # wraps past the length
        ([1, 2, 3, 4, 5], -1, [2, 3, 4, 5, 1]),     # negative rotates left
        ([1], 3, [1]),
        ([], 2, []),
        (["a", "b", "c"], 1, ["c", "a", "b"]),
    ]

    test_number = 0
    for nums, k, expected in test_cases:
        test_number += 1
        original = nums
        result = rotate_right(nums, k)
        ok = result == expected and result is original
        print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | k={k}, expected {expected} in place | Got: {result}")

    import random
    test_number += 1
    rng = random.Random(23)
    bad = []
    for _ in range(300):
        nums = [rng.randint(0, 9) for _ in range(rng.randint(1, 10))]
        k = rng.randint(0, len(nums) - 1)
        expected = nums[len(nums) - k:] + nums[:len(nums) - k]       # slicing oracle
        working = list(nums)
        if rotate_right(working, k) != expected:
            bad.append((nums, k))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 300 seeded random arrays match the slicing oracle | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
