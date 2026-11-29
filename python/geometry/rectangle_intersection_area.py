"""
This problem was asked by Google.

Given two rectangles on a 2D graph, return the area of their
intersection. If the rectangles don't intersect, return 0.

For example, given the following rectangles:

{
    "top_left": (1, 4),
    "dimensions": (3, 3) # width, height
}

and

{
    "top_left": (0, 5),
    "dimensions": (4, 3) # width, height
}

return 6.
"""


def _bounds(rect):
    """(left, bottom, right, top); y grows upward, so height extends *down* from top_left."""
    x, y = rect["top_left"]
    width, height = rect["dimensions"]
    if width < 0 or height < 0:
        raise ValueError("dimensions must be non-negative")
    return x, y - height, x + width, y


def intersection_area(a, b):
    """
    Two axis-aligned rectangles intersect in another axis-aligned
    rectangle (or nothing). Along each axis the overlap is
    min(right edges) - max(left edges); if either overlap is zero or
    negative, the rectangles are disjoint or only touch along an edge or
    corner, and the area is 0. Otherwise the area is width * height of
    the overlap.

    Rectangles are given as {"top_left": (x, y), "dimensions": (width,
    height)} with y increasing upward, as in the prompt's example.
    Negative dimensions raise ValueError.

    Time Complexity: O(1)
    Space Complexity: O(1)
    """
    a_left, a_bottom, a_right, a_top = _bounds(a)
    b_left, b_bottom, b_right, b_top = _bounds(b)

    overlap_width = min(a_right, b_right) - max(a_left, b_left)
    overlap_height = min(a_top, b_top) - max(a_bottom, b_bottom)
    if overlap_width <= 0 or overlap_height <= 0:
        return 0
    return overlap_width * overlap_height


def intersection_area_by_cells(a, b):
    """Independent oracle for integer rectangles: count the unit cells covered by both."""
    def cells(rect):
        left, bottom, right, top = _bounds(rect)
        return {(x, y) for x in range(left, right) for y in range(bottom, top)}
    return len(cells(a) & cells(b))


# --- Test Suite ---

def run_tests():
    def rect(x, y, w, h):
        return {"top_left": (x, y), "dimensions": (w, h)}

    a, b = rect(1, 4, 3, 3), rect(0, 5, 4, 3)
    result = intersection_area(a, b)
    print(f"Test 1: {'PASS' if result == 6 else 'FAIL'} | prompt example | Expected: 6, Got: {result}")
    print(f"Test 2: {'PASS' if intersection_area(b, a) == 6 else 'FAIL'} | argument order does not matter")

    result = intersection_area(rect(0, 2, 2, 2), rect(5, 9, 1, 1))
    print(f"Test 3: {'PASS' if result == 0 else 'FAIL'} | far apart | Expected: 0, Got: {result}")

    result = intersection_area(rect(0, 2, 2, 2), rect(2, 2, 2, 2))
    print(f"Test 4: {'PASS' if result == 0 else 'FAIL'} | sharing only an edge | Expected: 0, Got: {result}")

    result = intersection_area(rect(0, 2, 2, 2), rect(2, 4, 2, 2))
    print(f"Test 5: {'PASS' if result == 0 else 'FAIL'} | touching at a corner | Expected: 0, Got: {result}")

    result = intersection_area(rect(0, 10, 10, 10), rect(2, 8, 3, 2))
    print(f"Test 6: {'PASS' if result == 6 else 'FAIL'} | one fully inside the other: area of the inner one | Expected: 6, Got: {result}")

    result = intersection_area(rect(3, 3, 4, 2), rect(3, 3, 4, 2))
    print(f"Test 7: {'PASS' if result == 8 else 'FAIL'} | identical rectangles | Expected: 8, Got: {result}")

    result = intersection_area(rect(0, 1.5, 2.5, 1.5), rect(1, 2, 3, 1))
    print(f"Test 8: {'PASS' if abs(result - 0.75) < 1e-9 else 'FAIL'} | non-integer sizes | Expected: 0.75, Got: {result}")

    try:
        intersection_area(rect(0, 0, -1, 2), a)
        print("Test 9: FAIL | negative width | Expected: ValueError, Got: no exception")
    except ValueError:
        print("Test 9: PASS | negative width raises ValueError")

    import random
    rng = random.Random(3)
    mismatches = []
    for _ in range(500):
        r1 = rect(rng.randint(-4, 4), rng.randint(-4, 4), rng.randint(0, 5), rng.randint(0, 5))
        r2 = rect(rng.randint(-4, 4), rng.randint(-4, 4), rng.randint(0, 5), rng.randint(0, 5))
        if intersection_area(r1, r2) != intersection_area_by_cells(r1, r2):
            mismatches.append((r1, r2))
    print(f"Test 10: {'PASS' if not mismatches else 'FAIL'} | 500 seeded random integer pairs match the unit-cell count | Mismatches: {mismatches[:1]}")


if __name__ == "__main__":
    run_tests()
