"""
This problem was asked by Yelp.

You are given an array of integers, where each element represents the
maximum number of steps that can be jumped going forward from that
element. Write a function to return the minimum number of jumps you must
take in order to get from the start to the end of the array.

For example, given [6, 2, 4, 0, 5, 1, 1, 4, 2, 9], you should return 2,
as the optimal solution involves jumping from 6 to 5, and then from 5 to 9
"""


def min_jumps(nums):
    """
    Greedy, a breadth-first search in disguise. The indices reachable in
    exactly j jumps form a contiguous range. Scan once while tracking
    `current_end`, the last index reachable with the jumps used so far,
    and `farthest`, the furthest index reachable with one more jump from
    anything seen. On arriving at current_end (and not yet at the last
    index) one more jump is unavoidable, and the new range ends at
    `farthest`. If the scan reaches an index beyond what any earlier index
    could reach, the end is unreachable.

    Returns None when the last index cannot be reached. Arrays of length
    0 or 1 need 0 jumps.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    last = len(nums) - 1
    if last <= 0:
        return 0

    jumps = current_end = farthest = 0
    for i, steps in enumerate(nums):
        if i > farthest:
            return None
        farthest = max(farthest, i + steps)
        if i == current_end and i < last:
            jumps += 1
            current_end = farthest
            if current_end >= last:
                return jumps
    return jumps if current_end >= last else None


def min_jumps_dp(nums):
    """Independent oracle: dp[i] = fewest jumps to reach index i, relaxing every earlier index."""
    n = len(nums)
    if n <= 1:
        return 0
    best = [float("inf")] * n
    best[0] = 0
    for i in range(n):
        if best[i] == float("inf"):
            continue
        for j in range(i + 1, min(n, i + nums[i] + 1)):
            best[j] = min(best[j], best[i] + 1)
    return None if best[-1] == float("inf") else best[-1]


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([6, 2, 4, 0, 5, 1, 1, 4, 2, 9], 2),
        ([], 0),
        ([0], 0),
        ([5], 0),
        ([1, 1, 1, 1], 3),
        ([2, 3, 1, 1, 4], 2),
        ([0, 1], None),                      # stuck at the start
        ([1, 0, 1], None),                   # blocked by a zero
        ([3, 2, 1, 0, 4], None),
        ([10, 0, 0, 0, 0], 1),               # one big jump
        ([1, 2, 3, 4, 5], 3),
    ]

    test_number = 0
    for nums, expected in test_cases:
        test_number += 1
        result = min_jumps(nums)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | nums={nums} | Expected: {expected}, Got: {result}")

    import random
    test_number += 1
    rng = random.Random(64)
    bad, reachable = [], set()
    for _ in range(600):
        nums = [rng.randint(0, 4) for _ in range(rng.randint(0, 12))]
        result = min_jumps(nums)
        reachable.add(result is None)
        if result != min_jumps_dp(nums):
            bad.append(nums)
    ok = not bad and reachable == {True, False}
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | 600 seeded random arrays match the O(n^2) DP (reachable and unreachable both occur) | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
