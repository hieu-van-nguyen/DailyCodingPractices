/*
 * This problem was asked by Facebook.
 *
 * Given a positive integer n, find the smallest number of squared integers
 * which sum to n.
 *
 * For example, given n = 13, return 2 since 13 = 3^2 + 2^2 = 9 + 4.
 *
 * Given n = 27, return 3 since 27 = 3^2 + 3^2 + 3^2 = 9 + 9 + 9.
 *
 * This problem was asked by Uber.
 *
 * Write a program that determines the smallest number of perfect squares that
 * sum up to N.
 *
 * Here are a few examples:
 *
 * Given N = 4, return 1 (4)
 * Given N = 17, return 2 (16 + 1)
 * Given N = 18, return 2 (9 + 9)
 */

#include <algorithm>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

/** Formats an int list the way Java prints a List<Integer>: [1, 2, 3]. */
std::string fmt(const std::vector<int32_t>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(items[i]);
    }
    return out + "]";
}

/** Integer square root: the largest r with r * r <= n (n must be non-negative). */
int64_t isqrt(int64_t n) {
    int64_t r = static_cast<int64_t>(std::sqrt(static_cast<double>(n)));
    while (r * r > n) {
        r--;
    }
    while ((r + 1) * (r + 1) <= n) {
        r++;
    }
    return r;
}

}  // namespace

/**
 * best[k] is the fewest perfect squares summing to k:
 * best[k] = 1 + min(best[k - s*s]) over squares s*s <= k. (Lagrange's
 * four-square theorem guarantees the answer is never more than 4.)
 *
 * Throws std::invalid_argument (Java IllegalArgumentException) for n < 0; n = 0 needs zero squares.
 *
 * Time Complexity: O(n * sqrt(n))
 * Space Complexity: O(n)
 */
static int32_t minSquares(int32_t n) {
    if (n < 0) {
        throw std::invalid_argument("n must be non-negative");
    }
    std::vector<int32_t> best(static_cast<size_t>(n) + 1, 0);
    for (int32_t k = 1; k <= n; k++) {
        int32_t min = std::numeric_limits<int32_t>::max();
        for (int32_t s = 1; s * s <= k; s++) {
            min = std::min(min, best[static_cast<size_t>(k - s * s)]);
        }
        best[static_cast<size_t>(k)] = 1 + min;
    }
    return best[static_cast<size_t>(n)];
}

/**
 * Number theory instead of a table (Lagrange's four-square theorem plus
 * Legendre's three-square theorem), O(sqrt(n)) time and O(1) space:
 * - 0 if n = 0;
 * - 1 if n is itself a perfect square;
 * - 4 if n has the form 4^a * (8b + 7): strip factors of 4, and if the
 *   remainder is 7 mod 8 it is NOT a sum of three squares, so it needs four;
 * - 2 if n = x^2 + y^2 for some x (try each x up to sqrt(n));
 * - otherwise 3.
 * Throws std::invalid_argument (Java IllegalArgumentException) for n < 0. Works for any non-negative int64_t.
 *
 * Time Complexity: O(sqrt(n))
 * Space Complexity: O(1)
 */
static int32_t minSquaresFast(int64_t n) {
    if (n < 0) {
        throw std::invalid_argument("n must be non-negative");
    }
    if (n == 0) {
        return 0;
    }
    const int64_t root = isqrt(n);
    if (root * root == n) {
        return 1;
    }
    int64_t rest = n;
    while (rest % 4 == 0) {
        rest /= 4;
    }
    if (rest % 8 == 7) {
        return 4;
    }
    for (int64_t x = 1; x <= root; x++) {
        const int64_t remainder = n - x * x;
        const int64_t r = isqrt(remainder);
        if (r * r == remainder) {
            return 2;
        }
    }
    return 3;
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
    const std::vector<std::vector<int32_t>> testCases = {
        {13, 2},
        {27, 3},
        {0, 0},
        {1, 1},
        {2, 2},    // 1 + 1
        {4, 1},    // a perfect square
        {7, 4},    // 4 + 1 + 1 + 1 -- needs the full four
        {12, 3},   // 4 + 4 + 4
        {100, 1},
        {99, 3},   // 81 + 9 + 9
        {6175, 4}, // of the form 4^a (8b + 7) -> needs four
    };

    int testNumber = 0;
    for (const auto& tc : testCases) {
        testNumber++;
        const int32_t result = minSquares(tc[0]);
        check(testNumber, result == tc[1], std::format("minSquares({}) | Expected: {}, Got: {}", tc[0], tc[1], result));
    }

    // Lagrange: nothing needs more than 4.
    testNumber++;
    int32_t worst = 0;
    for (int32_t n = 0; n < 300; n++) {
        worst = std::max(worst, minSquares(n));
    }
    check(testNumber, worst == 4, std::format("no n below 300 needs more than 4 squares | Max: {}", worst));

    const std::vector<std::vector<int32_t>> second = {{4, 1}, {17, 2}, {18, 2}};  // the second prompt's examples
    for (const auto& tc : second) {
        testNumber++;
        const int32_t result = minSquares(tc[0]);
        const int32_t fast = minSquaresFast(tc[0]);
        check(testNumber, result == tc[1] && tc[1] == fast,
              std::format("second prompt: N = {} | Expected: {}, Got: {}, number theory: {}", tc[0], tc[1], result, fast));
    }

    testNumber++;
    std::vector<int32_t> bad;
    for (int32_t n = 0; n < 3000; n++) {
        if (minSquares(n) != minSquaresFast(n)) {
            bad.push_back(n);
        }
    }
    bad.resize(std::min<size_t>(3, bad.size()));
    check(testNumber, bad.empty(),
          "the O(sqrt n) number-theory version equals the DP for every n below 3000 | Bad: " + fmt(bad));

    testNumber++;
    const int64_t pow4 = 1LL << 40;  // 4^20
    const int32_t hugeA = minSquaresFast(1000000000000LL + 7);
    check(testNumber,
          hugeA >= 1 && hugeA <= 4 && minSquaresFast(pow4 * 7) == 4 && minSquaresFast(100000000000000LL) == 1,
          "huge n (10^12 + 7, 7 * 4^20, 10^14) need no table");

    testNumber++;
    bool raised = false;
    try {
        minSquaresFast(-1);
    } catch (const std::invalid_argument&) {
        raised = true;
    }
    check(testNumber, raised, "n=-1 raises IllegalArgumentException (fast version)");

    testNumber++;
    raised = false;
    try {
        minSquares(-1);
    } catch (const std::invalid_argument&) {
        raised = true;
    }
    check(testNumber, raised, "n=-1 raises IllegalArgumentException");

    return failures > 0 ? 1 : 0;
}
