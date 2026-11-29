"""
This problem was asked by Amazon.

Given a N by M matrix of numbers, print out the matrix in a clockwise
spiral.

For example, given the following matrix:

[[1,  2,  3,  4,  5],
 [6,  7,  8,  9,  10],
 [11, 12, 13, 14, 15],
 [16, 17, 18, 19, 20]]

You should print out the following:

1
2
3
4
5
10
15
20
19
18
17
16
11
6
7
8
9
14
13
12
"""


def spiral_order(matrix):
    """
    Maintain four shrinking boundaries (top, bottom, left, right).
    Traverse the current top row left-to-right, the current right
    column top-to-bottom, the current bottom row right-to-left, and the
    current left column bottom-to-top, then shrink each boundary inward
    by one and repeat until the boundaries cross.

    Time Complexity: O(n * m)
    Space Complexity: O(n * m) for the output list (O(1) extra otherwise)
    """
    if not matrix or not matrix[0]:
        return []

    result = []
    top, bottom = 0, len(matrix) - 1
    left, right = 0, len(matrix[0]) - 1

    while top <= bottom and left <= right:
        for c in range(left, right + 1):
            result.append(matrix[top][c])
        top += 1

        for r in range(top, bottom + 1):
            result.append(matrix[r][right])
        right -= 1

        if top <= bottom:
            for c in range(right, left - 1, -1):
                result.append(matrix[bottom][c])
            bottom -= 1

        if left <= right:
            for r in range(bottom, top - 1, -1):
                result.append(matrix[r][left])
            left += 1

    return result


# --- Test Suite ---

def run_tests():
    matrix = [
        [1, 2, 3, 4, 5],
        [6, 7, 8, 9, 10],
        [11, 12, 13, 14, 15],
        [16, 17, 18, 19, 20],
    ]
    expected = [1, 2, 3, 4, 5, 10, 15, 20, 19, 18, 17, 16, 11, 6, 7, 8, 9, 14, 13, 12]
    result = spiral_order(matrix)
    print(f"Test 1: {'PASS' if result == expected else 'FAIL'} | 4x5 matrix | Expected: {expected}, Got: {result}")

    square = [[1, 2], [3, 4]]
    result2 = spiral_order(square)
    print(f"Test 2: {'PASS' if result2 == [1, 2, 4, 3] else 'FAIL'} | 2x2 matrix | Expected: [1, 2, 4, 3], Got: {result2}")

    single_row = [[1, 2, 3]]
    result3 = spiral_order(single_row)
    print(f"Test 3: {'PASS' if result3 == [1, 2, 3] else 'FAIL'} | Single row | Expected: [1, 2, 3], Got: {result3}")

    single_col = [[1], [2], [3]]
    result4 = spiral_order(single_col)
    print(f"Test 4: {'PASS' if result4 == [1, 2, 3] else 'FAIL'} | Single column | Expected: [1, 2, 3], Got: {result4}")

    result5 = spiral_order([])
    print(f"Test 5: {'PASS' if result5 == [] else 'FAIL'} | Empty matrix | Expected: [], Got: {result5}")


if __name__ == "__main__":
    run_tests()
