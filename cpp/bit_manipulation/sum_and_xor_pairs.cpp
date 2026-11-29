/*
 * This problem was asked by Jane Street.
 *
 * Given integers M and N, write a program that counts how many positive
 * integer pairs (a, b) satisfy the following conditions:
 *
 * a + b = M
 * a XOR b = N
 */

#include <algorithm>
#include <array>
#include <bit>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

/**
 * Counts the ordered pairs of positive integers (a, b) with a + b = M and a XOR b = N.
 *
 * Uses the identity a + b = (a XOR b) + 2 * (a AND b): XOR is addition without carries, and the AND bits
 * are exactly the carries, each worth double. So a valid pair needs
 *
 *     andPart = (M - N) / 2, a non-negative whole number, with
 *     andPart AND N == 0   (a bit cannot be both "same" and "different").
 *
 * Then a and b are determined bit by bit: every bit of andPart is set in both numbers, and every bit of N is
 * set in exactly one of them. Each of the popcount(N) bits of N can go to a or to b, giving 2^popcount(N)
 * ordered pairs (a, b) -- (1, 2) and (2, 1) count separately. These include the pair where a or b is 0, which
 * is not positive; that happens only when andPart = 0 (then a = 0, b = N and a = N, b = 0), so two are
 * removed in that case.
 *
 * M and N must be non-negative (std::invalid_argument otherwise). Returns the number of ordered
 * pairs of positive integers (0 if there are none). Supported range: any non-negative int64_t; the
 * count is always representable as an int64_t (at most 2^63 - 2, reached for M = N = INT64_MAX).
 *
 * Time Complexity: O(log M)
 * Space Complexity: O(1)
 */
int64_t countPairs(int64_t m, int64_t n) {
    if (m < 0 || n < 0) {
        throw std::invalid_argument("M and N must not be negative");
    }
    const int64_t difference = m - n;
    if (difference < 0 || difference % 2 != 0) {
        return 0;
    }
    const int64_t andPart = difference / 2;
    if ((andPart & n) != 0) {
        return 0;
    }
    const int bits = std::popcount(static_cast<uint64_t>(n));
    if (andPart != 0) {
        // andPart and N are disjoint non-negative values, so N has at most 62 set bits here.
        return int64_t{1} << bits;
    }
    if (bits == 63) {
        return std::numeric_limits<int64_t>::max() - 1;       // 2^63 - 2 does not need the overflowing 1 << 63
    }
    return std::max((int64_t{1} << bits) - 2, int64_t{0});    // drop (0, N) and (N, 0)
}

/** Independent oracle: try every a from 1 to M - 1. */
int64_t countPairsByEnumeration(int64_t m, int64_t n) {
    int64_t count = 0;
    for (int64_t a = 1; a < m; a++) {
        if ((a ^ (m - a)) == n) {
            count++;
        }
    }
    return count;
}

// --- Test Suite ---

int failures = 0;

void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

}  // namespace

int main() {
    const std::vector<std::array<int64_t, 3>> cases = {
        {4, 2, 2},          // (1, 3) and (3, 1)
        {10, 4, 2},         // (3, 7) and (7, 3)
        {3, 3, 2},          // (1, 2) and (2, 1)
        {2, 0, 1},          // (1, 1)
        {0, 0, 0},
        {5, 6, 0},          // M < N
        {7, 2, 0},          // odd difference
        {6, 6, 2},          // (2, 4) and (4, 2)
        {12, 4, 0},         // difference 8 -> and part 4 collides with N = 4
    };
    int number = 0;
    for (const auto& c : cases) {
        number++;
        const int64_t result = countPairs(c[0], c[1]);
        const int64_t oracle = countPairsByEnumeration(c[0], c[1]);
        check(number, result == c[2] && c[2] == oracle,
              std::format("M={}, N={} | Expected: {}, Got: {}, enumeration: {}", c[0], c[1], c[2], result, oracle));
    }

    number++;
    std::string firstBad;
    bool haveBad = false;
    for (int64_t m = 0; m < 160 && !haveBad; m++) {
        for (int64_t n = 0; n < 160; n++) {
            if (countPairs(m, n) != countPairsByEnumeration(m, n)) {
                firstBad = std::format("({}, {})", m, n);
                haveBad = true;
                break;
            }
        }
    }
    check(number, !haveBad, "every 0 <= M, N < 160 matches enumerating a | Bad: " + (haveBad ? firstBad : std::string("null")));

    number++;
    check(number, countPairs((int64_t{1} << 60) + 12, int64_t{1} << 60) == 2 && countPairs(1'000'000'000'000'000'000LL, 0) == 1,
          "huge values need no loop (N = 2^60 with M = N + 12 gives 2 pairs; M = 10^18, N = 0 gives the single pair (5*10^17, 5*10^17))");

    number++;
    try {
        countPairs(-1, 0);
        check(number, false, "negative M | Expected: IllegalArgumentException");
    } catch (const std::invalid_argument&) {
        check(number, true, "negative input raises IllegalArgumentException");
    }

    number++;
    constexpr int64_t kMax = std::numeric_limits<int64_t>::max();
    check(number, countPairs(kMax, kMax) == kMax - 1
                  && countPairs(kMax, 0) == 0
                  && countPairs(kMax - 1, 0) == 1
                  && countPairs(kMax, int64_t{1} << 62) == 0,
          "long extremes: M = N = Long.MAX_VALUE gives 2^63 - 2 pairs without overflow");

    return failures > 0 ? 1 : 0;
}
