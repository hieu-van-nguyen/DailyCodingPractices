"""
This problem was asked by Google.

You are given given a list of rectangles represented by min and max x-
and y-coordinates. Compute whether or not a pair of rectangles overlap
each other. If one rectangle completely covers another, it is considered
overlapping.

For example, given the following rectangles:

{
    "top_left": (1, 4),
    "dimensions": (3, 3) # width, height
},
{
    "top_left": (-1, 3),
    "dimensions": (2, 1)
},
{
    "top_left": (0, 5),
    "dimensions": (4, 3)
}

return true as the first and third rectangle overlap each other
"""


def _bounds(rect):
    """(left, bottom, right, top); y grows upward, so height extends *down* from top_left."""
    x, y = rect["top_left"]
    width, height = rect["dimensions"]
    if width < 0 or height < 0:
        raise ValueError("dimensions must be non-negative")
    return x, y - height, x + width, y


def _overlap(a, b):
    """True if the two (left, bottom, right, top) boxes share positive area."""
    return (min(a[2], b[2]) - max(a[0], b[0]) > 0 and
            min(a[3], b[3]) - max(a[1], b[1]) > 0)


def overlapping_pairs(rects):
    """
    Every pair (i, j), i < j, of rectangles that overlap. Checks all
    pairs directly.

    Overlap means a region of positive area in common, which includes
    one rectangle covering another. Rectangles that merely touch along
    an edge or corner (such as the prompt's first and second rectangles,
    which meet at x = 1) do not overlap, and rectangles with zero width
    or height can't overlap anything.

    Time Complexity: O(n^2)
    Space Complexity: O(k) for k overlapping pairs
    """
    boxes = [_bounds(r) for r in rects]
    return [(i, j) for i in range(len(boxes)) for j in range(i + 1, len(boxes))
            if _overlap(boxes[i], boxes[j])]


def find_overlapping_pair(rects):
    """
    Returns indices (i, j), i < j, of some overlapping pair, or None.

    Sweep over x: process rectangles by increasing left edge and keep an
    `active` list of those whose right edge is still beyond the current
    left edge. Anything else can't reach the current rectangle, so only
    active rectangles need a y-range comparison, and the first hit ends
    the search. Worst case (everything active, nothing overlapping in y)
    is still O(n^2), but typical inputs prune heavily.

    Time Complexity: O(n log n) to sort, plus O(n * active)
    Space Complexity: O(n)
    """
    boxes = [(_bounds(r), i) for i, r in enumerate(rects)]
    boxes = [(b, i) for b, i in boxes if b[2] > b[0] and b[3] > b[1]]   # skip zero-area
    boxes.sort(key=lambda item: item[0][0])

    active = []
    for box, index in boxes:
        active = [(b, i) for b, i in active if b[2] > box[0]]
        for other_box, other_index in active:
            if _overlap(box, other_box):
                return tuple(sorted((index, other_index)))
        active.append((box, index))
    return None


def has_overlap(rects):
    return find_overlapping_pair(rects) is not None


# --- Test Suite ---

def run_tests():
    def rect(x, y, w, h):
        return {"top_left": (x, y), "dimensions": (w, h)}

    prompt = [rect(1, 4, 3, 3), rect(-1, 3, 2, 1), rect(0, 5, 4, 3)]
    print(f"Test 1: {'PASS' if has_overlap(prompt) is True else 'FAIL'} | prompt example | Expected: True")

    # Hand-checked: rect 1 spans x[1,4] y[1,4]; rect 2 x[-1,1] y[2,3];
    # rect 3 x[0,4] y[2,5]. Rects 1 and 3 overlap, and so do 2 and 3
    # (x[0,1] by y[2,3]); 1 and 2 only touch along x = 1.
    result = overlapping_pairs(prompt)
    print(f"Test 2: {'PASS' if result == [(0, 2), (1, 2)] else 'FAIL'} | all overlapping pairs | Expected: [(0, 2), (1, 2)], Got: {result}")

    pair = find_overlapping_pair(prompt)
    print(f"Test 3: {'PASS' if pair in [(0, 2), (1, 2)] else 'FAIL'} | the sweep returns a genuinely overlapping pair | Got: {pair}")

    print(f"Test 4: {'PASS' if has_overlap(prompt[:2]) is False else 'FAIL'} | rectangles that only touch do not overlap | Expected: False")
    print(f"Test 5: {'PASS' if has_overlap([rect(0, 10, 10, 10), rect(2, 8, 3, 2)]) is True else 'FAIL'} | one completely covers another | Expected: True")
    print(f"Test 6: {'PASS' if has_overlap([rect(0, 2, 2, 2), rect(5, 9, 1, 1)]) is False else 'FAIL'} | far apart | Expected: False")
    print(f"Test 7: {'PASS' if has_overlap([]) is False and has_overlap([rect(0, 1, 1, 1)]) is False else 'FAIL'} | fewer than two rectangles | Expected: False")
    print(f"Test 8: {'PASS' if has_overlap([rect(0, 5, 5, 5), rect(2, 3, 0, 2)]) is False else 'FAIL'} | a zero-width rectangle has no area to overlap | Expected: False")

    # x ranges overlap but y ranges don't: the sweep must still check y.
    stacked = [rect(0, 2, 5, 2), rect(1, 10, 5, 2)]
    print(f"Test 9: {'PASS' if has_overlap(stacked) is False else 'FAIL'} | x ranges overlap, y ranges do not | Expected: False")

    import random
    rng = random.Random(21)
    mismatches = []
    for _ in range(500):
        rects = [rect(rng.randint(-3, 3), rng.randint(-3, 3), rng.randint(0, 4), rng.randint(0, 4))
                 for _ in range(rng.randint(0, 5))]

        def cells(r):
            left, bottom, right, top = _bounds(r)
            return {(x, y) for x in range(left, right) for y in range(bottom, top)}

        expected = any(cells(rects[i]) & cells(rects[j])
                       for i in range(len(rects)) for j in range(i + 1, len(rects)))
        found = find_overlapping_pair(rects)
        valid_pair = found is None or bool(cells(rects[found[0]]) & cells(rects[found[1]]))
        if (found is not None) != expected or not valid_pair:
            mismatches.append(rects)
    print(f"Test 10: {'PASS' if not mismatches else 'FAIL'} | 500 seeded random sets match a unit-cell oracle, and any returned pair truly overlaps | Mismatches: {mismatches[:1]}")


if __name__ == "__main__":
    run_tests()
