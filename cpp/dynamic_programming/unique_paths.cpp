/*
 * This problem was asked by Facebook.
 *
 * There is an N by M matrix of zeroes. Given N and M, write a function to
 * count the number of ways of starting at the top-left corner and getting
 * to the bottom-right corner. You can only move right or down.
 *
 * For example, given a 2 by 2 matrix, you should return 2, since there are
 * two ways to get to the bottom-right:
 *
 * Right, then down
 * Down, then right
 * Given a 5 by 5 matrix, there are 70 ways to get to the bottom-right.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

/**
 * Stand-in for java.math.BigInteger in the oracle: unsigned __int128 suffices. The largest value the oracle is
 * asked for is C(66, 33) (about 7.2e18) and its largest intermediate product is C(66, 33) * 66 (about 4.8e20),
 * far below 2^128 (about 3.4e38).
 */
__extension__ typedef unsigned __int128 BigInt;

/** Java's Math.addExact for long: throws instead of wrapping. */
int64_t addExact(int64_t a, int64_t b) {
    int64_t result = 0;
    if (__builtin_add_overflow(a, b, &result)) {
        throw std::overflow_error("long overflow");
    }
    return result;
}

/**
 * The number of ways to reach cell (r, c) is the number of ways to reach the cell above it plus the number of
 * ways to reach the cell to its left (those are the only two moves that lead here). Row 0 and column 0 can
 * only be reached one way each (a straight line of rights or downs), seeding the DP.
 *
 * Only the previous row is ever needed, so the table collapses to a single rolling row of width m.
 *
 * The answer is C(n + m - 2, n - 1); it is an int64_t, and the overflow-checked addExact (Java's
 * {@code Math.addExact}) turns a result beyond the 64-bit range into a std::overflow_error (Java's
 * ArithmeticException) instead of a silent wrap. n and m must be at least 1 (std::invalid_argument otherwise;
 * the Python version returns 1 for n = 0 and raises IndexError for m = 0, neither of which is a meaningful
 * grid).
 *
 * Time Complexity: O(n * m)
 * Space Complexity: O(m)
 */
int64_t uniquePaths(int32_t n, int32_t m) {
    if (n < 1 || m < 1) {
        throw std::invalid_argument("n and m must be at least 1");
    }
    std::vector<int64_t> row(static_cast<size_t>(m), 1);
    for (int32_t r = 1; r < n; r++) {
        for (size_t c = 1; c < row.size(); c++) {
            row[c] = addExact(row[c], row[c - 1]);
        }
    }
    return row.back();
}

/** Independent oracle: the closed form C(n + m - 2, n - 1) with exact big integers. */
BigInt uniquePathsBinomial(int32_t n, int32_t m) {
    BigInt result = 1;
    const int32_t k = std::min(n, m) - 1;
    const int32_t top = n + m - 2;
    for (int32_t i = 1; i <= k; i++) {
        result = result * static_cast<BigInt>(top - k + i) / static_cast<BigInt>(i);
    }
    return result;
}

// --- Test Suite ---

/** BigInteger.longValueExact(). */
int64_t longValueExact(BigInt value) {
    if (value > static_cast<BigInt>(INT64_MAX)) {
        throw std::overflow_error("BigInteger out of long range");
    }
    return static_cast<int64_t>(value);
}

int failures = 0;

void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

}  // namespace

int main() {
    const std::vector<std::vector<int32_t>> cases = {
        {2, 2, 2},
        {5, 5, 70},
        {1, 1, 1},      // single cell, already at destination
        {1, 5, 1},      // single row -- only one path (all rights)
        {5, 1, 1},      // single column -- only one path (all downs)
        {3, 7, 28},     // C(8,2) = 28
    };
    int number = 0;
    for (const auto& c : cases) {
        number++;
        const int64_t result = uniquePaths(c[0], c[1]);
        check(number, result == c[2],
              std::format("uniquePaths({}, {}) | Expected: {}, Got: {}", c[0], c[1], c[2], result));
    }

    number++;
    int mismatches = 0;
    for (int32_t n = 1; n <= 30; n++) {
        for (int32_t m = 1; m <= 30; m++) {
            if (static_cast<BigInt>(uniquePaths(n, m)) != uniquePathsBinomial(n, m)) {
                mismatches++;
            }
        }
    }
    check(number, mismatches == 0,
          std::format("every n, m in 1..30 matches the closed form C(n + m - 2, n - 1) | Mismatches: {}", mismatches));

    number++;
    bool overflowDetected = false;
    try {
        uniquePaths(70, 70);
        overflowDetected = false;
    } catch (const std::overflow_error&) {
        overflowDetected = true;
    }
    bool invalidRejected = false;
    try {
        uniquePaths(0, 3);
        invalidRejected = false;
    } catch (const std::invalid_argument&) {
        invalidRejected = true;
    }
    const bool largestFits = uniquePaths(34, 34) == longValueExact(uniquePathsBinomial(34, 34));
    check(number, overflowDetected && invalidRejected && largestFits,
          "a result beyond the long range throws ArithmeticException, C(66, 33) still fits, "
          "and n < 1 throws IllegalArgumentException");

    return failures > 0 ? 1 : 0;
}
