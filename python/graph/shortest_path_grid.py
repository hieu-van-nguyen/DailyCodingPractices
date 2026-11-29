"""
This problem was asked by Google.

You are given an M by N matrix consisting of booleans that represents a
board. Each True boolean represents a wall. Each False boolean represents
a tile you can walk on.

Given this matrix, a start coordinate, and an end coordinate, return the
minimum number of steps required to reach the end coordinate from the
start. If there is no possible path, then return null. You can move up,
left, down, and right. You cannot move through walls. You cannot wrap
around the edges of the board.

For example, given the following board:

[[f, f, f, f],
 [t, t, f, t],
 [f, f, f, f],
 [f, f, f, f]]

and start = (3, 0) (bottom left) and end = (0, 0) (top left), the minimum
number of steps required to reach the end is 7, since we would need to go
through (1, 2) because there is a wall everywhere else on the second row.
"""

from collections import deque


def shortest_path(board, start, end):
    """
    Plain BFS over the grid graph: every edge (move to an adjacent,
    in-bounds, non-wall tile) has weight 1, so the first time BFS reaches
    `end` it has done so in the fewest possible steps.

    Coordinates are (row, col), matching the board's own indexing.

    Time Complexity: O(M * N)
    Space Complexity: O(M * N)
    """
    if not board or not board[0]:
        return None

    rows, cols = len(board), len(board[0])

    def in_bounds(r, c):
        return 0 <= r < rows and 0 <= c < cols

    sr, sc = start
    er, ec = end

    if not in_bounds(sr, sc) or not in_bounds(er, ec):
        return None
    if board[sr][sc] or board[er][ec]:
        return None
    if start == end:
        return 0

    visited = {start}
    queue = deque([(sr, sc, 0)])

    while queue:
        r, c, steps = queue.popleft()
        for dr, dc in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            nr, nc = r + dr, c + dc
            if in_bounds(nr, nc) and (nr, nc) not in visited and not board[nr][nc]:
                if (nr, nc) == end:
                    return steps + 1
                visited.add((nr, nc))
                queue.append((nr, nc, steps + 1))

    return None


# --- Test Suite ---

def run_tests():
    f, t = False, True

    board = [
        [f, f, f, f],
        [t, t, f, t],
        [f, f, f, f],
        [f, f, f, f],
    ]

    test_cases = [
        (board, (3, 0), (0, 0), 7),
        (board, (0, 0), (0, 0), 0),          # start == end
        ([[f]], (0, 0), (0, 0), 0),          # single tile
        ([[f, t], [t, f]], (0, 0), (1, 1), None),  # fully blocked, no path exists
        (board, (3, 0), (0, 3), 6),           # detour around the row-1 wall, then along row 0
    ]

    for i, (b, start, end, expected) in enumerate(test_cases, 1):
        result = shortest_path(b, start, end)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | start={start}, end={end} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
