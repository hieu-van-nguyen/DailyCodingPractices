"""
This problem was asked by Facebook.

There is an N by M matrix of zeroes. Given N and M, write a function to
count the number of ways of starting at the top-left corner and getting
to the bottom-right corner. You can only move right or down.

For example, given a 2 by 2 matrix, you should return 2, since there are
two ways to get to the bottom-right:

Right, then down
Down, then right
Given a 5 by 5 matrix, there are 70 ways to get to the bottom-right.
"""


def unique_paths(n, m):
    """
    The number of ways to reach cell (r, c) is the number of ways to
    reach the cell above it plus the number of ways to reach the cell to
    its left (those are the only two moves that lead here). Row 0 and
    column 0 can only be reached one way each (a straight line of rights
    or downs), seeding the DP.

    Only the previous row is ever needed, so the table collapses to a
    single rolling row of width m.

    Time Complexity: O(n * m)
    Space Complexity: O(m)
    """
    row = [1] * m
    for _ in range(1, n):
        for c in range(1, m):
            row[c] += row[c - 1]
    return row[-1]


# --- Test Suite ---

def run_tests():
    test_cases = [
        (2, 2, 2),
        (5, 5, 70),
        (1, 1, 1),      # single cell, already at destination
        (1, 5, 1),      # single row -- only one path (all rights)
        (5, 1, 1),      # single column -- only one path (all downs)
        (3, 7, 28),     # C(8,2) = 28
    ]

    for i, (n, m, expected) in enumerate(test_cases, 1):
        result = unique_paths(n, m)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | unique_paths({n}, {m}) | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
