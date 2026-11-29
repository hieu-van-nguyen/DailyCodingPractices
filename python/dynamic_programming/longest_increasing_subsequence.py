"""
This problem was asked by Microsoft.

Given an array of numbers, find the length of the longest increasing
subsequence in the array. The subsequence does not necessarily have to
be contiguous.

For example, given the array [0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3,
11, 7, 15], the longest increasing subsequence has length 6: it is
0, 2, 6, 9, 11, 15.

This problem was asked by Facebook.

Describe an algorithm to compute the longest increasing subsequence of an array of numbers in O(n log n) time.
"""

import bisect


def longest_increasing_subsequence(nums):
    """
    Patience-sorting approach: maintain `tails`, where tails[k] is the
    smallest possible tail value of any increasing subsequence of length
    k + 1 found so far. For each new number, binary search for the first
    tail >= num and overwrite it (extending that subsequence length's
    best tail downward, which keeps future extensions easier); if num is
    larger than every tail, it extends the longest subsequence found so
    far by one. The final length of `tails` is the answer.

    Time Complexity: O(n log n)
    Space Complexity: O(n)
    """
    tails = []
    for num in nums:
        index = bisect.bisect_left(tails, num)
        if index == len(tails):
            tails.append(num)
        else:
            tails[index] = num
    return len(tails)


def longest_increasing_subsequence_items(nums):
    """
    The O(n log n) algorithm above, extended to return an actual longest
    strictly increasing subsequence rather than only its length. Besides
    `tails` (the smallest tail value for each length) it keeps
      tail_index[k]: the position in nums of the element currently ending the best subsequence of length k + 1;
      previous[i]:   the position of the element just before nums[i] in the best subsequence ending at i.
    Each number is placed by binary search (bisect_left, which makes the
    subsequence strictly increasing); its predecessor is the tail of the
    next shorter length. Following the previous links back from the
    last tail yields the subsequence.

    Time Complexity: O(n log n)
    Space Complexity: O(n)
    """
    tails, tail_index, previous = [], [], [None] * len(nums)
    for i, num in enumerate(nums):
        k = bisect.bisect_left(tails, num)
        if k == len(tails):
            tails.append(num)
            tail_index.append(i)
        else:
            tails[k] = num
            tail_index[k] = i
        previous[i] = tail_index[k - 1] if k > 0 else None
    result, i = [], tail_index[-1] if tail_index else None
    while i is not None:
        result.append(nums[i])
        i = previous[i]
    return result[::-1]


def longest_increasing_subsequence_quadratic(nums):
    """Independent oracle: the O(n^2) dynamic programme (length of the best subsequence ending at each position)."""
    best = [1] * len(nums)
    for i in range(len(nums)):
        for j in range(i):
            if nums[j] < nums[i]:
                best[i] = max(best[i], best[j] + 1)
    return max(best, default=0)


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15], 6),
        ([], 0),
        ([5], 1),
        ([5, 4, 3, 2, 1], 1),           # strictly decreasing
        ([1, 2, 3, 4, 5], 5),           # strictly increasing
        ([10, 9, 2, 5, 3, 7, 101, 18], 4),  # classic example -> [2,3,7,101] or [2,3,7,18]
    ]

    for i, (nums, expected) in enumerate(test_cases, 1):
        result = longest_increasing_subsequence(nums)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | nums={nums} | Expected: {expected}, Got: {result}")

    # --- second prompt: the O(n log n) algorithm, with the subsequence itself ---
    import random

    def strictly_increasing(items):
        return all(a < b for a, b in zip(items, items[1:]))

    def is_subsequence(items, nums):
        iterator = iter(nums)
        return all(x in iterator for x in items)

    sequence = [0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15]
    items = longest_increasing_subsequence_items(sequence)
    ok = len(items) == 6 and strictly_increasing(items) and is_subsequence(items, sequence)
    print(f"Test 7: {'PASS' if ok else 'FAIL'} | second prompt: an actual longest increasing subsequence (length 6) is returned in O(n log n) | Got: {items}")

    ok = longest_increasing_subsequence_items([]) == [] and longest_increasing_subsequence_items([7]) == [7] and longest_increasing_subsequence_items([3, 2, 1]) in ([3], [2], [1]) \
        and longest_increasing_subsequence_items([2, 2, 2]) == [2] and longest_increasing_subsequence_items([1, 2, 3]) == [1, 2, 3]
    print(f"Test 8: {'PASS' if ok else 'FAIL'} | empty, single, decreasing, equal and increasing inputs (strictly increasing, so equal values do not chain)")

    rng = random.Random(364)
    bad = []
    for _ in range(2000):
        nums = [rng.randint(-8, 8) for _ in range(rng.randint(0, 14))]
        items = longest_increasing_subsequence_items(nums)
        expected = longest_increasing_subsequence_quadratic(nums)
        if len(items) != expected or len(items) != longest_increasing_subsequence(nums) or not strictly_increasing(items) or not is_subsequence(items, nums):
            bad.append(nums)
    print(f"Test 9: {'PASS' if not bad else 'FAIL'} | 2000 seeded random arrays: the subsequence is strictly increasing, really occurs in the array, and has the optimal length from the O(n^2) oracle | Bad: {bad[:1]}")

    nums = [(i * 7919) % 100_003 for i in range(200_000)]
    items = longest_increasing_subsequence_items(nums)
    print(f"Test 10: {'PASS' if len(items) == longest_increasing_subsequence(nums) and strictly_increasing(items) and is_subsequence(items, nums) else 'FAIL'} | 200000 elements in O(n log n) | Length {len(items)}")


if __name__ == "__main__":
    run_tests()
