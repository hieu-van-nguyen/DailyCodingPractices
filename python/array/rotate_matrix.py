"""
This problem was asked by Facebook.

Given an N by N matrix, rotate it by 90 degrees clockwise.

For example, given the following matrix:

[[1, 2, 3],
 [4, 5, 6],
 [7, 8, 9]]

you should return:

[[7, 4, 1],
 [8, 5, 2],
 [9, 6, 3]]

Follow-up: What if you couldn't use any extra space?
"""


def rotate_clockwise(matrix):
    """
    With extra space: reading the original column by column from the
    bottom row up gives each new row. In Python that is
    zip(*reversed(matrix)). The input is not modified.

    Time Complexity: O(n^2)
    Space Complexity: O(n^2)
    """
    return [list(row) for row in zip(*reversed(matrix))]


def rotate_clockwise_in_place(matrix):
    """
    Follow-up, no extra space: rotate one square "ring" at a time. For
    each position (i, j) on the top edge of a ring, move four cells
    around the ring in a cycle (top <- left <- bottom <- right <- top),
    using a single temporary variable. Each ring layer is handled
    independently, working from the outside in.

    Mutates `matrix` and returns it.

    Time Complexity: O(n^2)
    Space Complexity: O(1)
    """
    n = len(matrix)
    for layer in range(n // 2):
        first, last = layer, n - 1 - layer
        for i in range(first, last):
            offset = i - first
            top = matrix[first][i]
            matrix[first][i] = matrix[last - offset][first]            # left   -> top
            matrix[last - offset][first] = matrix[last][last - offset]  # bottom -> left
            matrix[last][last - offset] = matrix[i][last]              # right  -> bottom
            matrix[i][last] = top                                       # top    -> right
    return matrix


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([[1, 2, 3], [4, 5, 6], [7, 8, 9]], [[7, 4, 1], [8, 5, 2], [9, 6, 3]]),
        ([[1]], [[1]]),
        ([[1, 2], [3, 4]], [[3, 1], [4, 2]]),
        ([], []),
        ([[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16]],
         [[13, 9, 5, 1], [14, 10, 6, 2], [15, 11, 7, 3], [16, 12, 8, 4]]),
        ([[1, 2, 3, 4, 5], [6, 7, 8, 9, 10], [11, 12, 13, 14, 15], [16, 17, 18, 19, 20], [21, 22, 23, 24, 25]],
         [[21, 16, 11, 6, 1], [22, 17, 12, 7, 2], [23, 18, 13, 8, 3], [24, 19, 14, 9, 4], [25, 20, 15, 10, 5]]),
    ]

    test_number = 0
    for matrix, expected in test_cases:
        test_number += 1
        snapshot = [row[:] for row in matrix]
        result = rotate_clockwise(matrix)
        ok = result == expected and matrix == snapshot
        status = "PASS" if ok else "FAIL"
        print(f"Test {test_number}: {status} | copy version, n={len(matrix)} | Expected: {expected}, Got: {result}")

    for matrix, expected in test_cases:
        test_number += 1
        target = [row[:] for row in matrix]
        result = rotate_clockwise_in_place(target)
        ok = result == expected and result is target
        status = "PASS" if ok else "FAIL"
        print(f"Test {test_number}: {status} | in-place version, n={len(matrix)} (same object returned) | Expected: {expected}, Got: {result}")

    # Four quarter-turns must give back the original.
    test_number += 1
    original = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
    turned = [row[:] for row in original]
    for _ in range(4):
        rotate_clockwise_in_place(turned)
    print(f"Test {test_number}: {'PASS' if turned == original else 'FAIL'} | four in-place rotations restore the matrix | Got: {turned}")


if __name__ == "__main__":
    run_tests()
