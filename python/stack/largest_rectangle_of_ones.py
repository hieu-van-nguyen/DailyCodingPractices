"""
This question was asked by Google.

Given an N by M matrix consisting only of 1's and 0's, find the largest
rectangle containing only 1's and return its area.

For example, given the following matrix:

[[1, 0, 0, 0],
 [1, 0, 1, 1],
 [1, 0, 1, 1],
 [0, 1, 0, 0]]

Return 4
"""


def largest_rectangle_in_histogram(heights):
    """
    Monotonic stack of (start_index, height) with increasing heights.
    When a shorter bar arrives, every taller bar on the stack ends here:
    pop it and measure the rectangle of its height spanning from its
    start to the current position, then let the shorter bar inherit the
    popped bar's start (it extends that far left). A sentinel 0 at the
    end flushes the stack.

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    best = 0
    stack = []
    for i, height in enumerate(heights + [0]):
        start = i
        while stack and stack[-1][1] >= height:
            start, popped_height = stack.pop()
            best = max(best, popped_height * (i - start))
        stack.append((start, height))
    return best


def largest_rectangle(matrix):
    """
    Treat each row as the floor of a histogram: heights[c] is the number
    of consecutive 1s ending at the current row in column c. The largest
    all-1s rectangle has its bottom edge on some row, so the answer is
    the best histogram rectangle over all rows.

    Time Complexity: O(rows * cols)
    Space Complexity: O(cols)
    """
    if not matrix or not matrix[0]:
        return 0

    heights = [0] * len(matrix[0])
    best = 0
    for row in matrix:
        for c, cell in enumerate(row):
            heights[c] = heights[c] + 1 if cell == 1 else 0
        best = max(best, largest_rectangle_in_histogram(heights))
    return best


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([[1, 0, 0, 0],
          [1, 0, 1, 1],
          [1, 0, 1, 1],
          [0, 1, 0, 0]], 4),                      # the 2x2 block beats the 3x1 column
        ([[1, 1, 1, 1, 1]], 5),                   # one wide row
        ([[1], [1], [1], [1], [1], [1]], 6),      # tall thin rectangle
        ([[0, 0], [0, 0]], 0),
        ([[1, 1], [1, 1]], 4),
        ([], 0),
        ([[1, 0, 1, 0, 0],
          [1, 0, 1, 1, 1],
          [1, 1, 1, 1, 1],
          [1, 0, 0, 1, 0]], 6),                   # the classic: 2x3 block
        ([[1, 1, 0], [1, 1, 1], [0, 1, 1]], 4),
    ]

    for i, (matrix, expected) in enumerate(test_cases, 1):
        snapshot = [row[:] for row in matrix]
        result = largest_rectangle(matrix)
        ok = result == expected and matrix == snapshot
        status = "PASS" if ok else "FAIL"
        print(f"Test {i}: {status} | matrix={matrix} | Expected: {expected}, Got: {result}")

    histogram = largest_rectangle_in_histogram([2, 1, 5, 6, 2, 3])
    print(f"Test {len(test_cases) + 1}: {'PASS' if histogram == 10 else 'FAIL'} | histogram [2,1,5,6,2,3] | Expected: 10, Got: {histogram}")


if __name__ == "__main__":
    run_tests()
