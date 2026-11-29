"""
This problem was asked by Facebook.

Write a function that rotates a list by k elements. For example,
[1, 2, 3, 4, 5, 6] rotated by two becomes [3, 4, 5, 6, 1, 2].

Try solving this without creating a copy of the list. How many swap or
move operations do you need?
"""


def rotate_left_count_swaps(nums, k):
    """
    Three-reversal rotation, entirely in place. To rotate left by k:
    reverse the first k elements, reverse the remaining n - k, then
    reverse the whole list. Each reversal is done with pairwise swaps.

    Answer to "how many swaps": floor(k/2) + floor((n-k)/2) + floor(n/2),
    which never exceeds n. (The juggling/cycle-leader method needs
    exactly n element moves, the theoretical minimum since every element
    must move, but is trickier to get right.)

    k is reduced modulo n, so k > n wraps around and a negative k rotates
    right. Returns the number of swaps performed.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    n = len(nums)
    if n == 0:
        return 0
    k %= n
    if k == 0:
        return 0

    swaps = 0
    for lo, hi in ((0, k - 1), (k, n - 1), (0, n - 1)):
        while lo < hi:
            nums[lo], nums[hi] = nums[hi], nums[lo]
            lo += 1
            hi -= 1
            swaps += 1
    return swaps


def rotate_left(nums, k):
    """Rotates `nums` left by k in place and returns the same list object."""
    rotate_left_count_swaps(nums, k)
    return nums


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([1, 2, 3, 4, 5, 6], 2, [3, 4, 5, 6, 1, 2]),
        ([1, 2, 3, 4, 5, 6], 0, [1, 2, 3, 4, 5, 6]),
        ([1, 2, 3, 4, 5, 6], 6, [1, 2, 3, 4, 5, 6]),     # full turn
        ([1, 2, 3, 4, 5, 6], 8, [3, 4, 5, 6, 1, 2]),     # k > n wraps
        ([], 3, []),
        ([7], 5, [7]),
        ([1, 2, 3], -1, [3, 1, 2]),                      # negative k rotates right
    ]

    test_number = 0
    for nums, k, expected in test_cases:
        test_number += 1
        original = nums
        result = rotate_left(nums, k)
        ok = result == expected and result is original
        status = "PASS" if ok else "FAIL"
        print(f"Test {test_number}: {status} | rotate_left(k={k}) | Expected: {expected}, Got: {result}, same list object: {result is original}")

    # Swap counts: n=6,k=2 -> 1 + 2 + 3 = 6;  n=7,k=3 -> 1 + 2 + 3 = 6.
    for nums, k, expected_swaps in (([1, 2, 3, 4, 5, 6], 2, 6), ([1, 2, 3, 4, 5, 6, 7], 3, 6)):
        test_number += 1
        swaps = rotate_left_count_swaps(nums, k)
        status = "PASS" if swaps == expected_swaps else "FAIL"
        print(f"Test {test_number}: {status} | swaps for n={len(nums)}, k={k} | Expected: {expected_swaps}, Got: {swaps}")


if __name__ == "__main__":
    run_tests()
