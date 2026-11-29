"""
This problem was asked by Google.

Given a set of points (x, y) on a 2D cartesian plane, find the two closest
points. For example, given the points [(1, 1), (-1, -1), (3, 4), (6, 1),
(-1, -6), (-4, -3)], return [(-1, -1), (1, 1)]
"""


def closest_pair(points):
    """
    Divide and conquer. Sort by x, split into a left and right half, and
    find the closest pair inside each half recursively. The best pair
    could still straddle the dividing line, but only points within delta
    (the best distance so far) of the line can take part, and when those
    are listed by y, each only needs comparing with the next few
    (at most 7) points above it, since that many points fit in a delta x 2*delta
    box with all pairwise distances at least delta. So the merge step is
    linear and the whole algorithm O(n log n), against O(n^2) for trying
    every pair.

    Distances are compared squared, so integer coordinates stay exact.
    Returns the pair as a list [p, q] with p <= q (the prompt's example gives
    [(-1, -1), (1, 1)]); when several pairs tie, one of them is returned.
    Duplicate points are distance 0 apart and are returned if present.
    At least two points are needed (ValueError otherwise).

    Time Complexity: O(n log n)
    Space Complexity: O(n)
    """
    if len(points) < 2:
        raise ValueError("need at least two points")
    by_x = sorted(points)

    def squared(p, q):
        return (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2

    def solve(lo, hi):
        """Closest pair among by_x[lo:hi]; returns (squared distance, p, q, points sorted by y)."""
        if hi - lo <= 3:
            chunk = by_x[lo:hi]
            best = min(((squared(chunk[i], chunk[j]), chunk[i], chunk[j])
                        for i in range(len(chunk)) for j in range(i + 1, len(chunk))), default=(float("inf"), None, None))
            return best[0], best[1], best[2], sorted(chunk, key=lambda p: (p[1], p[0]))
        mid = (lo + hi) // 2
        line = by_x[mid][0]
        d_left, p_left, q_left, y_left = solve(lo, mid)
        d_right, p_right, q_right, y_right = solve(mid, hi)
        if d_left <= d_right:
            best, p, q = d_left, p_left, q_left
        else:
            best, p, q = d_right, p_right, q_right
        merged, i, j = [], 0, 0                                   # merge the two halves by y
        while i < len(y_left) and j < len(y_right):
            if (y_left[i][1], y_left[i][0]) <= (y_right[j][1], y_right[j][0]):
                merged.append(y_left[i])
                i += 1
            else:
                merged.append(y_right[j])
                j += 1
        merged.extend(y_left[i:])
        merged.extend(y_right[j:])
        strip = [point for point in merged if (point[0] - line) ** 2 < best]
        for a in range(len(strip)):
            for b in range(a + 1, len(strip)):
                if (strip[b][1] - strip[a][1]) ** 2 >= best:
                    break
                d = squared(strip[a], strip[b])
                if d < best:
                    best, p, q = d, strip[a], strip[b]
        return best, p, q, merged

    _, p, q, _ = solve(0, len(by_x))
    return sorted([p, q])


def closest_distance_by_brute_force(points):
    """Independent oracle: the smallest squared distance over every pair."""
    return min((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 for i, a in enumerate(points) for b in points[i + 1:])


# --- Test Suite ---

def run_tests():
    points = [(1, 1), (-1, -1), (3, 4), (6, 1), (-1, -6), (-4, -3)]
    result = closest_pair(points)
    print(f"Test 1: {'PASS' if result == [(-1, -1), (1, 1)] else 'FAIL'} | prompt example | Expected: [(-1, -1), (1, 1)], Got: {result}")

    print(f"Test 2: {'PASS' if closest_pair([(0, 0), (3, 4)]) == [(0, 0), (3, 4)] else 'FAIL'} | exactly two points")
    print(f"Test 3: {'PASS' if closest_pair([(2, 2), (9, 9), (2, 2), (0, 5)]) == [(2, 2), (2, 2)] else 'FAIL'} | duplicate points are at distance 0")

    result = closest_pair([(0, 0), (10, 0), (5, 1), (5, -1), (20, 20)])
    print(f"Test 4: {'PASS' if result == [(5, -1), (5, 1)] else 'FAIL'} | a close pair that straddles the middle | Got: {result}")

    errors = []
    for bad in ([], [(1, 1)]):
        try:
            closest_pair(bad)
            errors.append(bad)
        except ValueError:
            pass
    print(f"Test 5: {'PASS' if not errors else 'FAIL'} | fewer than two points raises ValueError")

    original = list(points)
    closest_pair(points)
    print(f"Test 6: {'PASS' if points == original else 'FAIL'} | the input list is not reordered")

    import random
    rng = random.Random(147)
    bad = []
    for _ in range(1500):
        span = rng.choice((3, 10, 1000))
        pts = [(rng.randint(-span, span), rng.randint(-span, span)) for _ in range(rng.randint(2, 40))]
        p, q = closest_pair(pts)
        if ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 != closest_distance_by_brute_force(pts)
                or pts.count(p) < 1 or pts.count(q) < 1 or (p == q and pts.count(p) < 2)):
            bad.append(pts)
    print(f"Test 7: {'PASS' if not bad else 'FAIL'} | 1500 seeded random point sets: the pair returned is at the true minimum distance and really comes from the input (dense and sparse sets) | Bad: {bad[:1]}")

    n = 50_000
    pts = [(rng.randint(-10 ** 9, 10 ** 9), rng.randint(-10 ** 9, 10 ** 9)) for _ in range(n)]
    p, q = closest_pair(pts)
    sample = sorted(pts)
    neighbour_best = min((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 for a, b in zip(sample, sample[1:]))
    print(f"Test 8: {'PASS' if (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 <= neighbour_best else 'FAIL'} | 50000 points in O(n log n): never worse than the best of the x-sorted neighbours")

    line = [(i * 7919 % 100_003, 5) for i in range(30_000)]
    p, q = closest_pair(line)
    xs = sorted(x for x, _ in line)
    smallest_gap = min(b - a for a, b in zip(xs, xs[1:]))                 # on a line the closest pair is adjacent in order
    print(f"Test 9: {'PASS' if abs(p[0] - q[0]) == smallest_gap else 'FAIL'} | 30000 collinear points (every strip point shares a y): the smallest gap {smallest_gap} is found")

if __name__ == "__main__":
    run_tests()
