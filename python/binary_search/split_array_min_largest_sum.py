"""
This problem was asked by Etsy.

Given an array of numbers N and an integer k, your task is to split N into
k partitions such that the maximum sum of any partition is minimized.
Return this sum.

For example, given N = [5, 1, 2, 7, 3, 4] and k = 3, you should return 8,
since the optimal partition is [5, 1, 2], [7], [3, 4]
"""


def min_largest_partition_sum(nums, k):
    """
    Binary search on the answer. The partitions are contiguous pieces of
    the array in order (as in the prompt's example) and every piece is
    non-empty. For a candidate limit L, a greedy scan can tell whether the
    array fits into at most k pieces each summing to at most L: start a
    new piece only when the next number would push the current one past
    L. Feasibility only improves as L grows, so binary search the smallest
    feasible L between max(nums) (a piece must hold the biggest number)
    and sum(nums) (one piece holds everything). Using exactly k pieces is
    always possible whenever at most k are needed and k <= len(nums),
    because a piece can be split without raising the maximum.

    Numbers must be non-negative integers; k must satisfy 1 <= k <=
    len(nums). Otherwise ValueError is raised.

    Time Complexity: O(n log(sum))
    Space Complexity: O(1)
    """
    if k < 1 or k > len(nums):
        raise ValueError("k must be between 1 and the length of the array")
    if any(x < 0 for x in nums):
        raise ValueError("numbers must be non-negative")

    def pieces_needed(limit):
        pieces, current = 1, 0
        for x in nums:
            if current + x > limit:
                pieces += 1
                current = x
            else:
                current += x
        return pieces

    low, high = max(nums), sum(nums)
    while low < high:
        mid = (low + high) // 2
        if pieces_needed(mid) <= k:
            high = mid
        else:
            low = mid + 1
    return low


def min_largest_partition_sum_dp(nums, k):
    """Independent oracle: best[j][i] = smallest possible maximum when the first i numbers form j pieces."""
    n = len(nums)
    prefix = [0]
    for x in nums:
        prefix.append(prefix[-1] + x)

    infinity = float("inf")
    best = [[infinity] * (n + 1) for _ in range(k + 1)]
    best[0][0] = 0
    for j in range(1, k + 1):
        for i in range(j, n + 1):
            for cut in range(j - 1, i):
                best[j][i] = min(best[j][i], max(best[j - 1][cut], prefix[i] - prefix[cut]))
    return best[k][n]


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([5, 1, 2, 7, 3, 4], 3, 8),
        ([7, 2, 5, 10, 8], 2, 18),
        ([1, 2, 3, 4, 5], 1, 15),            # one piece: the total
        ([1, 2, 3, 4, 5], 5, 5),             # one number per piece: the maximum
        ([1], 1, 1),
        ([0, 0, 0], 2, 0),
        ([10, 10, 10, 10], 2, 20),
        ([1, 4, 4], 3, 4),
        ([2, 3, 1, 2, 4, 3], 3, 6),
    ]

    test_number = 0
    for nums, k, expected in test_cases:
        test_number += 1
        result = min_largest_partition_sum(nums, k)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | N={nums}, k={k} | Expected: {expected}, Got: {result}")

    import random
    test_number += 1
    rng = random.Random(63)
    bad = []
    for _ in range(400):
        nums = [rng.randint(0, 15) for _ in range(rng.randint(1, 9))]
        k = rng.randint(1, len(nums))
        if min_largest_partition_sum(nums, k) != min_largest_partition_sum_dp(nums, k):
            bad.append((nums, k))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 400 seeded random cases match the O(n^2 k) DP | Bad: {bad[:2]}")

    for bad_nums, bad_k in (([1, 2], 0), ([1, 2], 3), ([1, -2, 3], 2)):
        test_number += 1
        try:
            min_largest_partition_sum(bad_nums, bad_k)
            print(f"Test {test_number}: FAIL | N={bad_nums}, k={bad_k} | Expected: ValueError")
        except ValueError:
            print(f"Test {test_number}: PASS | N={bad_nums}, k={bad_k} raises ValueError")


if __name__ == "__main__":
    run_tests()
