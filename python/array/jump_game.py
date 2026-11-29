"""
This problem was asked by Pinterest.

Given an integer list where each number represents the number of hops
you can make, determine whether you can reach to the last index starting
at index 0.

For example, [2, 0, 1, 0] returns True while [1, 1, 0, 1] returns False

This problem was asked by Google.

You are given an array of nonnegative integers. Let's say you start at
the beginning of the array and are trying to advance to the end. You can
advance at most, the number of steps that you're currently on. Determine
whether you can get to the end of the array.

For example, given the array [1, 3, 1, 2, 0, 1], we can go from indices
0 -> 1 -> 3 -> 5, so return true.

Given the array [1, 2, 1, 0, 0], we can't reach the end, so return false
(Same problem; "at most" is covered because the greedy tracks the
farthest reachable index, and any shorter hop lands on a smaller index
already counted.)
"""


def can_reach_end(nums):
    """
    Greedy: track `farthest`, the furthest index reachable from any index
    visited so far. If the scan ever arrives at an index beyond
    `farthest`, that index is unreachable (everything before it ran out
    of hops), so the end is unreachable too. Reaching or passing the
    last index means success.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    if len(nums) <= 1:
        return True

    last = len(nums) - 1
    farthest = 0
    for i, hops in enumerate(nums):
        if i > farthest:
            return False
        farthest = max(farthest, i + hops)
        if farthest >= last:
            return True
    return False


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([2, 0, 1, 0], True),
        ([1, 1, 0, 1], False),
        ([0], True),                # already at the last index
        ([], True),
        ([3, 2, 1, 0, 4], False),   # every path stalls at the 0
        ([2, 3, 1, 1, 4], True),
        ([1, 0], True),
        ([0, 1], False),            # stuck at index 0
        ([1, 3, 1, 2, 0, 1], True),     # 0 -> 1 -> 3 -> 5
        ([1, 2, 1, 0, 0], False),
    ]

    for i, (nums, expected) in enumerate(test_cases, 1):
        result = can_reach_end(nums)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | nums={nums} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
