/*
 * This problem was asked by Airbnb.
 *
 * Given a list of integers, write a function that returns the largest sum of
 * non-adjacent numbers. Numbers can be 0 or negative.
 *
 * For example, [2, 4, 6, 2, 5] should return 13, since we pick 2, 6, and 5.
 * [5, 1, 1, 5] should return 10, since we pick 5 and 5.
 *
 * Follow-up: Can you do this in O(N) time and constant space?
 *
 * Design note: picking zero numbers is a valid (empty) selection, so an
 * all-negative input returns 0 rather than the least-negative element.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <string>
#include <vector>

/**
 * Classic "house robber" recurrence, kept to two rolling variables instead of a dp array to satisfy the O(N)
 * time / O(1) space follow-up:
 * - incl = best sum of a selection that ends by taking the current number
 * - excl = best sum of a selection that skips the current number
 *
 * Both start at 0, which is what allows the empty selection (and thus a result of 0 for all-negative
 * inputs). The sums are held in an int64_t, which cannot overflow for int32_t inputs unless the array has more
 * than about 4 billion elements.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
static int64_t largestSumNonAdjacent(const std::vector<int32_t>& nums) {
    int64_t incl = 0;
    int64_t excl = 0;

    for (const int32_t num : nums) {
        const int64_t newIncl = excl + num;
        excl = std::max(incl, excl);
        incl = newIncl;
    }

    return std::max(incl, excl);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string fmt(const std::vector<int32_t>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", items[i]);
    }
    return out + "]";
}

int main() {
    const std::vector<std::vector<int32_t>> inputs = {
        {2, 4, 6, 2, 5},
        {5, 1, 1, 5},
        {},
        {-1, -2, -3},           // all negative -> empty selection wins
        {0, 0, 0},
        {5},
        {3, -5, 3, -5, 3},      // negatives force skipping alternates anyway
    };
    const std::vector<int64_t> expected = {13, 10, 0, 0, 0, 5, 9};

    for (size_t i = 0; i < inputs.size(); i++) {
        const int64_t result = largestSumNonAdjacent(inputs[i]);
        check(static_cast<int>(i) + 1, result == expected[i],
              std::format("Input: {} | Expected: {}, Got: {}", fmt(inputs[i]), expected[i], result));
    }

    const int32_t maxInt = std::numeric_limits<int32_t>::max();
    const int64_t big = largestSumNonAdjacent({maxInt, 0, maxInt});
    check(static_cast<int>(inputs.size()) + 1, big == 2LL * maxInt,
          std::format("sums beyond the int range are exact | Expected: {}, Got: {}", 2LL * maxInt, big));

    return failures > 0 ? 1 : 0;
}
