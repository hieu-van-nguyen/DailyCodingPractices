r"""
This problem was asked by Stitch Fix.

Pascal's triangle is a triangular array of integers constructed with the
following formula:

- The first row consists of the number 1.
- For each subsequent row, each element is the sum of the numbers directly
  above it, on either side.

For example, here are the first few rows:

    1
   1 1
  1 2 1
 1 3 3 1
1 4 6 4 1

Given an input k, return the kth row of Pascal's triangle.

Bonus: Can you do this using only O(k) space?
"""


def pascal_row(k):
    """
    Rows are numbered from 1, as in the prompt: row 1 is [1], row 2 is
    [1, 1], row 5 is [1, 4, 6, 4, 1]. (The common 0-indexed convention
    would call that row 4.)

    O(k) space, no stored triangle: keep one list and turn row r into row
    r + 1 in place. Append a 0, then walk from the right, adding each
    element's left neighbour into it (row[j] += row[j - 1]). Going right
    to left means row[j - 1] is still last row's value when it is used.

    Raises ValueError for k < 1.

    Time Complexity: O(k^2)
    Space Complexity: O(k)
    """
    if k < 1:
        raise ValueError("k must be at least 1")
    row = [1]
    for _ in range(k - 1):
        row.append(0)
        for j in range(len(row) - 1, 0, -1):
            row[j] += row[j - 1]
    return row


def pascal_row_by_formula(k):
    """
    The same row in O(k) time and space from the binomial coefficients:
    entry j of row k is C(k - 1, j), and each coefficient follows from the
    previous one, C(n, j + 1) = C(n, j) * (n - j) / (j + 1), an exact integer
    division at every step.
    """
    if k < 1:
        raise ValueError("k must be at least 1")
    n = k - 1
    row = [1]
    for j in range(n):
        row.append(row[-1] * (n - j) // (j + 1))
    return row


def pascal_triangle(rows):
    """Independent oracle: the whole triangle built row by row from the prompt's rule."""
    triangle = [[1]]
    for _ in range(rows - 1):
        previous = triangle[-1]
        triangle.append([1] + [previous[i] + previous[i + 1] for i in range(len(previous) - 1)] + [1])
    return triangle


# --- Test Suite ---

def run_tests():
    expected_rows = [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1]]
    for k, expected in enumerate(expected_rows, start=1):
        result = pascal_row(k)
        print(f"Test {k}: {'PASS' if result == expected else 'FAIL'} | row {k} (the prompt's triangle) | Expected: {expected}, Got: {result}")

    result = pascal_row(6)
    print(f"Test 6: {'PASS' if result == [1, 5, 10, 10, 5, 1] else 'FAIL'} | row 6 | Got: {result}")

    triangle = pascal_triangle(40)
    ok = all(pascal_row(k) == triangle[k - 1] == pascal_row_by_formula(k) for k in range(1, 41))
    print(f"Test 7: {'PASS' if ok else 'FAIL'} | rows 1-40 equal the full triangle and the binomial formula")

    ok = all(sum(pascal_row(k)) == 2 ** (k - 1) and pascal_row(k) == pascal_row(k)[::-1] for k in range(1, 30))
    print(f"Test 8: {'PASS' if ok else 'FAIL'} | each row sums to 2^(k-1) and is symmetric")

    k = 1001
    row = pascal_row_by_formula(k)
    ok = sum(row) == 2 ** 1000 and row == pascal_row(k) and row[500] == __import__("math").comb(1000, 500)
    print(f"Test 9: {'PASS' if ok else 'FAIL'} | row 1001: both methods agree, sum 2^1000, middle entry C(1000, 500)")

    errors = []
    for function in (pascal_row, pascal_row_by_formula):
        for bad in (0, -3):
            try:
                function(bad)
                errors.append((function.__name__, bad))
            except ValueError:
                pass
    print(f"Test 10: {'PASS' if not errors else 'FAIL'} | k < 1 raises ValueError in both versions | Accepted: {errors}")


if __name__ == "__main__":
    run_tests()
