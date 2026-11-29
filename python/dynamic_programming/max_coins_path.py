"""
This question was asked by Zillow.

You are given a 2-d matrix where each cell represents number of coins in
that cell. Assuming we start at matrix[0][0], and can only move right or
down, find the maximum number of coins you can collect by the bottom
right corner.

For example, in this matrix

0 3 1 1
2 0 0 4
1 5 3 1

The most we can collect is 0 + 2 + 1 + 5 + 3 + 1 = 12 coins.
"""


def max_coins(matrix):
    """
    The best total for reaching a cell is that cell's coins plus the
    better of the totals for the cell above and the cell to the left
    (the only two cells you can arrive from). A single rolling row is
    enough because each row depends only on the previous one. The input
    matrix is not modified.

    Time Complexity: O(rows * cols)
    Space Complexity: O(cols)
    """
    if not matrix or not matrix[0]:
        return 0

    cols = len(matrix[0])
    best = [0] * cols

    for r, row in enumerate(matrix):
        for c in range(cols):
            if r == 0 and c == 0:
                best[c] = row[c]
            elif r == 0:
                best[c] = best[c - 1] + row[c]
            elif c == 0:
                best[c] = best[c] + row[c]
            else:
                best[c] = max(best[c], best[c - 1]) + row[c]

    return best[-1]


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([[0, 3, 1, 1], [2, 0, 0, 4], [1, 5, 3, 1]], 12),
        ([[5]], 5),
        ([[1, 2, 3]], 6),              # single row
        ([[1], [2], [3]], 6),          # single column
        ([], 0),
        ([[0, 0], [0, 0]], 0),
        ([[1, 2], [5, 1]], 7),         # down-then-right beats right-then-down
    ]

    test_number = 0
    for matrix, expected in test_cases:
        test_number += 1
        result = max_coins(matrix)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {test_number}: {status} | matrix={matrix} | Expected: {expected}, Got: {result}")

    test_number += 1
    matrix = [[0, 3, 1, 1], [2, 0, 0, 4], [1, 5, 3, 1]]
    snapshot = [row[:] for row in matrix]
    max_coins(matrix)
    status = "PASS" if matrix == snapshot else "FAIL"
    print(f"Test {test_number}: {status} | input matrix is not modified")


if __name__ == "__main__":
    run_tests()
