"""
This problem was asked by Microsoft.

Given a 2D matrix of characters and a target word, write a function that
returns whether the word can be found in the matrix by going
left-to-right, or up-to-down.

For example, given the following matrix:

[['F', 'A', 'C', 'I'],
 ['O', 'B', 'Q', 'P'],
 ['A', 'N', 'O', 'B'],
 ['M', 'A', 'S', 'S']]

and the target word 'FOAM', you should return true, since it's the
leftmost column. Similarly, given the target word 'MASS', you should
return true, since it's the last row.
"""


def word_search(matrix, word):
    """
    Only two directions are allowed -- left-to-right along a row, or
    top-to-bottom along a column (no reverse, no diagonal) -- so the
    whole matrix reduces to a set of row-strings and column-strings, and
    the question becomes a plain substring check against each one.

    Time Complexity: O(rows * cols), to build the row/column strings;
    substring search is linear in string length
    Space Complexity: O(rows * cols), for the row/column strings
    """
    if not matrix or not matrix[0]:
        return False

    rows = len(matrix)
    cols = len(matrix[0])

    for row in matrix:
        if word in ''.join(row):
            return True

    for c in range(cols):
        column = ''.join(matrix[r][c] for r in range(rows))
        if word in column:
            return True

    return False


# --- Test Suite ---

def run_tests():
    matrix = [
        ['F', 'A', 'C', 'I'],
        ['O', 'B', 'Q', 'P'],
        ['A', 'N', 'O', 'B'],
        ['M', 'A', 'S', 'S'],
    ]

    test_cases = [
        (matrix, 'FOAM', True),    # leftmost column, top-to-bottom
        (matrix, 'MASS', True),    # last row, left-to-right
        (matrix, 'ACIP', False),   # not a contiguous straight run
        (matrix, 'MAOF', False),   # 'FOAM' spelled backwards -- must NOT match (no reverse)
        (matrix, 'BQ', True),      # contiguous substring within row 1
        (matrix, 'XYZ', False),    # not present at all
    ]

    for i, (m, word, expected) in enumerate(test_cases, 1):
        result = word_search(m, word)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | word={word!r} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
