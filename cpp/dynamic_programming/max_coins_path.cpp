/*
 * This question was asked by Zillow.
 *
 * You are given a 2-d matrix where each cell represents number of coins in
 * that cell. Assuming we start at matrix[0][0], and can only move right or
 * down, find the maximum number of coins you can collect by the bottom
 * right corner.
 *
 * For example, in this matrix
 *
 * 0 3 1 1
 * 2 0 0 4
 * 1 5 3 1
 *
 * The most we can collect is 0 + 2 + 1 + 5 + 3 + 1 = 12 coins.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <string>
#include <vector>

namespace {

using Matrix = std::vector<std::vector<int32_t>>;

/** Formats a matrix the way Java's Arrays.deepToString prints an int[][]: [[1, 2], [3, 4]]. */
std::string fmt(const Matrix& matrix) {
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
            out += std::to_string(matrix[r][c]);
        }
        out += "]";
    }
    return out + "]";
}

}  // namespace

/**
 * The best total for reaching a cell is that cell's coins plus the better of the totals for the cell above and
 * the cell to the left (the only two cells you can arrive from). A single rolling row is enough because each
 * row depends only on the previous one. The input matrix is not modified. An empty matrix (or one whose first
 * row is empty) gives 0. Totals are accumulated in an int64_t (Java long).
 *
 * Time Complexity: O(rows * cols)
 * Space Complexity: O(cols)
 */
static int64_t maxCoins(const Matrix& matrix) {
    if (matrix.empty() || matrix[0].empty()) {
        return 0;
    }
    const size_t cols = matrix[0].size();
    std::vector<int64_t> best(cols, 0);
    for (size_t r = 0; r < matrix.size(); r++) {
        const std::vector<int32_t>& row = matrix[r];
        for (size_t c = 0; c < cols; c++) {
            if (r == 0 && c == 0) {
                best[c] = row[c];
            } else if (r == 0) {
                best[c] = best[c - 1] + row[c];
            } else if (c == 0) {
                best[c] = best[c] + row[c];
            } else {
                best[c] = std::max(best[c], best[c - 1]) + row[c];
            }
        }
    }
    return best[cols - 1];
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const std::vector<Matrix> matrices = {
        {{0, 3, 1, 1}, {2, 0, 0, 4}, {1, 5, 3, 1}},
        {{5}},
        {{1, 2, 3}},      // single row
        {{1}, {2}, {3}},  // single column
        {},
        {{0, 0}, {0, 0}},
        {{1, 2}, {5, 1}},  // down-then-right beats right-then-down
    };
    const std::vector<int64_t> expecteds = {12, 5, 6, 6, 0, 0, 7};

    int testNumber = 0;
    for (size_t i = 0; i < matrices.size(); i++) {
        testNumber++;
        const int64_t result = maxCoins(matrices[i]);
        check(testNumber, result == expecteds[i],
              std::format("matrix={} | Expected: {}, Got: {}", fmt(matrices[i]), expecteds[i], result));
    }

    testNumber++;
    const Matrix matrix = {{0, 3, 1, 1}, {2, 0, 0, 4}, {1, 5, 3, 1}};
    const Matrix snapshot = matrix;
    maxCoins(matrix);
    check(testNumber, matrix == snapshot, "input matrix is not modified");

    testNumber++;
    constexpr int32_t kMax = std::numeric_limits<int32_t>::max();
    const Matrix huge = {{kMax, kMax}, {kMax, kMax}};
    check(testNumber, maxCoins(huge) == 3LL * kMax,
          std::format("totals beyond the int range are accumulated in a long | Got: {}", maxCoins(huge)));

    return failures > 0 ? 1 : 0;
}
