"""
This problem was asked by Stripe.

Given a collection of intervals, find the minimum number of intervals you
need to remove to make the rest of the intervals non-overlapping.

Intervals can "touch", such as [0, 1] and [1, 2], but they won't be
considered overlapping.

For example, given the intervals (7, 9), (2, 4), (5, 8), return 1 as the
last interval can be removed and the first two won't overlap.

The intervals are not necessarily sorted in any order.
"""


def min_removals(intervals):
    """
    Classic activity selection. Keeping the maximum number of mutually
    compatible intervals is the same as removing the minimum, so sort by
    END time and greedily keep every interval that starts at or after the
    end of the last one kept. Finishing earliest leaves the most room for
    what follows. An interval starting exactly where the last one ended
    just touches it and is kept. Answer = total - kept.

    The input is not modified. Duplicates count as overlapping each other.

    Time Complexity: O(n log n)
    Space Complexity: O(n) for the sorted copy
    """
    kept = 0
    last_end = float("-inf")
    for start, end in sorted(intervals, key=lambda interval: interval[1]):
        if start >= last_end:
            kept += 1
            last_end = end
    return len(intervals) - kept


def min_removals_brute_force(intervals):
    """Independent oracle: find the largest subset (by bitmask) with no overlapping pair."""
    n = len(intervals)
    best_kept = 0
    for mask in range(1 << n):
        chosen = [intervals[i] for i in range(n) if mask >> i & 1]
        if all(a[1] <= b[0] or b[1] <= a[0]
               for i, a in enumerate(chosen) for b in chosen[i + 1:]):
            best_kept = max(best_kept, len(chosen))
    return n - best_kept


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([(7, 9), (2, 4), (5, 8)], 1),
        ([], 0),
        ([(1, 5)], 0),
        ([(0, 1), (1, 2), (2, 3)], 0),            # touching intervals are fine
        ([(1, 3), (1, 3), (1, 3)], 2),            # identical intervals
        ([(1, 10), (2, 3), (4, 5), (6, 7)], 1),   # drop the long one, keep three
        ([(1, 4), (2, 5), (3, 6)], 2),
        ([(1, 2), (2, 3), (3, 4), (1, 3)], 1),
        ([(5, 6), (1, 2), (3, 4)], 0),            # unsorted but already disjoint
    ]

    test_number = 0
    for intervals, expected in test_cases:
        test_number += 1
        result = min_removals(intervals)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {test_number}: {status} | {intervals} | Expected: {expected}, Got: {result}")

    test_number += 1
    original = [(7, 9), (2, 4), (5, 8)]
    snapshot = list(original)
    min_removals(original)
    print(f"Test {test_number}: {'PASS' if original == snapshot else 'FAIL'} | input is not modified")

    import random
    test_number += 1
    rng = random.Random(10)
    bad = []
    for _ in range(400):
        intervals = []
        for _ in range(rng.randint(0, 8)):
            start = rng.randint(0, 8)
            intervals.append((start, start + rng.randint(1, 4)))
        if min_removals(intervals) != min_removals_brute_force(intervals):
            bad.append(intervals)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 400 seeded random sets match the subset oracle | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
