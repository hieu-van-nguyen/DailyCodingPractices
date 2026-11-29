"""
This problem was asked by Amazon.

Given a matrix of 1s and 0s, return the number of "islands" in the
matrix. A 1 represents land and 0 represents water, so an island is a
group of 1s that are neighboring whose perimeter is surrounded by water.

For example, this matrix has 4 islands.

1 0 0 0 0
0 0 1 1 0
0 1 1 0 0
0 0 0 0 0
1 1 0 0 1
1 1 0 0 1
"""


def count_islands(grid):
    """
    Flood-fill: scan every cell, and whenever an unvisited land cell is
    found, BFS/DFS outward through its 4-directionally connected land
    neighbors, marking all of them visited as one island, then bump the
    island count. Visited state is tracked in a separate set rather than
    mutating the input grid, since the caller's matrix shouldn't be
    silently destroyed as a side effect (and a second call on the same
    fixture must still return the correct count).

    Time Complexity: O(rows * cols)
    Space Complexity: O(rows * cols), for the visited set
    """
    if not grid or not grid[0]:
        return 0

    rows, cols = len(grid), len(grid[0])
    visited = set()
    islands = 0

    def flood_fill(start_r, start_c):
        stack = [(start_r, start_c)]
        visited.add((start_r, start_c))
        while stack:
            r, c = stack.pop()
            for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nr, nc = r + dr, c + dc
                if (0 <= nr < rows and 0 <= nc < cols
                        and grid[nr][nc] == 1 and (nr, nc) not in visited):
                    visited.add((nr, nc))
                    stack.append((nr, nc))

    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == 1 and (r, c) not in visited:
                flood_fill(r, c)
                islands += 1

    return islands


# --- Test Suite ---

def run_tests():
    grid = [
        [1, 0, 0, 0, 0],
        [0, 0, 1, 1, 0],
        [0, 1, 1, 0, 0],
        [0, 0, 0, 0, 0],
        [1, 1, 0, 0, 1],
        [1, 1, 0, 0, 1],
    ]

    result1 = count_islands(grid)
    print(f"Test 1: {'PASS' if result1 == 4 else 'FAIL'} | Prompt example | Expected: 4, Got: {result1}")

    # Re-running on the SAME grid object must give the same answer --
    # this is the discriminator for an implementation that mutates the
    # input grid to mark visited cells instead of using a separate set.
    result1_again = count_islands(grid)
    print(f"Test 2: {'PASS' if result1_again == 4 else 'FAIL'} | Re-run on same grid object | Expected: 4, Got: {result1_again}")

    print(f"Test 3: {'PASS' if count_islands([]) == 0 else 'FAIL'} | Empty grid | Expected: 0")
    print(f"Test 4: {'PASS' if count_islands([[0, 0], [0, 0]]) == 0 else 'FAIL'} | All water | Expected: 0")
    print(f"Test 5: {'PASS' if count_islands([[1, 1], [1, 1]]) == 1 else 'FAIL'} | All land (one island) | Expected: 1")


if __name__ == "__main__":
    run_tests()
