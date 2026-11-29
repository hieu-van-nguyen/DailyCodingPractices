"""
This problem was asked by Microsoft.

You have an N by N board. Write a function that, given N, returns the
number of possible arrangements of the board where N queens can be placed
on the board without threatening each other, i.e. no two queens share the
same row, column, or diagonal.
"""


def count_n_queens(n):
    """
    Backtracking, placing one queen per row. Since no two queens can
    share a row by construction, only columns and the two diagonal
    directions need to be tracked; a queen at (row, col) lies on the
    diagonal (row - col) and anti-diagonal (row + col), so a set for each
    gives O(1) conflict checks.

    Time Complexity: O(n!) worst case (bounded further by pruning)
    Space Complexity: O(n) for the tracking sets and recursion stack
    """
    if n <= 0:
        return 0

    columns = set()
    diagonals = set()
    anti_diagonals = set()
    count = [0]

    def backtrack(row):
        if row == n:
            count[0] += 1
            return

        for col in range(n):
            diag = row - col
            anti_diag = row + col
            if col in columns or diag in diagonals or anti_diag in anti_diagonals:
                continue

            columns.add(col)
            diagonals.add(diag)
            anti_diagonals.add(anti_diag)

            backtrack(row + 1)

            columns.remove(col)
            diagonals.remove(diag)
            anti_diagonals.remove(anti_diag)

    backtrack(0)
    return count[0]


# --- Test Suite ---

def run_tests():
    test_cases = [
        (1, 1),
        (2, 0),
        (3, 0),
        (4, 2),
        (5, 10),
        (8, 92),
    ]

    for i, (n, expected) in enumerate(test_cases, 1):
        result = count_n_queens(n)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | n={n} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
