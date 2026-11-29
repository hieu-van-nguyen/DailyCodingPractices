"""
This problem was asked by Google.

Given a set of closed intervals, find the smallest set of numbers that
covers all the intervals. If there are multiple smallest sets, return
any of them.

For example, given the intervals [0, 3], [2, 6], [3, 4], [6, 9], one set
of numbers that covers all these intervals is {3, 6}

This problem was asked by Microsoft.

Let X be a set of n intervals on the real line. We say that a set of
points P "stabs" X if every interval in X contains at least one point in
P. Compute the smallest set of points that stabs X.

For example, given the intervals [(1, 4), (4, 5), (7, 9), (9, 12)], you
should return [4, 9]

(Same problem as above, so the same function solves it. Here the answer
is unique: (1, 4) and (4, 5) share only the point 4, and (7, 9) and
(9, 12) share only the point 9.)
"""


def min_cover_points(intervals):
    """
    Greedy by right endpoint. Sort intervals by end; walk through them,
    and whenever an interval isn't already covered by the last chosen
    point, choose that interval's *end*. The end is the furthest-right
    point that still covers the current interval, so it covers as many
    of the following intervals as any choice could. Intervals are closed,
    so an interval starting exactly at the last chosen point is covered.

    Returns a sorted list of points. The input is not modified. Any
    smallest set is acceptable, and this one may differ from the prompt's
    {3, 6} while having the same size.

    Time Complexity: O(n log n)
    Space Complexity: O(n)
    """
    points = []
    for start, end in sorted(intervals, key=lambda interval: interval[1]):
        if not points or start > points[-1]:
            points.append(end)
    return points


def covers(points, intervals):
    """Independent validity check: does every interval contain some point?"""
    return all(any(start <= p <= end for p in points) for start, end in intervals)


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("prompt example", [(0, 3), (2, 6), (3, 4), (6, 9)], 2),
        ("disjoint intervals need one point each", [(1, 2), (3, 4), (5, 6)], 3),
        ("nested intervals", [(1, 10), (2, 3), (4, 5)], 2),
        ("single interval", [(4, 8)], 1),
        ("empty input", [], 0),
        ("all share a common point", [(1, 5), (2, 6), (3, 7)], 1),
        ("closed intervals touching at an endpoint", [(1, 2), (2, 3)], 1),
    ]

    for i, (name, intervals, expected_size) in enumerate(test_cases, 1):
        snapshot = list(intervals)
        points = min_cover_points(intervals)
        ok = len(points) == expected_size and covers(points, intervals) and intervals == snapshot
        status = "PASS" if ok else "FAIL"
        print(f"Test {i}: {status} | {name} | Expected size: {expected_size}, Got: {points}")

    stabbing = [(1, 4), (4, 5), (7, 9), (9, 12)]
    points = min_cover_points(stabbing)
    ok = points == [4, 9] and covers(points, stabbing)
    print(f"Test {len(test_cases) + 1}: {'PASS' if ok else 'FAIL'} | stabbing prompt example | Expected: [4, 9], Got: {points}")

    import itertools
    import random
    rng = random.Random(30)
    bad = []
    for _ in range(300):
        intervals = []
        for _ in range(rng.randint(0, 6)):
            start = rng.randint(0, 8)
            intervals.append((start, start + rng.randint(0, 4)))
        candidates = range(0, 13)
        smallest = next(k for k in range(len(intervals) + 1)
                        if any(covers(combo, intervals) for combo in itertools.combinations(candidates, k)))
        if len(min_cover_points(intervals)) != smallest:
            bad.append(intervals)
    print(f"Test {len(test_cases) + 2}: {'PASS' if not bad else 'FAIL'} | 300 seeded random sets: size equals the exhaustive minimum | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
