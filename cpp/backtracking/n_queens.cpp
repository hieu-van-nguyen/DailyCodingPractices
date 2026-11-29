/*
 * This problem was asked by Microsoft.
 *
 * You have an N by N board. Write a function that, given N, returns the
 * number of possible arrangements of the board where N queens can be placed
 * on the board without threatening each other, i.e. no two queens share the
 * same row, column, or diagonal.
 */

#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <vector>

namespace {

int64_t backtrack(int32_t row, int32_t n, std::vector<bool>& columns, std::vector<bool>& diagonals,
                  std::vector<bool>& antiDiagonals) {
    if (row == n) {
        return 1;
    }
    int64_t count = 0;
    for (int32_t col = 0; col < n; ++col) {
        const int32_t diag = row - col + n - 1;  // shifted so the index is non-negative
        const int32_t antiDiag = row + col;
        if (columns[col] || diagonals[diag] || antiDiagonals[antiDiag]) {
            continue;
        }
        columns[col] = true;
        diagonals[diag] = true;
        antiDiagonals[antiDiag] = true;

        count += backtrack(row + 1, n, columns, diagonals, antiDiagonals);

        columns[col] = false;
        diagonals[diag] = false;
        antiDiagonals[antiDiag] = false;
    }
    return count;
}

}  // namespace

/**
 * Backtracking, placing one queen per row. Since no two queens can share a row by construction, only columns
 * and the two diagonal directions need to be tracked; a queen at (row, col) lies on the diagonal (row - col)
 * and anti-diagonal (row + col), so a boolean flag array for each gives O(1) conflict checks.
 * Returns 0 when `n <= 0`.
 *
 * Time Complexity: O(n!) worst case (bounded further by pruning)
 * Space Complexity: O(n) for the tracking arrays and recursion stack
 */
static int64_t countNQueens(int32_t n) {
    if (n <= 0) {
        return 0;
    }
    std::vector<bool> columns(static_cast<size_t>(n), false);
    std::vector<bool> diagonals(static_cast<size_t>(2 * n - 1), false);
    std::vector<bool> antiDiagonals(static_cast<size_t>(2 * n - 1), false);
    return backtrack(0, n, columns, diagonals, antiDiagonals);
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
    const std::vector<std::vector<int32_t>> cases = {{1, 1}, {2, 0}, {3, 0}, {4, 2}, {5, 10}, {8, 92}};
    for (size_t i = 0; i < cases.size(); ++i) {
        const int32_t n = cases[i][0];
        const int64_t expected = cases[i][1];
        const int64_t result = countNQueens(n);
        check(static_cast<int>(i) + 1, result == expected,
              std::format("n={} | Expected: {}, Got: {}", n, expected, result));
    }

    return failures > 0 ? 1 : 0;
}
