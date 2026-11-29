/*
 * This problem was asked by Facebook.
 *
 * Given a array of numbers representing the stock prices of a company in
 * chronological order, write a function that calculates the maximum profit
 * you could have made from buying and selling that stock once. You must
 * buy before you can sell it.
 *
 * For example, given [9, 11, 8, 5, 7, 10], you should return 5, since you
 * could buy the stock at 5 dollars and sell it at 10 dollars.
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <vector>

namespace {

std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    out += "]";
    return out;
}

}  // namespace

/**
 * Single pass tracking the lowest price seen so far; at each day, the best possible profit from selling today
 * is today's price minus that running minimum. No future information is needed to know the best buy point up
 * to any given day. An empty array (or one that never rises) gives 0, meaning no trade. The profit is an
 * int64_t so that differences of extreme int prices cannot overflow.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
int64_t maxProfit(const std::vector<int32_t>& prices) {
    if (prices.empty()) {
        return 0;
    }

    int32_t minPriceSoFar = prices[0];
    int64_t bestProfit = 0;

    for (std::size_t i = 1; i < prices.size(); ++i) {
        bestProfit = std::max(bestProfit, static_cast<int64_t>(prices[i]) - minPriceSoFar);
        minPriceSoFar = std::min(minPriceSoFar, prices[i]);
    }

    return bestProfit;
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
    const std::vector<std::vector<int32_t>> inputs = {
        {9, 11, 8, 5, 7, 10},
        {},
        {5},
        {7, 6, 5, 4, 3},    // strictly decreasing, never profitable
        {1, 2, 3, 4, 5},    // strictly increasing, buy first sell last
        {3, 3, 3},          // no movement
    };
    const std::vector<int64_t> expected = {5, 0, 0, 0, 4, 0};

    for (std::size_t i = 0; i < inputs.size(); ++i) {
        const int64_t result = maxProfit(inputs[i]);
        check(static_cast<int>(i) + 1, result == expected[i],
              std::format("Input: {} | Expected: {}, Got: {}", fmt(inputs[i]), expected[i], result));
    }

    return failures > 0 ? 1 : 0;
}
