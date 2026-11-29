"""
This problem was asked by Facebook.

Suppose you are given two lists of n points, one list p1, p2, ..., pn on
the line y = 0 and the other list q1, q2, ..., qn on the line y = 1.
Imagine a set of n line segments connecting each point pi to qi. Write an
algorithm to determine how many pairs of the line segments intersect.
"""


def count_intersections(p, q):
    """
    Segments i and j cross exactly when their endpoints are in opposite
    order on the two lines: (p[i] - p[j]) * (q[i] - q[j]) < 0. Sort the
    segments by their bottom point p; then a crossing pair is precisely
    a pair whose top points q appear out of order, i.e. an inversion in
    the resulting q sequence. Count inversions with merge sort (the same
    technique as `count_inversions.py` in this folder).

    Segments that share an endpoint (equal p or equal q) touch at that
    point; this is not counted as a crossing. Ties in p are sorted by q
    so they never register as inversions, and the inversion count is
    strict, so equal q's are not inversions either.

    Raises ValueError if the lists have different lengths.

    Time Complexity: O(n log n)
    Space Complexity: O(n)
    """
    if len(p) != len(q):
        raise ValueError("p and q must have the same length")

    tops = [top for _, top in sorted(zip(p, q))]
    return _sort_and_count(tops)[1]


def _sort_and_count(values):
    if len(values) <= 1:
        return values, 0

    mid = len(values) // 2
    left, left_count = _sort_and_count(values[:mid])
    right, right_count = _sort_and_count(values[mid:])

    merged, crossings = [], left_count + right_count
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            merged.append(left[i])
            i += 1
        else:
            merged.append(right[j])
            crossings += len(left) - i         # right[j] is below every remaining left value
            j += 1
    merged.extend(left[i:])
    merged.extend(right[j:])
    return merged, crossings


def count_intersections_brute_force(p, q):
    """Independent oracle: test every pair of segments with the opposite-order condition."""
    n = len(p)
    return sum(1 for i in range(n) for j in range(i + 1, n)
               if (p[i] - p[j]) * (q[i] - q[j]) < 0)


# --- Test Suite ---

def run_tests():
    # p = 1, 2, 3 and q = 3, 2, 1: every pair crosses (an X pattern and a third segment).
    result = count_intersections([1, 2, 3], [3, 2, 1])
    print(f"Test 1: {'PASS' if result == 3 else 'FAIL'} | fully reversed, all 3 pairs cross | Expected: 3, Got: {result}")

    result = count_intersections([1, 2, 3], [1, 2, 3])
    print(f"Test 2: {'PASS' if result == 0 else 'FAIL'} | parallel segments | Expected: 0, Got: {result}")

    result = count_intersections([1, 2], [2, 1])
    print(f"Test 3: {'PASS' if result == 1 else 'FAIL'} | a single X | Expected: 1, Got: {result}")

    # Unsorted p: segments are (3 -> 1), (1 -> 2), (2 -> 3).
    # Pairs: (3,1)&(1,2) cross, (3,1)&(2,3) cross, (1,2)&(2,3) don't.
    result = count_intersections([3, 1, 2], [1, 2, 3])
    print(f"Test 4: {'PASS' if result == 2 else 'FAIL'} | unsorted bottom points | Expected: 2, Got: {result}")

    print(f"Test 5: {'PASS' if count_intersections([], []) == 0 and count_intersections([4], [9]) == 0 else 'FAIL'} | zero or one segment | Expected: 0")

    # Shared endpoints: (1 -> 5), (1 -> 7) share the bottom point; (2 -> 7) shares the top with the second.
    result = count_intersections([1, 1, 2], [5, 7, 7])
    print(f"Test 6: {'PASS' if result == 0 else 'FAIL'} | segments that only meet at a shared endpoint do not count | Expected: 0, Got: {result}")

    try:
        count_intersections([1, 2], [1])
        print("Test 7: FAIL | mismatched lengths | Expected: ValueError, Got: no exception")
    except ValueError:
        print("Test 7: PASS | mismatched lengths raise ValueError")

    import random
    rng = random.Random(14)
    bad = []
    for _ in range(500):
        n = rng.randint(0, 12)
        p = [rng.randint(0, 9) for _ in range(n)]
        q = [rng.randint(0, 9) for _ in range(n)]
        if count_intersections(p, q) != count_intersections_brute_force(p, q):
            bad.append((p, q))
    print(f"Test 8: {'PASS' if not bad else 'FAIL'} | 500 seeded random inputs (ties included) match the O(n^2) oracle | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
