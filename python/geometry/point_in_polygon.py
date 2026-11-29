"""
This problem was asked by Nvidia.

You are given a list of N points (x1, y1), (x2, y2), ..., (xN, yN)
representing a polygon. You can assume these points are given in order;
that is, you can construct the polygon by connecting point 1 to point 2,
point 2 to point 3, and so on, finally looping around to connect point N
to point 1.

Determine if a new point p lies inside this polygon. (If p is on the
boundary of the polygon, you should return False)
"""


def point_strictly_inside(polygon, p):
    """
    Ray casting. Shoot a horizontal ray from p towards +x and count the
    polygon edges it crosses; an odd count means inside. Two details make
    it robust:
      - Half-open rule: an edge counts only when exactly one of its ends is
        strictly above the ray's height ((a.y > p.y) != (b.y > p.y)). A
        vertex lying exactly on the ray is then counted once or twice
        consistently, and horizontal edges are never counted.
      - Exact arithmetic: "is the crossing to the right of p?" is decided
        by the sign of a cross product, with no division, so integer and
        Fraction coordinates give exact answers.
    The boundary is checked first and returns False, as the prompt asks
    (vertices and edge points are on the boundary).

    The polygon may be concave and given clockwise or counter-clockwise.
    At least 3 points are required (ValueError otherwise).

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    if len(polygon) < 3:
        raise ValueError("a polygon needs at least 3 points")

    px, py = p
    n = len(polygon)

    for i in range(n):
        if _on_segment(polygon[i], polygon[(i + 1) % n], p):
            return False

    inside = False
    for i in range(n):
        ax, ay = polygon[i]
        bx, by = polygon[(i + 1) % n]
        if (ay > py) != (by > py):
            cross = (bx - ax) * (py - ay) - (by - ay) * (px - ax)
            if (cross > 0) == (by > ay):          # the crossing lies to the right of p
                inside = not inside
    return inside


def _on_segment(a, b, p):
    (ax, ay), (bx, by), (px, py) = a, b, p
    if (bx - ax) * (py - ay) - (by - ay) * (px - ax) != 0:
        return False                              # not on the line through a and b
    return min(ax, bx) <= px <= max(ax, bx) and min(ay, by) <= py <= max(ay, by)


def winding_number_inside(polygon, p):
    """
    Independent oracle: the winding number (Sunday's version). Walk the
    edges and add +1 for each upward edge with p on its left, -1 for each
    downward edge with p on its right; a non-zero total is inside.
    Boundary points are screened out the same way as above.
    """
    n = len(polygon)
    if any(_on_segment(polygon[i], polygon[(i + 1) % n], p) for i in range(n)):
        return False
    winding = 0
    for i in range(n):
        (ax, ay), (bx, by) = polygon[i], polygon[(i + 1) % n]
        side = (bx - ax) * (p[1] - ay) - (p[0] - ax) * (by - ay)
        if ay <= p[1] < by and side > 0:
            winding += 1
        elif by <= p[1] < ay and side < 0:
            winding -= 1
    return winding != 0


# --- Test Suite ---

def run_tests():
    square = [(0, 0), (4, 0), (4, 4), (0, 4)]
    cases = [
        ("square: centre", square, (2, 2), True),
        ("square: outside", square, (5, 2), False),
        ("square: on an edge", square, (4, 2), False),
        ("square: on the left edge", square, (0, 3), False),
        ("square: on a vertex", square, (0, 0), False),
        ("square: just inside a corner", square, (1, 1), True),
        ("square: level with the top edge but outside", square, (6, 4), False),
        ("square: below the polygon, ray misses", square, (2, -1), False),
    ]
    # A concave "L": the notch is the square from (2, 2) to (4, 4).
    l_shape = [(0, 0), (4, 0), (4, 2), (2, 2), (2, 4), (0, 4)]
    cases += [
        ("L-shape: inside the vertical arm", l_shape, (1, 3), True),
        ("L-shape: inside the horizontal arm", l_shape, (3, 1), True),
        ("L-shape: in the notch, outside", l_shape, (3, 3), False),
        ("L-shape: ray runs along the notch's horizontal edge", l_shape, (1, 2), True),
        ("L-shape: on the inner corner", l_shape, (2, 2), False),
        ("L-shape: ray passes through vertices, outside to the left", l_shape, (-1, 2), False),
        ("clockwise square: centre", list(reversed(square)), (2, 2), True),
        ("triangle: inside", [(0, 0), (6, 0), (3, 6)], (3, 2), True),
        ("triangle: outside, same height as the apex", [(0, 0), (6, 0), (3, 6)], (7, 6), False),
        ("rational coordinates", [(0, 0), (1, 0), (1, 1), (0, 1)], (0.5, 0.5), True),
    ]

    test_number = 0
    for name, polygon, point, expected in cases:
        test_number += 1
        result = point_strictly_inside(polygon, point)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | {name} {point} | Expected: {expected}, Got: {result}")

    test_number += 1
    try:
        point_strictly_inside([(0, 0), (1, 1)], (0, 0))
        print(f"Test {test_number}: FAIL | two points | Expected: ValueError")
    except ValueError:
        print(f"Test {test_number}: PASS | fewer than 3 points raises ValueError")

    import math
    import random
    test_number += 1
    rng = random.Random(55)
    bad, inside_seen, outside_seen = [], 0, 0
    for _ in range(300):
        # A star-shaped (hence simple) polygon: points at increasing angles, random radii.
        count = rng.randint(3, 9)
        angles = sorted(rng.uniform(0, 2 * math.pi) for _ in range(count))
        polygon = [(round(math.cos(a) * r), round(math.sin(a) * r))
                   for a, r in ((a, rng.randint(2, 9)) for a in angles)]
        if len({tuple(pt) for pt in polygon}) < 3:
            continue
        for _ in range(20):
            point = (rng.randint(-10, 10), rng.randint(-10, 10))
            result = point_strictly_inside(polygon, point)
            inside_seen += result
            outside_seen += not result
            if result != winding_number_inside(polygon, point):
                bad.append((polygon, point))
    ok = not bad and inside_seen > 100 and outside_seen > 100
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | random polygons: ray casting equals the winding-number oracle ({inside_seen} inside, {outside_seen} outside) | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
