"""
This problem was asked by Lyft.

Given a list of integers and a number K, return which contiguous elements of
the list sum to K.

For example, if the list is [1, 2, 3, 4, 5] and K is 9, then it should return
[2, 3, 4], since 2 + 3 + 4 = 9
"""


def find_contiguous_sum(arr, k):
    """
    Prefix sums with a dictionary. Let prefix[i] be the sum of the first i
    elements. The slice arr[a:b] sums to k exactly when prefix[b] - prefix[a]
    = k, i.e. when the prefix sum k smaller than the current one was seen
    earlier. Scan once, remembering the FIRST position where each prefix
    sum occurred, and at each element look up (current prefix - k). Unlike a
    shrinking sliding window, this stays correct when the list contains
    negative numbers or zeros, where "the sum is too big, so move the left
    edge" is not a valid argument.

    Returns the slice (a list) that ends earliest, and among slices ending
    at the same place the longest one; None if no non-empty contiguous
    run sums to k.

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    first_seen = {0: 0}
    total = 0
    for end, value in enumerate(arr, 1):
        total += value
        if total - k in first_seen:
            return list(arr[first_seen[total - k]:end])
        first_seen.setdefault(total, end)
    return None


def find_contiguous_sum_by_brute_force(arr, k):
    """Independent oracle: whether any non-empty slice sums to k."""
    return any(sum(arr[a:b]) == k for a in range(len(arr)) for b in range(a + 1, len(arr) + 1))


# --- Test Suite ---

def run_tests():
    import random

    test_cases = [
        ([1, 2, 3, 4, 5], 9, [2, 3, 4]),                 # prompt example
        ([10, 2, -2, -20, 10], -10, [10, 2, -2, -20]),   # negatives: this slice ends before [-20, 10] does
        ([1, 4, 20, 3, 10, 5], 33, [20, 3, 10]),
        ([1, 2, 3], 10, None),
        ([5], 5, [5]),
        ([], 0, None),
        ([0, 0], 0, [0]),                                # zeros: earliest-ending slice
        ([3, -3, 4], 4, [3, -3, 4]),                     # the longest slice ending at the same place
        ([-1, -2, -3], -5, [-2, -3]),
        ([1, -1, 1, -1], 0, [1, -1]),
    ]
    test_number = 0
    for arr, k, expected in test_cases:
        test_number += 1
        result = find_contiguous_sum(arr, k)
        valid = result is None or (sum(result) == k and len(result) > 0)
        print(f"Test {test_number}: {'PASS' if result == expected and valid else 'FAIL'} | list={arr}, K={k} | Expected: {expected}, Got: {result}")

    test_number += 1
    rng = random.Random(513)
    bad, found = [], 0
    for _ in range(3000):
        arr = [rng.randint(-6, 6) for _ in range(rng.randint(0, 12))]
        k = rng.randint(-12, 12)
        result = find_contiguous_sum(arr, k)
        exists = find_contiguous_sum_by_brute_force(arr, k)
        found += result is not None
        contiguous = result is None or any(arr[a:a + len(result)] == result for a in range(len(arr) - len(result) + 1))
        if (result is not None) != exists or (result is not None and (sum(result) != k or not result or not contiguous)):
            bad.append((arr, k))
    print(f"Test {test_number}: {'PASS' if not bad and found > 300 else 'FAIL'} | 3000 seeded random lists with negatives ({found} with an answer): found exactly when a slice sums to K, and the slice is real, contiguous and sums to K | Bad: {bad[:2]}")

    test_number += 1
    n = 200_000
    result = find_contiguous_sum(list(range(1, n + 1)), n * (n + 1) // 2)
    print(f"Test {test_number}: {'PASS' if result is not None and len(result) == n else 'FAIL'} | {n} elements in one pass")


if __name__ == "__main__":
    run_tests()
