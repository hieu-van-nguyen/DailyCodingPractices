"""
This problem was asked by LinkedIn.

Given a list of points, a central point, and an integer k, find the
nearest k points from the central point.

For example, given the list of points [(0, 0), (5, 4), (3, 1)], the
central point (1, 2), and k = 2, return [(0, 0), (3, 1)].
"""

import heapq


def k_nearest(points, center, k):
    """
    Squared Euclidean distance orders points identically to true
    distance, so no square roots are needed. `heapq.nsmallest` keeps a
    bounded heap of size k while scanning, which is faster than a full
    sort when k is much smaller than n.

    Tie rule: points at equal distance are ordered by their position in
    the input (the sort is stable and the index is part of the key), so
    the result is deterministic. Results come back nearest first. If
    k >= len(points) all points are returned; k <= 0 returns [].

    Time Complexity: O(n log k)
    Space Complexity: O(k)
    """
    if k <= 0:
        return []

    cx, cy = center
    keyed = ((((x - cx) ** 2 + (y - cy) ** 2), index, (x, y)) for index, (x, y) in enumerate(points))
    return [point for _, _, point in heapq.nsmallest(k, keyed)]


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([(0, 0), (5, 4), (3, 1)], (1, 2), 2, [(0, 0), (3, 1)]),
        ([(0, 0), (5, 4), (3, 1)], (1, 2), 1, [(0, 0)]),
        ([(0, 0), (5, 4), (3, 1)], (1, 2), 3, [(0, 0), (3, 1), (5, 4)]),
        ([(0, 0), (5, 4), (3, 1)], (1, 2), 10, [(0, 0), (3, 1), (5, 4)]),   # k larger than n
        ([(0, 0), (5, 4), (3, 1)], (1, 2), 0, []),
        ([], (0, 0), 3, []),
        # Ties: (1, 0) and (0, 1) and (-1, 0) are all distance 1 from the
        # origin; the tie rule keeps input order.
        ([(1, 0), (0, 1), (-1, 0), (5, 5)], (0, 0), 2, [(1, 0), (0, 1)]),
        ([(0, 0), (0, 0), (9, 9)], (0, 0), 2, [(0, 0), (0, 0)]),            # duplicate points
        ([(-3, -4), (3, 4), (1, 1)], (0, 0), 1, [(1, 1)]),                  # negative coordinates
    ]

    for i, (points, center, k, expected) in enumerate(test_cases, 1):
        snapshot = list(points)
        result = k_nearest(points, center, k)
        ok = result == expected and points == snapshot
        status = "PASS" if ok else "FAIL"
        print(f"Test {i}: {status} | center={center}, k={k}, points={points} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
