"""
This problem was asked by Google.

In linear algebra, a Toeplitz matrix is one in which the elements on any
given diagonal from top left to bottom right are identical.

Here is an example:

1 2 3 4 8
5 1 2 3 4
4 5 1 2 3
7 4 5 1 2

Write a program to determine whether a given input is a Toeplitz matrix
"""


def is_toeplitz(matrix):
    """
    A diagonal from top-left to bottom-right is a chain of cells
    (r, c), (r + 1, c + 1), (r + 2, c + 2), ..., and all of its elements
    are equal exactly when every cell equals the one diagonally above and
    to its left. So it is enough to compare each cell (except those in the
    first row and first column, which have no such neighbour) with
    matrix[r - 1][c - 1]; equality is transitive along the chain.

    `matrix` is a list of equally long rows. Empty matrices (no rows or
    empty rows) have no diagonals to disagree and count as Toeplitz. Rows
    of different lengths raise ValueError, since it would not be a matrix.

    Time Complexity: O(rows * cols)
    Space Complexity: O(1)
    """
    if len({len(row) for row in matrix}) > 1:
        raise ValueError("all rows must have the same length")
    for r in range(1, len(matrix)):
        for c in range(1, len(matrix[r])):
            if matrix[r][c] != matrix[r - 1][c - 1]:
                return False
    return True


def is_toeplitz_by_diagonals(matrix):
    """Independent oracle: gather the values on each diagonal (r - c is constant along it) and check that each diagonal holds one value."""
    diagonals = {}
    for r, row in enumerate(matrix):
        for c, value in enumerate(row):
            diagonals.setdefault(r - c, set()).add(value)
    return all(len(values) == 1 for values in diagonals.values())


# --- Test Suite ---

def run_tests():
    prompt = [[1, 2, 3, 4, 8],
              [5, 1, 2, 3, 4],
              [4, 5, 1, 2, 3],
              [7, 4, 5, 1, 2]]
    print(f"Test 1: {'PASS' if is_toeplitz(prompt) is True else 'FAIL'} | prompt example | Expected: True")

    broken = [row[:] for row in prompt]
    broken[3][4] = 9
    print(f"Test 2: {'PASS' if is_toeplitz(broken) is False else 'FAIL'} | one wrong element on the main diagonal run | Expected: False")

    test_cases = [
        ("no rows", [], True),
        ("empty rows", [[], []], True),
        ("single cell", [[7]], True),
        ("single row", [[1, 2, 3]], True),
        ("single column", [[1], [2], [3]], True),
        ("constant matrix", [[4, 4], [4, 4], [4, 4]], True),
        ("identity-like", [[1, 0, 0], [0, 1, 0], [0, 0, 1]], True),
        ("constant along anti-diagonals only", [[1, 2, 3], [2, 3, 4]], False),
        ("corner mismatch", [[1, 2], [3, 4]], False),
        ("different value only far down", [[1, 2, 3], [4, 1, 2], [5, 4, 1], [6, 5, 9]], False),
        ("strings", [["a", "b"], ["c", "a"]], True),
    ]
    test_number = 2
    for name, matrix, expected in test_cases:
        test_number += 1
        result = is_toeplitz(matrix)
        print(f"Test {test_number}: {'PASS' if result is expected and result == is_toeplitz_by_diagonals(matrix) else 'FAIL'} | {name} | Expected: {expected}, Got: {result}")

    test_number += 1
    try:
        is_toeplitz([[1, 2], [3]])
        print(f"Test {test_number}: FAIL | ragged rows | Expected: ValueError")
    except ValueError:
        print(f"Test {test_number}: PASS | rows of different lengths raise ValueError")

    import random
    test_number += 1
    rng = random.Random(128)
    bad, positives, negatives = [], 0, 0
    for _ in range(2000):
        rows, cols = rng.randint(0, 5), rng.randint(0, 5)
        if rng.random() < 0.5:
            first = [rng.randint(0, 2) for _ in range(rows + cols)]          # build a genuine Toeplitz matrix from its diagonals
            matrix = [[first[r - c + cols] for c in range(cols)] for r in range(rows)]
            if rows and cols and rng.random() < 0.5:
                matrix[rng.randrange(rows)][rng.randrange(cols)] = rng.randint(0, 2)       # sometimes damage one cell
        else:
            matrix = [[rng.randint(0, 2) for _ in range(cols)] for _ in range(rows)]
        result = is_toeplitz(matrix)
        positives += result
        negatives += not result
        if result != is_toeplitz_by_diagonals(matrix):
            bad.append(matrix)
    ok = not bad and positives > 200 and negatives > 200
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | 2000 seeded random matrices (genuine, damaged and random) match the diagonal-grouping oracle ({positives} Toeplitz, {negatives} not) | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
