/*
 * This problem was asked by Alibaba.
 *
 * Given an even number (greater than 2), return two prime numbers whose sum
 * will be equal to the given number.
 *
 * A solution will always exist. See Goldbach's conjecture.
 *
 * Example:
 *
 * Input: 4
 * Output: 2 + 2 = 4
 *
 * If there are more than one solution possible, return the
 * lexicographically smaller solution.
 *
 * If [a, b] is one solution with a <= b, and [c, d] is another solution
 * with c <= d, then
 *
 * [a, b] < [c, d]
 *
 * If a < c OR a==c AND b < d.
 */

#include <array>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>

/**
 * Trial-division primality test (odd divisors up to the square root).
 *
 * Time Complexity: O(sqrt(n))
 * Space Complexity: O(1)
 */
static bool isPrime(int64_t n) {
    if (n < 2) {
        return false;
    }
    if (n % 2 == 0) {
        return n == 2;
    }
    for (int64_t divisor = 3; divisor * divisor <= n; divisor += 2) {
        if (n % divisor == 0) {
            return false;
        }
    }
    return true;
}

/**
 * Iterate the smaller addend a upward from 2; the first a for which both a and n - a are prime is,
 * by construction, the lexicographically smallest pair (smallest a wins, and b = n - a is then forced).
 *
 * Returns {a, n - a}, or std::nullopt if no pair exists (unreachable if Goldbach's conjecture holds for n).
 * Throws std::invalid_argument if n is not an even number greater than 2.
 *
 * Time Complexity: O(n * sqrt(n)) worst case (trial-division primality)
 * Space Complexity: O(1)
 */
static std::optional<std::array<int64_t, 2>> goldbachPair(int64_t n) {
    if (n <= 2 || n % 2 != 0) {
        throw std::invalid_argument("n must be an even number greater than 2");
    }

    for (int64_t a = 2; a <= n / 2; ++a) {
        if (isPrime(a) && isPrime(n - a)) {
            return std::array<int64_t, 2>{a, n - a};
        }
    }

    return std::nullopt;  // unreachable if Goldbach's conjecture holds for n
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Arrays.toString(long[]) equivalent ("null" for an absent array).
static std::string fmt(const std::optional<std::array<int64_t, 2>>& pair) {
    if (!pair) {
        return "null";
    }
    return std::format("[{}, {}]", (*pair)[0], (*pair)[1]);
}

int main() {
    const std::array<std::array<int64_t, 3>, 6> testCases = {{
        {4, 2, 2},
        {6, 3, 3},
        {10, 3, 7},      // lexicographically smaller than (5, 5)
        {28, 5, 23},
        {98, 19, 79},
        {100, 3, 97},
    }};

    int number = 0;
    for (const auto& testCase : testCases) {
        ++number;
        const std::optional<std::array<int64_t, 2>> expected = std::array<int64_t, 2>{testCase[1], testCase[2]};
        const auto result = goldbachPair(testCase[0]);
        check(number, result == expected,
              std::format("goldbachPair({}) | Expected: {}, Got: {}", testCase[0], fmt(expected), fmt(result)));
    }

    for (int64_t bad : {int64_t{2}, int64_t{7}}) {
        ++number;
        bool raised = false;
        try {
            goldbachPair(bad);
        } catch (const std::invalid_argument&) {
            raised = true;
        }
        check(number, raised, std::format("goldbachPair({}) raises IllegalArgumentException", bad));
    }

    return failures > 0 ? 1 : 0;
}
