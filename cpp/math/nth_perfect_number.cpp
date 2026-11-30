/*
 * This problem was asked by Microsoft.
 *
 * A number is considered perfect if its digits sum up to exactly 10.
 *
 * Given a positive integer n, return the n-th perfect number.
 *
 * For example, given 1, you should return 19. Given 2, you should return
 * 28.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <vector>

/** Sum of the decimal digits of a non-negative number (0 for 0 or any non-positive input). */
static int64_t digitSum(int64_t num) {
    int64_t total = 0;
    while (num > 0) {
        total += num % 10;
        num /= 10;
    }
    return total;
}

/**
 * Brute force: walk positive integers in order, keep a running count of how many have had a digit sum of
 * exactly 10, and stop on the n-th one. Perfect numbers (by this digit-sum-10 definition) are dense enough
 * among the integers that this converges quickly for any reasonably sized n. (For n below 1 the loop never
 * runs and 0 is returned, as in the Python version.)
 *
 * Time Complexity: O(k), where k is the value of the n-th perfect number found (each candidate costs
 * O(log k) to sum its digits)
 * Space Complexity: O(1)
 */
static int64_t nthPerfectNumber(int64_t n) {
    int64_t count = 0;
    int64_t candidate = 0;
    while (count < n) {
        candidate++;
        if (digitSum(candidate) == 10) {
            count++;
        }
    }
    return candidate;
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
        {1, 19},
        {2, 28},
        {3, 37},
        {10, 109},
    };

    for (std::size_t i = 0; i < testCases.size(); i++) {
        const int64_t result = nthPerfectNumber(testCases[i][0]);
        check(static_cast<int>(i) + 1, result == testCases[i][1],
              std::format("nthPerfectNumber({}) | Expected: {}, Got: {}", testCases[i][0], testCases[i][1], result));
    }

    return failures > 0 ? 1 : 0;
}
