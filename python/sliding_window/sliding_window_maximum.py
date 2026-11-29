"""
This problem was asked by Google.

Given an array of integers and a number k, where 1 <= k <= length of the
array, compute the maximum values of each subarray of length k.

For example, given array = [10, 5, 2, 7, 8, 7] and k = 3, we should get:
[10, 7, 8, 8], since:

10 = max(10, 5, 2)
7 = max(5, 2, 7)
8 = max(2, 7, 8)
8 = max(7, 8, 7)

Do this in O(n) time and O(k) space. You can modify the input array
in-place and you do not need to store the results. You can simply print
them out as you compute them.
"""

from collections import deque


def sliding_window_maximum(nums, k):
    """
    Monotonic decreasing deque of indices: before adding the current index,
    pop from the back any indices whose values are <= the current value
    (they can never be the max again while the current value is in the
    window). Pop from the front any index that has fallen out of the
    window. The front of the deque is always the max for the current
    window.

    Time Complexity: O(n) - each index is pushed and popped at most once
    Space Complexity: O(k) working space (the deque holds at most k
    indices); the returned result list is O(n-k+1) and not counted toward
    the problem's O(k) bound
    """
    if not nums or k <= 0:
        return []

    window = deque()  # stores indices, values in decreasing order
    result = []

    for i, num in enumerate(nums):
        while window and nums[window[-1]] <= num:
            window.pop()
        window.append(i)

        if window[0] <= i - k:
            window.popleft()

        if i >= k - 1:
            result.append(nums[window[0]])

    return result


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([10, 5, 2, 7, 8, 7], 3, [10, 7, 8, 8]),
        ([1, 2, 3, 4, 5], 1, [1, 2, 3, 4, 5]),
        ([5, 4, 3, 2, 1], 5, [5]),
        ([9], 1, [9]),
        ([4, 4, 4, 4], 2, [4, 4, 4]),
        ([1, 3, -1, -3, 5, 3, 6, 7], 3, [3, 3, 5, 5, 6, 7]),
    ]

    for i, (nums, k, expected) in enumerate(test_cases, 1):
        result = sliding_window_maximum(list(nums), k)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | Input: {nums}, k={k} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
