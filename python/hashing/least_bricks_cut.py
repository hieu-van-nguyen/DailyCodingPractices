"""
This problem was asked by LinkedIn.

A wall consists of several rows of bricks of various integer lengths and
uniform height. Your goal is to find a vertical line going from the top to
the bottom of the wall that cuts through the fewest number of bricks. If
the line goes through the edge between two bricks, this does not count as a
cut.

For example, suppose the input is as follows, where values in each row
represent the lengths of bricks in that row:

[[3, 5, 1, 1],
 [2, 3, 3, 2],
 [5, 5],
 [4, 4, 2],
 [1, 3, 3, 3],
 [1, 1, 6, 1, 1]]

The best we can we do here is to draw a line after the eighth brick, which
will only require cutting through the bricks in the third and fifth row.

Given an input consisting of brick lengths for each row such as the one
above, return the fewest number of bricks that must be cut to create a
vertical line.
"""

from collections import Counter


def fewest_bricks_cut(wall):
    """
    A line at position x avoids cutting a row exactly when x is a brick
    boundary in that row. So count, for every position, how many rows have
    a boundary there (the running sum of the brick lengths) and pick the
    position with the most; every other row is cut once:
        answer = number of rows - max boundary count.
    The wall's two outer edges are not allowed: the line must run inside
    the wall, so the last boundary of each row (the wall's right edge) is
    left out. With no interior boundary at all, every row is cut.

    (The prompt's "after the eighth brick" means the line at position 8,
    eight length units from the left, not after the eighth brick.)

    Every row must have the same total length and positive brick lengths,
    otherwise ValueError. An empty wall needs no cuts.

    Time Complexity: O(total number of bricks)
    Space Complexity: O(number of distinct boundary positions)
    """
    if not wall:
        return 0
    widths = {sum(row) for row in wall}
    if len(widths) != 1 or any(brick <= 0 for row in wall for brick in row) or any(not row for row in wall):
        raise ValueError("rows must be non-empty, equal in total length, with positive bricks")

    boundaries = Counter()
    for row in wall:
        position = 0
        for brick in row[:-1]:
            position += brick
            boundaries[position] += 1
    return len(wall) - max(boundaries.values(), default=0)


def fewest_bricks_cut_brute_force(wall):
    """Independent oracle: try every integer position and count the rows in which it falls strictly inside a brick."""
    if not wall:
        return 0
    width = sum(wall[0])
    best = len(wall)
    for x in range(1, width):
        cuts = 0
        for row in wall:
            start = 0
            for brick in row:
                if start < x < start + brick:
                    cuts += 1
                start += brick
        best = min(best, cuts)
    return best


# --- Test Suite ---

def run_tests():
    prompt_wall = [[3, 5, 1, 1], [2, 3, 3, 2], [5, 5], [4, 4, 2], [1, 3, 3, 3], [1, 1, 6, 1, 1]]
    result = fewest_bricks_cut(prompt_wall)
    print(f"Test 1: {'PASS' if result == 2 else 'FAIL'} | prompt example: the line at position 8 cuts only rows 3 and 5 | Expected: 2, Got: {result}")

    test_cases = [
        ("empty wall", [], 0),
        ("one row of bricks: cut at any joint", [[1, 2, 3]], 0),
        ("one brick per row: every row is cut", [[6], [6], [6]], 3),
        ("single unit-wide column", [[1], [1]], 2),
        ("all rows share a boundary", [[2, 2], [2, 2], [2, 2]], 0),
        ("no shared boundary", [[1, 3], [3, 1], [2, 2]], 2),
        ("two rows, one joint in common", [[1, 2, 1], [2, 2]], 1),
        ("whole-wall edges do not count as a free line", [[4], [1, 3]], 1),
    ]
    test_number = 1
    for name, wall, expected in test_cases:
        test_number += 1
        result = fewest_bricks_cut(wall)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | {name} | Expected: {expected}, Got: {result}")

    test_number += 1
    errors = []
    for wall in ([[1, 2], [4]], [[0, 3], [3]], [[]], [[-1, 4], [3]]):
        try:
            fewest_bricks_cut(wall)
            errors.append(wall)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | uneven rows, non-positive bricks and empty rows raise ValueError | Accepted: {errors}")

    import random
    test_number += 1
    rng = random.Random(104)
    bad = []
    for _ in range(600):
        width = rng.randint(1, 12)
        wall = []
        for _ in range(rng.randint(1, 6)):
            row, remaining = [], width
            while remaining:
                brick = rng.randint(1, remaining)
                row.append(brick)
                remaining -= brick
            wall.append(row)
        if fewest_bricks_cut(wall) != fewest_bricks_cut_brute_force(wall):
            bad.append(wall)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 600 seeded random walls match trying every position | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
