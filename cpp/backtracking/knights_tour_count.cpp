/*
 * This problem was asked by Google.
 *
 * A knight's tour is a sequence of moves by a knight on a chessboard such
 * that all squares are visited once.
 *
 * Given N, write a function to return the number of knight's tours on an N
 * by N chessboard.
 */

#include <array>
#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <vector>

namespace {

constexpr std::array<std::array<int32_t, 2>, 8> KNIGHT_MOVES = {{
    {2, 1}, {2, -1}, {-2, 1}, {-2, -1},
    {1, 2}, {1, -2}, {-1, 2}, {-1, -2},
}};

int64_t dfs(int32_t n, std::vector<std::vector<bool>>& visited, int32_t r, int32_t c, int32_t visitedCount) {
    if (visitedCount == n * n) {
        return 1;
    }
    int64_t tours = 0;
    for (const auto& move : KNIGHT_MOVES) {
        const int32_t nr = r + move[0];
        const int32_t nc = c + move[1];
        if (nr >= 0 && nr < n && nc >= 0 && nc < n && !visited[nr][nc]) {
            visited[nr][nc] = true;
            tours += dfs(n, visited, nr, nc, visitedCount + 1);
            visited[nr][nc] = false;
        }
    }
    return tours;
}

}  // namespace

/**
 * Backtracking: from every possible starting square, do a DFS trying each of the 8 knight moves, marking
 * squares visited, and counting a complete tour whenever all n*n squares have been visited exactly once. A
 * single square (n=1) is defined as having exactly one trivial tour (the starting square itself, with zero
 * moves needed). Boards with n <= 0 have no squares and no tours (0).
 *
 * This is exponential in n*n and only tractable for small boards -- the original tests are kept to n <= 4,
 * where the true answer is a fast-to-compute 0 (classical result: no open knight's tour exists on boards
 * smaller than 5x5, other than the trivial 1x1 case).
 *
 * Time Complexity: O(8^(n*n)) worst case (heavily pruned by the visited-square and on-board checks in
 * practice)
 * Space Complexity: O(n^2) for the visited grid and recursion depth
 */
static int64_t countKnightsTours(int32_t n) {
    if (n == 1) {
        return 1;
    }
    if (n <= 0) {
        return 0;
    }
    std::vector<std::vector<bool>> visited(static_cast<size_t>(n), std::vector<bool>(static_cast<size_t>(n), false));
    int64_t tours = 0;
    for (int32_t startR = 0; startR < n; ++startR) {
        for (int32_t startC = 0; startC < n; ++startC) {
            visited[startR][startC] = true;
            tours += dfs(n, visited, startR, startC, 1);
            visited[startR][startC] = false;
        }
    }
    return tours;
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
    struct Case {
        int32_t n;
        int64_t expected;
    };
    const std::vector<Case> testCases = {
        {1, 1},     // single square: one trivial tour by convention
        {2, 0},     // knight can't move at all on a 2x2 board
        {3, 0},     // no open knight's tour exists on 3x3
        {4, 0},     // no open knight's tour exists on 4x4
        {5, 1728},  // extra (not in the Python suite): the first board that has tours, 1728 directed open tours
    };

    int number = 0;
    for (const Case& testCase : testCases) {
        ++number;
        const int64_t result = countKnightsTours(testCase.n);
        check(number, result == testCase.expected,
              std::format("countKnightsTours({}) | Expected: {}, Got: {}", testCase.n, testCase.expected, result));
    }

    return failures > 0 ? 1 : 0;
}
