"""
This problem was asked by Slack.

You are given an N by M matrix of 0s and 1s. Starting from the top left
corner, how many ways are there to reach the bottom right corner?

You can only move right and down. 0 represents an empty space while 1
represents a wall you cannot walk through.

For example, given the following matrix:

[[0, 0, 1],
 [0, 0, 1],
 [1, 0, 0]]

Return two, as there are only two ways to get to the bottom right:

- Right, down, down, right
- Down, right, down, right

The top left corner and bottom right corner will always be 0

(See `unique_paths.py` for the version with no walls.)
"""


def count_paths(grid):
    """
    ways[r][c] = ways to reach (r, c): a wall has 0 ways, otherwise it is
    the sum of the ways to reach the cell above and the cell to the
    left. A single rolling row suffices since each row depends only on
    the previous one. The start and end are guaranteed open by the
    prompt, but a wall on the start is handled anyway (0 paths).

    Time Complexity: O(rows * cols)
    Space Complexity: O(cols)
    """
    if not grid or not grid[0]:
        return 0

    cols = len(grid[0])
    ways = [0] * cols
    ways[0] = 1 if grid[0][0] == 0 else 0

    for r, row in enumerate(grid):
        for c in range(cols):
            if row[c] == 1:
                ways[c] = 0
            elif c > 0:
                ways[c] += ways[c - 1]
    return ways[-1]


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([[0, 0, 1], [0, 0, 1], [1, 0, 0]], 2),
        ([[0]], 1),
        ([[0, 0], [0, 0]], 2),
        ([[0, 1], [1, 0]], 0),                      # walled off
        ([[0, 0, 0], [0, 1, 0], [0, 0, 0]], 2),     # wall in the middle
        ([[0, 0, 0, 0]], 1),                        # single row
        ([[0], [0], [0]], 1),                       # single column
        ([[0, 0, 0], [0, 0, 0], [0, 0, 0]], 6),     # no walls: C(4, 2)
        # Hand count: (1,1) is reachable 1 way, (1,2) 1 way, (2,1) 1 way,
        # so (2,2) = (2,1) + (1,2) = 2.
        ([[0, 1, 0], [0, 0, 0], [1, 0, 0]], 2),
        ([], 0),
    ]

    for i, (grid, expected) in enumerate(test_cases, 1):
        snapshot = [row[:] for row in grid]
        result = count_paths(grid)
        ok = result == expected and grid == snapshot
        status = "PASS" if ok else "FAIL"
        print(f"Test {i}: {status} | grid={grid} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
