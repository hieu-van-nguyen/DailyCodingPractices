"""
This problem was asked by Wayfair.

You are given a 2 x N board, and instructed to completely cover the board
with the following shapes:

Dominoes, or 2 x 1 rectangles.
Trominoes, or L-shapes.
For example, if N = 4, here is one possible configuration, where A is a
domino, and B and C are trominoes.

A B B C
A B C C
Given an integer N, determine in how many ways this task is possible.
"""


def count_tilings(n):
    """
    Let f(n) be the number of ways to tile a 2 x n board (dominoes may lie
    flat or upright, trominoes may be turned any of four ways; the letters
    A, B, C in the prompt are only labels, so tilings that differ just in
    the naming are the same). Look at the leftmost column:
      - an upright domino covers it:              f(n - 1) ways for the rest;
      - two flat dominoes cover the first two
        columns:                                  f(n - 2);
      - otherwise a tromino covers it. Its extra cell sticks into column 2,
        and the cell next to that extra cell can only be filled by a flat
        domino sticking out further (or by a closing tromino). The forced
        shape is: a tromino, then k >= 0 staggered flat dominoes, then a
        closing tromino, which fills a 2 x (k + 3) block in exactly 2 ways
        (the mirror image), leaving f(n - 3 - k): 2 * (f(n-3) + ... + f(0)).
    So f(n) = f(n-1) + f(n-2) + 2 * (f(n-3) + ... + f(0)). Subtracting
    that same formula written for n - 1 collapses it to
        f(n) = 2 * f(n - 1) + f(n - 3),   f(0) = 1, f(1) = 1, f(2) = 2,
    giving 1, 2, 5, 11, 24, 53, 117, ... for n = 1, 2, 3, ...; the prompt's
    board has f(4) = 11 tilings.

    n = 0 (an empty board) has exactly one tiling; negative n raises
    ValueError. Results are exact big integers.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    if n < 0:
        raise ValueError("n must not be negative")
    a, b, c = 1, 1, 2                       # f(0), f(1), f(2)
    if n < 3:
        return (a, b, c)[n]
    for _ in range(3, n + 1):
        a, b, c = b, c, 2 * c + a
    return c


# The pieces as sets of (row, column) cells.
PIECES = [
    {(0, 0), (1, 0)},                                  # upright domino
    {(0, 0), (0, 1)},                                  # flat domino (one shape: the row it lies in is decided by the position)
    {(0, 0), (0, 1), (1, 0)},                          # L-trominoes in all four turnings
    {(0, 0), (0, 1), (1, 1)},
    {(0, 0), (1, 0), (1, 1)},
    {(0, 1), (1, 0), (1, 1)},
]


def count_tilings_by_search(n):
    """
    Independent oracle: backtracking over the actual board. Take the first
    empty cell (scanning column by column, top before bottom) and try every
    piece in every position that covers exactly that cell as its first
    cell; count the ways to complete the board.
    """
    def first_cell(cells):
        return min(cells, key=lambda cell: (cell[1], cell[0]))

    def search(filled):
        free = [(r, c) for c in range(n) for r in range(2) if (r, c) not in filled]
        if not free:
            return 1
        target = free[0]
        total = 0
        for piece in PIECES:
            anchor = first_cell(piece)
            shift = (target[0] - anchor[0], target[1] - anchor[1])
            cells = {(r + shift[0], c + shift[1]) for r, c in piece}
            if all(0 <= r < 2 and 0 <= c < n and (r, c) not in filled for r, c in cells):
                total += search(filled | cells)
        return total

    return search(frozenset())


# --- Test Suite ---

def run_tests():
    result = count_tilings(4)
    print(f"Test 1: {'PASS' if result == 11 else 'FAIL'} | the prompt's 2 x 4 board | Expected: 11, Got: {result}")

    sequence = [count_tilings(n) for n in range(0, 11)]
    print(f"Test 2: {'PASS' if sequence[:8] == [1, 1, 2, 5, 11, 24, 53, 117] else 'FAIL'} | the first terms 1, 1, 2, 5, 11, 24, 53, 117 | Got: {sequence}")

    bad = [n for n in range(0, 9) if count_tilings(n) != count_tilings_by_search(n)]
    print(f"Test 3: {'PASS' if not bad else 'FAIL'} | n = 0..8 equals exhaustive placement of every piece on the real board | Bad: {bad}")

    bad = [n for n in range(3, 60) if count_tilings(n) != count_tilings(n - 1) + count_tilings(n - 2) + 2 * sum(count_tilings(k) for k in range(0, n - 2))]
    print(f"Test 4: {'PASS' if not bad else 'FAIL'} | the closed recurrence agrees with f(n) = f(n-1) + f(n-2) + 2 * (f(n-3) + ... + f(0)) up to n = 59 | Bad: {bad[:3]}")

    print(f"Test 5: {'PASS' if count_tilings(0) == 1 and count_tilings(1) == 1 and count_tilings(2) == 2 else 'FAIL'} | tiny boards: an empty board has one tiling, 2 x 1 one, 2 x 2 two (two upright, two flat)")

    value = count_tilings(1000)
    print(f"Test 6: {'PASS' if value > 10 ** 300 and value == 2 * count_tilings(999) + count_tilings(997) else 'FAIL'} | n = 1000 is an exact {len(str(value))}-digit integer")

    try:
        count_tilings(-1)
        print("Test 7: FAIL | n = -1 | Expected: ValueError")
    except ValueError:
        print("Test 7: PASS | negative n raises ValueError")


if __name__ == "__main__":
    run_tests()
