/*
 * This problem was asked by Amazon.
 *
 * There exists a staircase with N steps, and you can climb up either 1 or 2
 * steps at a time. Given N, write a function that returns the number of
 * unique ways you can climb the staircase. The order of the steps matters.
 *
 * For example, if N is 4, then there are 5 unique ways:
 *
 * 1, 1, 1, 1
 * 2, 1, 1
 * 1, 2, 1
 * 1, 1, 2
 * 2, 2
 *
 * What if, instead of being able to climb 1 or 2 steps at a time, you could
 * climb any number from a set of positive integers X? For example, if
 * X = {1, 3, 5}, you could climb 1, 3, or 5 steps at a time.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <set>
#include <stdexcept>
#include <string>
#include <vector>

/** Equivalent of Java's Math.addExact for 64-bit values: throws std::overflow_error on overflow. */
static int64_t addExact(int64_t a, int64_t b) {
    int64_t result = 0;
    if (__builtin_add_overflow(a, b, &result)) {
        throw std::overflow_error("long overflow");
    }
    return result;
}

/**
 * Base case: ways(n) = ways(n-1) + ways(n-2), i.e. Fibonacci-shaped. Kept to two rolling variables since only
 * the last two values matter.
 *
 * Results are int64_t: the answer is Fibonacci(n + 1), which fits for n up to 91; larger n throws
 * std::overflow_error (via addExact, Java's ArithmeticException) instead of silently overflowing. A negative n
 * returns 0.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
static int64_t climbStairs(int32_t n) {
    if (n < 0) {
        return 0;
    }

    int64_t prev = 1;      // ways(0) = 1 (one way: take no steps)
    int64_t curr = 0;      // ways(-1) = 0
    for (int32_t i = 0; i < n; i++) {
        int64_t next = addExact(curr, prev);
        curr = prev;
        prev = next;
    }

    return prev;
}

/**
 * Generalized follow-up: at each point you may climb any amount in `steps` (a set of positive
 * integers). dp[i] = sum(dp[i - s] for s in steps if i - s >= 0), with dp[0] = 1. Duplicates cannot occur
 * because steps is a set. Counts use int64_t with addExact, so an overflowing count throws
 * std::overflow_error (Java's ArithmeticException). A negative n returns 0.
 *
 * Time Complexity: O(n * steps.size())
 * Space Complexity: O(n)
 */
static int64_t climbStairsWithSteps(int32_t n, const std::set<int32_t>& steps) {
    if (n < 0) {
        return 0;
    }

    std::vector<int64_t> dp(static_cast<size_t>(n) + 1, 0);
    dp[0] = 1;

    for (int32_t i = 1; i <= n; i++) {
        int64_t sum = 0;
        for (int32_t s : steps) {
            if (static_cast<int64_t>(i) - s >= 0) {
                sum = addExact(sum, dp[static_cast<size_t>(static_cast<int64_t>(i) - s)]);
            }
        }
        dp[static_cast<size_t>(i)] = sum;
    }

    return dp[static_cast<size_t>(n)];
}

/** Formats a set like Java's Set.toString: [1, 2] (sorted, since Set.of order is unspecified). */
static std::string fmt(const std::set<int32_t>& values) {
    std::string out = "[";
    bool first = true;
    for (int32_t v : values) {
        if (!first) {
            out += ", ";
        }
        first = false;
        out += std::to_string(v);
    }
    return out + "]";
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
        {4, 5},
        {1, 1},
        {2, 2},
        {0, 1},
        {5, 8},
    };
    int number = 0;
    for (const auto& testCase : testCases) {
        number++;
        int64_t result = climbStairs(testCase[0]);
        check(number, result == testCase[1],
              std::format("N: {} | Expected: {}, Got: {}", testCase[0], testCase[1], result));
    }

    // Follow-up: arbitrary step set X
    const std::vector<int32_t> followUpN = {4, 4, 0, 2, 6};
    const std::vector<std::set<int32_t>> followUpSteps = {{1, 2}, {1, 3, 5}, {1, 3, 5}, {3, 5}, {1, 3, 5}};
    const std::vector<int64_t> followUpExpected = {
        5,          // same as the base problem
        3,          // 1+1+1+1, 1+3, 3+1
        1,
        0,          // can't reach 2 with only 3s and 5s
        8,          // f(6)=f(5)+f(3)+f(1)=5+2+1=8
    };
    for (size_t i = 0; i < followUpN.size(); i++) {
        number++;
        const std::set<int32_t>& steps = followUpSteps[i];
        int64_t result = climbStairsWithSteps(followUpN[i], steps);
        check(number, result == followUpExpected[i],
              std::format("Follow-up {} | N: {}, X: {} | Expected: {}, Got: {}", i + 1, followUpN[i], fmt(steps),
                          followUpExpected[i], result));
    }

    return failures > 0 ? 1 : 0;
}
