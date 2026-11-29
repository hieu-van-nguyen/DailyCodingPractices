"""
This problem was asked by VMware.

The skyline of a city is composed of several buildings of various widths
and heights, possibly overlapping one another when viewed from a distance.
We can represent the buildings using an array of (left, right, height)
tuples, which tell us where on an imaginary x-axis a building begins and
ends, and how tall it is. The skyline itself can be described by a list of
(x, height) tuples, giving the locations at which the height visible to a
distant observer changes, and each new height.

Given an array of buildings as described above, create a function that
returns the skyline.

For example, suppose the input consists of the buildings [(0, 15, 3), (4,
11, 5), (19, 23, 4)]. In aggregate, these buildings would create a skyline
that looks like the one below.

     ______
    |      |        ___
 ___|      |___    |   |
|   |   B  |   |   | C |
| A |      | A |   |   |
|   |      |   |   |   |
------------------------

As a result, your function should return [(0, 3), (4, 5), (11, 3), (15, 0),
(19, 4), (23, 0)]
"""

import heapq


def get_skyline(buildings):
    """
    Sweep line from left to right over the x coordinates where something
    can change (every building's left and right edge), keeping a max-heap
    of the buildings that have started. At each x:
      1. add every building starting at or before x;
      2. discard buildings from the top of the heap that have already
         ended (right <= x). Buildings buried below the top are removed
         lazily, only when they surface;
      3. the visible height is the top of the heap, or 0 if it is empty.
    Emit (x, height) whenever the height differs from the previous one,
    so equal heights next to each other (even from different buildings) do
    not produce a spurious point. The skyline starts at ground level and
    always ends with a point at height 0.

    Buildings span [left, right) with left < right and height > 0
    (otherwise ValueError); coordinates may be integers or floats.

    Time Complexity: O(n log n)
    Space Complexity: O(n)
    """
    for left, right, height in buildings:
        if not left < right or height <= 0:
            raise ValueError(f"invalid building {(left, right, height)}")

    ordered = sorted(buildings)
    xs = sorted({x for left, right, _ in ordered for x in (left, right)})
    skyline, heap, index, previous = [], [], 0, 0
    for x in xs:
        while index < len(ordered) and ordered[index][0] <= x:
            left, right, height = ordered[index]
            heapq.heappush(heap, (-height, right))
            index += 1
        while heap and heap[0][1] <= x:
            heapq.heappop(heap)
        current = -heap[0][0] if heap else 0
        if current != previous:
            skyline.append((x, current))
            previous = current
    return skyline


def get_skyline_by_columns(buildings):
    """
    Independent oracle for integer coordinates: compute the visible height
    of every unit column directly, then list the columns where it changes.
    """
    if not buildings:
        return []
    low = min(left for left, _, _ in buildings)
    high = max(right for _, right, _ in buildings)
    skyline, previous = [], 0
    for x in range(low, high + 1):
        current = max((h for left, right, h in buildings if left <= x < right), default=0)
        if current != previous:
            skyline.append((x, current))
            previous = current
    return skyline


# --- Test Suite ---

def run_tests():
    buildings = [(0, 15, 3), (4, 11, 5), (19, 23, 4)]
    expected = [(0, 3), (4, 5), (11, 3), (15, 0), (19, 4), (23, 0)]
    result = get_skyline(buildings)
    print(f"Test 1: {'PASS' if result == expected else 'FAIL'} | prompt example | Expected: {expected}, Got: {result}")

    test_cases = [
        ("no buildings", [], []),
        ("one building", [(2, 9, 6)], [(2, 6), (9, 0)]),
        ("touching buildings of equal height merge", [(0, 3, 5), (3, 6, 5)], [(0, 5), (6, 0)]),
        ("touching buildings of different height", [(0, 3, 5), (3, 6, 2)], [(0, 5), (3, 2), (6, 0)]),
        ("same start, different heights", [(0, 4, 2), (0, 4, 7)], [(0, 7), (4, 0)]),
        ("a tall building hides a short one entirely", [(0, 10, 9), (2, 5, 3)], [(0, 9), (10, 0)]),
        ("overlapping with the shorter one ending later", [(0, 6, 4), (2, 9, 2)], [(0, 4), (6, 2), (9, 0)]),
        ("tall building ends exactly where a short one starts", [(0, 5, 8), (5, 9, 1)], [(0, 8), (5, 1), (9, 0)]),
        ("gap between buildings", [(0, 2, 3), (5, 7, 3)], [(0, 3), (2, 0), (5, 3), (7, 0)]),
        ("a short building outlasts a tall one inside it", [(0, 8, 2), (3, 5, 6)], [(0, 2), (3, 6), (5, 2), (8, 0)]),
        ("floating-point coordinates", [(0.5, 2.5, 1), (1.5, 3.5, 2)], [(0.5, 1), (1.5, 2), (3.5, 0)]),
        ("unsorted input", [(19, 23, 4), (4, 11, 5), (0, 15, 3)], expected),
    ]
    test_number = 1
    for name, data, wanted in test_cases:
        test_number += 1
        result = get_skyline(data)
        print(f"Test {test_number}: {'PASS' if result == wanted else 'FAIL'} | {name} | Expected: {wanted}, Got: {result}")

    test_number += 1
    errors = []
    for bad_building in ((3, 3, 5), (4, 2, 5), (0, 5, 0), (0, 5, -1)):
        try:
            get_skyline([bad_building])
            errors.append(bad_building)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | empty or inverted spans and non-positive heights raise ValueError | Accepted: {errors}")

    test_number += 1
    original = [(0, 15, 3), (4, 11, 5)]
    snapshot = list(original)
    get_skyline(original)
    print(f"Test {test_number}: {'PASS' if original == snapshot else 'FAIL'} | the input list is not modified")

    import random
    test_number += 1
    rng = random.Random(108)
    bad = []
    for _ in range(1000):
        data = []
        for _ in range(rng.randint(0, 8)):
            left = rng.randint(0, 12)
            data.append((left, left + rng.randint(1, 8), rng.randint(1, 6)))
        if get_skyline(data) != get_skyline_by_columns(data):
            bad.append(data)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 1000 seeded random city blocks match the column-by-column oracle | Bad: {bad[:1]}")

    test_number += 1
    big = [(i, i + 5, (i * 7919) % 100 + 1) for i in range(20000)]
    result = get_skyline(big)
    ok = result[-1][1] == 0 and all(a[1] != b[1] for a, b in zip(result, result[1:])) and all(a[0] < b[0] for a, b in zip(result, result[1:]))
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | 20000 overlapping buildings: x strictly increasing, consecutive heights differ, ends at ground level")


if __name__ == "__main__":
    run_tests()
