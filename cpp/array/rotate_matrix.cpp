/*
 * This problem was asked by Facebook.
 *
 * Given an N by N matrix, rotate it by 90 degrees clockwise.
 *
 * For example, given the following matrix:
 *
 * [[1, 2, 3],
 *  [4, 5, 6],
 *  [7, 8, 9]]
 *
 * you should return:
 *
 * [[7, 4, 1],
 *  [8, 5, 2],
 *  [9, 6, 3]]
 *
 * Follow-up: What if you couldn't use any extra space?
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

using Matrix = std::vector<std::vector<int32_t>>;

/**
 * With extra space: reading the original column by column from the bottom row up gives each new row
 * (new[c][r] = old[rows - 1 - r][c]). The input is not modified. Works for any rectangular matrix
 * (the result is cols x rows); an empty matrix gives an empty matrix.
 *
 * <p>Throws std::invalid_argument if the rows have different lengths.
 *
 * <p>Time Complexity: O(n^2)
 * <p>Space Complexity: O(n^2)
 */
Matrix rotateClockwise(const Matrix& matrix) {
    const size_t rows = matrix.size();
    if (rows == 0) {
        return {};
    }
    const size_t cols = matrix[0].size();
    for (const std::vector<int32_t>& row : matrix) {
        if (row.size() != cols) {
            throw std::invalid_argument("all rows must have the same length");
        }
    }
    Matrix result(cols, std::vector<int32_t>(rows));
    for (size_t r = 0; r < rows; r++) {
        for (size_t c = 0; c < cols; c++) {
            result[c][r] = matrix[rows - 1 - r][c];
        }
    }
    return result;
}

/**
 * Follow-up, no extra space: rotate one square "ring" at a time. For each position (i, j) on the top edge
 * of a ring, move four cells around the ring in a cycle (top <- left <- bottom <- right <- top),
 * using a single temporary variable. Each ring layer is handled independently, working from the outside in.
 *
 * <p>Mutates {@code matrix} and returns it (a reference to the argument). Throws std::invalid_argument if
 * the matrix is not square.
 *
 * <p>Time Complexity: O(n^2)
 * <p>Space Complexity: O(1)
 */
Matrix& rotateClockwiseInPlace(Matrix& matrix) {
    const size_t n = matrix.size();
    for (const std::vector<int32_t>& row : matrix) {
        if (row.size() != n) {
            throw std::invalid_argument("matrix must be square");
        }
    }
    for (size_t layer = 0; layer < n / 2; layer++) {
        const size_t first = layer;
        const size_t last = n - 1 - layer;
        for (size_t i = first; i < last; i++) {
            const size_t offset = i - first;
            const int32_t top = matrix[first][i];
            matrix[first][i] = matrix[last - offset][first];             // left   -> top
            matrix[last - offset][first] = matrix[last][last - offset];  // bottom -> left
            matrix[last][last - offset] = matrix[i][last];               // right  -> bottom
            matrix[i][last] = top;                                       // top    -> right
        }
    }
    return matrix;
}

// --- Test Suite ---

// Java's Arrays.deepToString: [[1, 2], [3, 4]].
static std::string deepToString(const Matrix& matrix) {
    std::string out = "[";
    for (size_t r = 0; r < matrix.size(); ++r) {
        if (r > 0) {
            out += ", ";
        }
        out += "[";
        for (size_t c = 0; c < matrix[r].size(); ++c) {
            if (c > 0) {
                out += ", ";
            }
            out += std::format("{}", matrix[r][c]);
        }
        out += "]";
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
    const std::vector<Matrix> matrices = {
        {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}},
        {{1}},
        {{1, 2}, {3, 4}},
        {},
        {{1, 2, 3, 4}, {5, 6, 7, 8}, {9, 10, 11, 12}, {13, 14, 15, 16}},
        {{1, 2, 3, 4, 5}, {6, 7, 8, 9, 10}, {11, 12, 13, 14, 15}, {16, 17, 18, 19, 20}, {21, 22, 23, 24, 25}},
    };
    const std::vector<Matrix> expecteds = {
        {{7, 4, 1}, {8, 5, 2}, {9, 6, 3}},
        {{1}},
        {{3, 1}, {4, 2}},
        {},
        {{13, 9, 5, 1}, {14, 10, 6, 2}, {15, 11, 7, 3}, {16, 12, 8, 4}},
        {{21, 16, 11, 6, 1}, {22, 17, 12, 7, 2}, {23, 18, 13, 8, 3}, {24, 19, 14, 9, 4}, {25, 20, 15, 10, 5}},
    };

    int number = 0;
    for (size_t i = 0; i < matrices.size(); i++) {
        number++;
        const Matrix& matrix = matrices[i];
        const Matrix snapshot = matrix;
        const Matrix result = rotateClockwise(matrix);
        const bool ok = result == expecteds[i] && matrix == snapshot;
        check(number, ok,
              std::format("copy version, n={} | Expected: {}, Got: {}", matrix.size(), deepToString(expecteds[i]),
                          deepToString(result)));
    }

    for (size_t i = 0; i < matrices.size(); i++) {
        number++;
        Matrix target = matrices[i];
        const Matrix& result = rotateClockwiseInPlace(target);
        const bool ok = result == expecteds[i] && &result == &target;
        check(number, ok,
              std::format("in-place version, n={} (same object returned) | Expected: {}, Got: {}", matrices[i].size(),
                          deepToString(expecteds[i]), deepToString(result)));
    }

    // Four quarter-turns must give back the original.
    number++;
    const Matrix original = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}};
    Matrix turned = original;
    for (int i = 0; i < 4; i++) {
        rotateClockwiseInPlace(turned);
    }
    check(number, turned == original,
          std::format("four in-place rotations restore the matrix | Got: {}", deepToString(turned)));

    return failures > 0 ? 1 : 0;
}
