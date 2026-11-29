"""
This problem was asked by Google.

You are given a 2D matrix of 1s and 0s where 1 represents land and 0 represents water.

Grid cells are connected horizontally orvertically (not diagonally). The grid is completely surrounded by water, and there is exactly one island (i.e., one or more connected land cells).

An island is a group is cells connected horizontally or vertically, but not diagonally. There is guaranteed to be exactly one island in this grid, and the island doesn't have water inside that isn't connected to the water around the island. Each cell has a side length of 1.

Determine the perimeter of this island.

For example, given the following matrix:

```python
[[0, 1, 1, 0],
[1, 1, 1, 0],
[0, 1, 1, 0],
[0, 0, 1, 0]]
```

Return 14
"""


def island_perimeter(grid):
    """
    Every land cell contributes 4 sides, and every pair of land cells that
    share a side hides 2 of them (one from each cell). So
        perimeter = 4 * land_cells - 2 * adjacent_land_pairs.
    Only the right and the lower neighbour of each cell are checked, so
    each pair is counted once. No search is needed because the prompt
    promises a single island with no enclosed lakes (water inside an
    island would be counted as perimeter too, since it also borders land).

    The grid must be a rectangle of 0s and 1s, otherwise ValueError.

    Time Complexity: O(rows * cols)
    Space Complexity: O(1)
    """
    _validate(grid)
    land = pairs = 0
    for r, row in enumerate(grid):
        for c, cell in enumerate(row):
            if cell:
                land += 1
                if c + 1 < len(row) and row[c + 1]:
                    pairs += 1
                if r + 1 < len(grid) and grid[r + 1][c]:
                    pairs += 1
    return 4 * land - 2 * pairs


def _validate(grid):
    if not isinstance(grid, (list, tuple)) or any(not isinstance(row, (list, tuple)) or len(row) != len(grid[0]) for row in grid):
        raise ValueError("grid must be a rectangular list of rows")
    if any(cell not in (0, 1) or isinstance(cell, bool) for row in grid for cell in row):
        raise ValueError("grid cells must be 0 or 1")


def island_perimeter_by_edges(grid):
    """
    Independent oracle: draw every land cell's four unit edges and cancel the
    ones drawn twice (shared by two cells); what remains is the boundary.
    """
    edges = set()
    for r, row in enumerate(grid):
        for c, cell in enumerate(row):
            if cell:
                for edge in (("h", r, c), ("h", r + 1, c), ("v", r, c), ("v", r, c + 1)):
                    edges ^= {edge}
    return len(edges)


# --- Test Suite ---

def run_tests():
    import random

    grid = [[0, 1, 1, 0], [1, 1, 1, 0], [0, 1, 1, 0], [0, 0, 1, 0]]
    result = island_perimeter(grid)
    print(f"Test 1: {'PASS' if result == 14 else 'FAIL'} | prompt example | Expected: 14, Got: {result}")

    test_cases = [([[1]], 4), ([[1, 1]], 6), ([[1], [1]], 6), ([[1, 1], [1, 1]], 8), ([[0, 1, 0], [1, 1, 1], [0, 1, 0]], 12),
                  ([[1, 1, 1]], 8), ([[1, 0, 1]], 8), ([[0]], 0), ([], 0), ([[1, 1, 1], [1, 0, 1], [1, 1, 1]], 16)]
    test_number = 1
    for grid, expected in test_cases:
        test_number += 1
        result = island_perimeter(grid)
        print(f"Test {test_number}: {'PASS' if result == expected == island_perimeter_by_edges(grid) else 'FAIL'} | {grid} | Expected: {expected}, Got: {result}")

    test_number += 1
    outcomes = []
    for bad in ([[1, 0], [1]], [[2]], [[True]], [["1"]], "101", [1, 0]):
        try:
            island_perimeter(bad)
            outcomes.append(bad)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not outcomes else 'FAIL'} | ragged grids, other cell values and non-grids raise ValueError | Accepted: {outcomes}")

    test_number += 1
    rng = random.Random(192)
    bad = []
    for _ in range(1000):
        rows, cols = rng.randint(1, 8), rng.randint(1, 8)
        grid = [[rng.randint(0, 1) for _ in range(cols)] for _ in range(rows)]
        if island_perimeter(grid) != island_perimeter_by_edges(grid):
            bad.append(grid)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 1000 seeded random grids equal the edge-cancelling method (also for several islands, where it is the total boundary) | Bad: {bad[:1]}")

    test_number += 1
    n = 1000
    print(f"Test {test_number}: {'PASS' if island_perimeter([[1] * n for _ in range(n)]) == 4 * n else 'FAIL'} | a {n} x {n} block of land in a single pass: perimeter {4 * n}")


if __name__ == "__main__":
    run_tests()
