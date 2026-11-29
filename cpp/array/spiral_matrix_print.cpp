/*
 * This problem was asked by Amazon.
 *
 * Given a N by M matrix of numbers, print out the matrix in a clockwise
 * spiral.
 *
 * For example, given the following matrix:
 *
 * [[1,  2,  3,  4,  5],
 *  [6,  7,  8,  9,  10],
 *  [11, 12, 13, 14, 15],
 *  [16, 17, 18, 19, 20]]
 *
 * You should print out the following:
 *
 * 1
 * 2
 * 3
 * 4
 * 5
 * 10
 * 15
 * 20
 * 19
 * 18
 * 17
 * 16
 * 11
 * 6
 * 7
 * 8
 * 9
 * 14
 * 13
 * 12
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <vector>

using Matrix = std::vector<std::vector<int32_t>>;

// Bounds-checked matrix[r][c] (Java's ArrayIndexOutOfBoundsException -> std::out_of_range).
static int32_t cell(const Matrix& matrix, int32_t r, int32_t c) {
    return matrix.at(static_cast<size_t>(r)).at(static_cast<size_t>(c));
}

/**
 * Maintain four shrinking boundaries (top, bottom, left, right). Traverse the current top row
 * left-to-right, the current right column top-to-bottom, the current bottom row right-to-left, and the
 * current left column bottom-to-top, then shrink each boundary inward by one and repeat until the
 * boundaries cross.
 *
 * <p>Returns the values in spiral order as a list (printing them one per line is then trivial). A matrix
 * with no rows or empty rows gives an empty list. All rows are assumed to have the same length as the
 * first row (a shorter row would raise std::out_of_range).
 *
 * <p>Time Complexity: O(n * m)
 * <p>Space Complexity: O(n * m) for the output list (O(1) extra otherwise)
 */
std::vector<int32_t> spiralOrder(const Matrix& matrix) {
    std::vector<int32_t> result;
    if (matrix.empty() || matrix[0].empty()) {
        return result;
    }

    int32_t top = 0;
    int32_t bottom = static_cast<int32_t>(matrix.size()) - 1;
    int32_t left = 0;
    int32_t right = static_cast<int32_t>(matrix[0].size()) - 1;

    while (top <= bottom && left <= right) {
        for (int32_t c = left; c <= right; c++) {
            result.push_back(cell(matrix, top, c));
        }
        top++;

        for (int32_t r = top; r <= bottom; r++) {
            result.push_back(cell(matrix, r, right));
        }
        right--;

        if (top <= bottom) {
            for (int32_t c = right; c >= left; c--) {
                result.push_back(cell(matrix, bottom, c));
            }
            bottom--;
        }

        if (left <= right) {
            for (int32_t r = bottom; r >= top; r--) {
                result.push_back(cell(matrix, r, left));
            }
            left++;
        }
    }

    return result;
}

// --- Test Suite ---

// Java's List.toString: [1, 2, 3].
static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", values[i]);
    }
    return out + "]";
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const Matrix matrix = {
        {1, 2, 3, 4, 5},
        {6, 7, 8, 9, 10},
        {11, 12, 13, 14, 15},
        {16, 17, 18, 19, 20},
    };
    const std::vector<int32_t> expected = {1, 2, 3, 4, 5, 10, 15, 20, 19, 18, 17, 16, 11, 6, 7, 8, 9, 14, 13, 12};
    const std::vector<int32_t> result = spiralOrder(matrix);
    check(1, result == expected, std::format("4x5 matrix | Expected: {}, Got: {}", fmt(expected), fmt(result)));

    const Matrix square = {{1, 2}, {3, 4}};
    const std::vector<int32_t> result2 = spiralOrder(square);
    check(2, result2 == std::vector<int32_t>{1, 2, 4, 3},
          std::format("2x2 matrix | Expected: [1, 2, 4, 3], Got: {}", fmt(result2)));

    const Matrix singleRow = {{1, 2, 3}};
    const std::vector<int32_t> result3 = spiralOrder(singleRow);
    check(3, result3 == std::vector<int32_t>{1, 2, 3},
          std::format("Single row | Expected: [1, 2, 3], Got: {}", fmt(result3)));

    const Matrix singleCol = {{1}, {2}, {3}};
    const std::vector<int32_t> result4 = spiralOrder(singleCol);
    check(4, result4 == std::vector<int32_t>{1, 2, 3},
          std::format("Single column | Expected: [1, 2, 3], Got: {}", fmt(result4)));

    const std::vector<int32_t> result5 = spiralOrder(Matrix{});
    check(5, result5.empty(), std::format("Empty matrix | Expected: [], Got: {}", fmt(result5)));

    return failures > 0 ? 1 : 0;
}
