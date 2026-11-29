"""
This problem was asked by Google.

You are given an N by M 2D matrix of lowercase letters. Determine the
minimum number of columns that can be removed to ensure that each row is
ordered from top to bottom lexicographically. That is, the letter at
each column is lexicographically later as you go down each row. It does
not matter whether each row itself is ordered lexicographically.

For example, given the following table:

cba
daf
ghi

This is not ordered because of the a in the center. We can remove the
second column to make it ordered:

ca
df
gi

So your function should return 1, since we only needed to remove 1
column.

As another example, given the following table:

abcdef

Your function should return 0, since the rows are already ordered
(there's only one row).

As another example, given the following table:

zyx
wvu
tsr

Your function should return 3, since we would need to remove all the
columns to order it.
"""


def min_column_deletions(rows):
    """
    Each column is independent: a column survives only if, reading it
    top to bottom, every consecutive pair of rows is non-decreasing
    (rows[r][col] <= rows[r + 1][col]). Any column that violates this at
    even one row boundary must be removed. (This is a per-column check,
    not a whole-row lexicographic comparison -- the given examples'
    first two rows can already compare as sorted strings while an
    individual column still goes backwards.)

    Time Complexity: O(rows * cols)
    Space Complexity: O(1)
    """
    if len(rows) <= 1:
        return 0

    num_cols = len(rows[0])
    removals = 0

    for col in range(num_cols):
        for r in range(len(rows) - 1):
            if rows[r][col] > rows[r + 1][col]:
                removals += 1
                break

    return removals


# --- Test Suite ---

def run_tests():
    test_cases = [
        (["cba", "daf", "ghi"], 1),
        (["abcdef"], 0),
        (["zyx", "wvu", "tsr"], 3),
        (["ab", "cd", "ef"], 0),      # already fully ordered
        ([], 0),
    ]

    for i, (rows, expected) in enumerate(test_cases, 1):
        result = min_column_deletions(rows)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | rows={rows} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
