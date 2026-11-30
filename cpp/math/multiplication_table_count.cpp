/*
 * This problem was asked by Apple.
 *
 * Suppose you have a multiplication table that is N by N. That is, a 2D
 * array where the value at the i-th row and j-th column is (i + 1) *
 * (j + 1) (if 0-indexed) or i * j (if 1-indexed).
 *
 * Given integers N and X, write a function that returns the number of
 * times X appears as a value in an N by N multiplication table.
 *
 * For example, given N = 6 and X = 12, you should return 4, since the
 * multiplication table looks like this:
 *
 * 1  2  3  4  5  6
 * 2  4  6  8  10 12
 * 3  6  9  12 15 18
 * 4  8  12 16 20 24
 * 5  10 15 20 25 30
 * 6  12 18 24 30 36
 *
 * And there are 4 12's in the table.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <vector>

/**
 * A cell (i, j) with 1 <= i, j <= n holds value i * j. X appears once for every divisor pair (i, j) of X
 * where both i and j are at most n -- so instead of scanning the whole n-by-n table, scan only the divisors i
 * of X in [1, n] and check whether the matching co-divisor X / i also fits within n. A non-positive x
 * (or n) gives 0.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
static int64_t countOccurrences(int64_t n, int64_t x) {
    if (x <= 0) {
        return 0;
    }

    int64_t count = 0;
    for (int64_t i = 1; i <= n; i++) {
        if (x % i == 0) {
            const int64_t j = x / i;
            if (j <= n) {
                count++;
            }
        }
    }
    return count;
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
    const std::vector<std::vector<int64_t>> testCases = {
        {6, 12, 4},
        {6, 1, 1},     // only (1,1)
        {6, 36, 1},    // only (6,6)
        {6, 37, 0},    // not achievable within a 6x6 table
        {1, 1, 1},     // trivial 1x1 table
        {10, 0, 0},    // X <= 0 can never appear (table values start at 1)
    };

    for (std::size_t i = 0; i < testCases.size(); i++) {
        const int64_t n = testCases[i][0];
        const int64_t x = testCases[i][1];
        const int64_t expected = testCases[i][2];
        const int64_t result = countOccurrences(n, x);
        check(static_cast<int>(i) + 1, result == expected,
              std::format("countOccurrences(n={}, x={}) | Expected: {}, Got: {}", n, x, expected, result));
    }

    return failures > 0 ? 1 : 0;
}
