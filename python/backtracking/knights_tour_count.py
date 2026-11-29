"""
This problem was asked by Google.

A knight's tour is a sequence of moves by a knight on a chessboard such
that all squares are visited once.

Given N, write a function to return the number of knight's tours on an N
by N chessboard.
"""

KNIGHT_MOVES = [
    (2, 1), (2, -1), (-2, 1), (-2, -1),
    (1, 2), (1, -2), (-1, 2), (-1, -2),
]


def count_knights_tours(n):
    """
    Backtracking: from every possible starting square, do a DFS trying
    each of the 8 knight moves, marking squares visited, and counting a
    complete tour whenever all n*n squares have been visited exactly
    once. A single square (n=1) is defined as having exactly one trivial
    tour (the starting square itself, with zero moves needed).

    This is exponential in n*n and only tractable for small boards --
    tests are kept to n <= 4, where the true answer is a fast-to-compute
    0 (classical result: no open knight's tour exists on boards smaller
    than 5x5, other than the trivial 1x1 case).

    Time Complexity: O(8^(n*n)) worst case (heavily pruned by the
    visited-square and on-board checks in practice)
    Space Complexity: O(n^2) for the visited set and recursion depth
    """
    if n == 1:
        return 1

    total_squares = n * n
    tours = 0

    def on_board(r, c):
        return 0 <= r < n and 0 <= c < n

    def dfs(r, c, visited):
        nonlocal tours
        if len(visited) == total_squares:
            tours += 1
            return

        for dr, dc in KNIGHT_MOVES:
            nr, nc = r + dr, c + dc
            if on_board(nr, nc) and (nr, nc) not in visited:
                visited.add((nr, nc))
                dfs(nr, nc, visited)
                visited.remove((nr, nc))

    for start_r in range(n):
        for start_c in range(n):
            dfs(start_r, start_c, {(start_r, start_c)})

    return tours


# --- Test Suite ---

def run_tests():
    test_cases = [
        (1, 1),   # single square: one trivial tour by convention
        (2, 0),   # knight can't move at all on a 2x2 board
        (3, 0),   # no open knight's tour exists on 3x3
        (4, 0),   # no open knight's tour exists on 4x4
    ]

    for i, (n, expected) in enumerate(test_cases, 1):
        result = count_knights_tours(n)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | count_knights_tours({n}) | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
