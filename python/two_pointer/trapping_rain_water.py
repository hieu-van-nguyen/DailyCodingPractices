"""
This problem was asked by Facebook.

You are given an array of non-negative integers that represents a
two-dimensional elevation map where each element is unit-width wall and
the integer is the height. Suppose it will rain and all spots between two
walls get filled up.

Compute how many units of water remain trapped on the map in O(N) time
and O(1) space.

For example, given the input [2, 1, 2], we can hold 1 unit of water in
the middle.

Given the input [3, 0, 1, 3, 0, 5], we can hold 3 units in the first
index, 2 in the second, and 3 in the fourth index (we cannot hold 5 since
it would run off to the left), so we can trap 8 units of water.
"""


def trap(heights):
    """
    Two pointers closing in from both ends, tracking the highest wall seen
    so far on each side. The water level above any position is bounded by
    the shorter of (tallest wall to its left, tallest wall to its right),
    so whichever side currently has the shorter running max is the side
    we can safely resolve next: that position's trapped water is exactly
    that running max minus its own height (or zero). This avoids the
    O(n) extra space that precomputed left-max/right-max arrays would use.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    if not heights:
        return 0

    left, right = 0, len(heights) - 1
    left_max, right_max = heights[left], heights[right]
    trapped = 0

    while left < right:
        if left_max <= right_max:
            left += 1
            left_max = max(left_max, heights[left])
            trapped += left_max - heights[left]
        else:
            right -= 1
            right_max = max(right_max, heights[right])
            trapped += right_max - heights[right]

    return trapped


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([2, 1, 2], 1),
        ([3, 0, 1, 3, 0, 5], 8),
        ([], 0),
        ([5], 0),
        ([5, 4, 3, 2, 1], 0),                 # strictly decreasing, nothing trapped
        ([1, 2, 3, 4, 5], 0),                 # strictly increasing, nothing trapped
        ([0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1], 6),  # classic LeetCode example
    ]

    for i, (heights, expected) in enumerate(test_cases, 1):
        result = trap(heights)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | Input: {heights} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
