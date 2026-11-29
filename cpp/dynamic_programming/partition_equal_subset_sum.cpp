/*
 * This problem was asked by Facebook.
 *
 * Given a multiset of integers, return whether it can be partitioned into
 * two subsets whose sums are the same.
 *
 * For example, given the multiset {15, 5, 20, 10, 35, 15, 10}, it would
 * return true, since we can split it up into {15, 5, 10, 15, 10} and
 * {20, 35}, which both add up to 55.
 *
 * Given the multiset {15, 5, 20, 10, 35}, it would return false, since we
 * can't split it up into two subsets that add up to the same sum.
 */

#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <unordered_set>
#include <vector>

/**
 * An odd total can never be split into two equal halves, so bail out
 * immediately. Otherwise this reduces to subset-sum: can some subset
 * of nums add up to exactly total / 2? (The complement subset then
 * automatically sums to the other half.) reachable tracks every sum
 * achievable using the elements processed so far; each number is applied to a
 * snapshot of the set, which keeps it from being counted more than once per
 * pass (0/1 knapsack style). Sums are held in int64_t.
 *
 * Time Complexity: O(n * total_sum)
 * Space Complexity: O(total_sum)
 */
bool canPartition(const std::vector<int32_t>& nums) {
    int64_t total = 0;
    for (const int32_t num : nums) {
        total += num;
    }
    if (total % 2 != 0) {
        return false;
    }

    const int64_t target = total / 2;
    std::unordered_set<int64_t> reachable;
    reachable.insert(0);
    for (const int32_t num : nums) {
        const std::vector<int64_t> snapshot(reachable.begin(), reachable.end());
        for (const int64_t existing : snapshot) {
            const int64_t newSum = existing + num;
            if (newSum == target) {
                return true;
            }
            if (newSum < target) {
                reachable.insert(newSum);
            }
        }
    }

    return reachable.contains(target);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Formats a vector the way Java's Arrays.toString does: [1, 2, 3]. */
static std::string fmt(const std::vector<int32_t>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(v[i]);
    }
    return out + "]";
}

int main() {
    const std::vector<std::vector<int32_t>> inputs = {
        {15, 5, 20, 10, 35, 15, 10},
        {15, 5, 20, 10, 35},      // odd total (85) -- can't split evenly
        {1, 1},
        {1},
        {},                       // two empty subsets, both sum to 0
        {1, 5, 11, 5},            // {11} and {5, 5, 1}, both sum to 11
        {1, 2, 3, 5},             // total=11, odd -- can't split evenly
    };
    const std::vector<bool> expected = {true, false, true, false, true, true, false};

    for (size_t i = 0; i < inputs.size(); i++) {
        const bool result = canPartition(inputs[i]);
        check(static_cast<int>(i) + 1, result == expected[i],
              std::format("nums={} | Expected: {}, Got: {}", fmt(inputs[i]), static_cast<bool>(expected[i]), result));
    }

    return failures > 0 ? 1 : 0;
}
