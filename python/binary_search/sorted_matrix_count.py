"""
This problem was asked by Google.

Let A be an N by M matrix in which every row and every column is sorted.

Given i1, j1, i2, and j2, compute the number of elements of M smaller
than M[i1, j1] and larger than M[i2, j2].

For example, given the following matrix:

[[1, 3, 7, 10, 15, 20],
 [2, 6, 9, 14, 22, 25],
 [3, 8, 10, 15, 25, 30],
 [10, 11, 12, 23, 30, 35],
 [20, 25, 30, 35, 40, 45]]

And i1 = 1, j1 = 1, i2 = 3, j2 = 3, return 15 as there are 15 numbers in
the matrix smaller than 6 or greater than 23.

Erratum: counted literally, the example has 14 such numbers -- 4 below 6
(1, 3, 2, 3) and 10 above 23 (25, 25, 30, 30, 35, 25, 30, 35, 40, 45).
The prompt's 15 appears if exactly one boundary value is also counted
(6 itself -> 5 + 10, or 23 itself -> 4 + 11). The default here follows
the wording ("smaller than", "larger than"); `include_low=True`
reproduces the prompt's 15.
"""

import bisect


def count_outside(matrix, i1, j1, i2, j2, include_low=False, include_high=False):
    """
    Counts elements x with x < low or x > high, where low = M[i1][j1] and
    high = M[i2][j2]. (The prompt says "and", but no element can be both
    below low and above high unless low > high, so "or" is the only
    reading that makes the count meaningful.) `include_low` makes the
    first test x <= low and `include_high` makes the second x >= high.

    If the two conditions overlap they cover every element, and the answer
    is N * M: that happens when low > high, or when low == high and at
    least one boundary is included.

    Each count walks a staircase from the top-right corner: because the
    columns are sorted, the number of elements below a threshold can only
    shrink as we go down the rows, so one pointer only moves left. That
    makes each count O(N + M) instead of scanning all N * M elements.

    Time Complexity: O(N + M)
    Space Complexity: O(1)
    """
    if not matrix or not matrix[0]:
        return 0
    low, high = matrix[i1][j1], matrix[i2][j2]
    total = len(matrix) * len(matrix[0])
    if low > high or (low == high and (include_low or include_high)):
        return total

    below = _count_at_most(matrix, low) if include_low else _count_below(matrix, low)
    above = total - (_count_below(matrix, high) if include_high else _count_at_most(matrix, high))
    return below + above


def _count_below(matrix, value):
    """Number of elements strictly less than value, by a staircase walk."""
    count, col = 0, len(matrix[0]) - 1
    for row in matrix:
        while col >= 0 and row[col] >= value:
            col -= 1
        count += col + 1
    return count


def _count_at_most(matrix, value):
    """Number of elements <= value, by a staircase walk."""
    count, col = 0, len(matrix[0]) - 1
    for row in matrix:
        while col >= 0 and row[col] > value:
            col -= 1
        count += col + 1
    return count


def count_outside_bisect(matrix, i1, j1, i2, j2, include_low=False, include_high=False):
    """
    The same count using a binary search in every row, O(N log M): each
    row is sorted, so bisect tells how many of its elements fall below
    `low` and above `high`. Preferable when N is small compared with M.
    """
    low, high = matrix[i1][j1], matrix[i2][j2]
    count = 0
    for row in matrix:
        below = bisect.bisect_right(row, low) if include_low else bisect.bisect_left(row, low)
        above = len(row) - (bisect.bisect_left(row, high) if include_high else bisect.bisect_right(row, high))
        overlap = max(0, below + above - len(row))        # counted by both conditions
        count += below + above - overlap
    return count


def count_outside_brute_force(matrix, i1, j1, i2, j2, include_low=False, include_high=False):
    """Independent oracle: look at every element."""
    low, high = matrix[i1][j1], matrix[i2][j2]
    return sum(1 for row in matrix for x in row
               if (x <= low if include_low else x < low) or (x >= high if include_high else x > high))


# --- Test Suite ---

def run_tests():
    matrix = [[1, 3, 7, 10, 15, 20],
              [2, 6, 9, 14, 22, 25],
              [3, 8, 10, 15, 25, 30],
              [10, 11, 12, 23, 30, 35],
              [20, 25, 30, 35, 40, 45]]

    result = count_outside(matrix, 1, 1, 3, 3)
    print(f"Test 1: {'PASS' if result == 14 else 'FAIL'} | prompt matrix, literal 'smaller than 6 or larger than 23' | Expected: 14, Got: {result}")

    result = count_outside(matrix, 1, 1, 3, 3, include_low=True)
    print(f"Test 2: {'PASS' if result == 15 else 'FAIL'} | counting 6 itself reproduces the prompt's 15 | Expected: 15, Got: {result}")

    result = count_outside(matrix, 1, 1, 3, 3, include_high=True)
    print(f"Test 3: {'PASS' if result == 15 else 'FAIL'} | counting 23 itself also gives 15 | Expected: 15, Got: {result}")

    result = count_outside(matrix, 1, 1, 3, 3, include_low=True, include_high=True)
    print(f"Test 4: {'PASS' if result == 16 else 'FAIL'} | counting both boundaries | Expected: 16, Got: {result}")

    below = _count_below(matrix, 6)
    print(f"Test 5: {'PASS' if below == 4 else 'FAIL'} | elements below 6 are 1, 3, 2, 3 | Expected: 4, Got: {below}")

    result = count_outside(matrix, 3, 3, 1, 1)      # low = 23 is above high = 6: conditions overlap
    print(f"Test 6: {'PASS' if result == 30 else 'FAIL'} | inverted range covers every element | Expected: 30, Got: {result}")

    single = [[7]]
    ok = count_outside(single, 0, 0, 0, 0) == 0 and count_outside(single, 0, 0, 0, 0, include_low=True) == 1
    print(f"Test 7: {'PASS' if ok else 'FAIL'} | a single element: 0 strictly, 1 once a boundary is included")

    result = count_outside([[1, 2, 3, 4, 5]], 0, 1, 0, 3)     # below 2: {1}; above 4: {5}
    print(f"Test 8: {'PASS' if result == 2 else 'FAIL'} | single row | Expected: 2, Got: {result}")

    import random
    rng = random.Random(17)
    bad = []
    for _ in range(400):
        n, m = rng.randint(1, 5), rng.randint(1, 5)
        # Rows and columns both sorted: each cell is at least its upper and left neighbours.
        grid = [[0] * m for _ in range(n)]
        for r in range(n):
            for c in range(m):
                up = grid[r - 1][c] if r else 0
                left = grid[r][c - 1] if c else 0
                grid[r][c] = max(up, left) + rng.randint(0, 3)
        i1, i2 = rng.randrange(n), rng.randrange(n)
        j1, j2 = rng.randrange(m), rng.randrange(m)
        for include_low in (False, True):
            for include_high in (False, True):
                expected = count_outside_brute_force(grid, i1, j1, i2, j2, include_low, include_high)
                if (count_outside(grid, i1, j1, i2, j2, include_low, include_high) != expected
                        or count_outside_bisect(grid, i1, j1, i2, j2, include_low, include_high) != expected):
                    bad.append((grid, i1, j1, i2, j2, include_low, include_high))
    print(f"Test 9: {'PASS' if not bad else 'FAIL'} | 1600 seeded random sorted matrices (all boundary modes, staircase and bisect) match the oracle | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
