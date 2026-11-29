/*
 * This problem was asked by Google.
 *
 * Given a list of integers S and a target number k, write a function that
 * returns a subset of S that adds up to k. If such a subset cannot be
 * made, then return std::nullopt.
 *
 * Integers can appear more than once in the list. You may assume all
 * numbers in the list are positive.
 *
 * For example, given S = [12, 1, 61, 5, 9, 2] and k = 24, return
 * [12, 9, 2, 1] since it sums up to 24.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <string>
#include <vector>

static bool backtrack(const std::vector<int32_t>& nums, std::size_t index, int64_t remaining,
                      std::vector<int32_t>& result) {
    if (remaining == 0) {
        return true;
    }
    if (remaining < 0 || index == nums.size()) {
        return false;
    }

    result.push_back(nums[index]);
    if (backtrack(nums, index + 1, remaining - nums[index], result)) {
        return true;
    }
    result.pop_back();

    return backtrack(nums, index + 1, remaining, result);
}

/**
 * Backtracking over "include this element or don't" for each index in turn, pruning as soon as the running
 * remainder goes negative (valid since every number is positive, so remaining choices can only add more).
 * Returns the first valid subset found (in input order); any correct subset is acceptable per the problem
 * statement. Returns `std::nullopt` when no subset adds up to k. The empty list is returned when k is 0.
 *
 * Time Complexity: O(2^n) worst case, pruned in practice by the remaining-sum check
 * Space Complexity: O(n) recursion stack / current subset
 */
static std::optional<std::vector<int32_t>> subsetSum(const std::vector<int32_t>& nums, int32_t k) {
    std::vector<int32_t> result;
    if (backtrack(nums, 0, k, result)) {
        return result;
    }
    return std::nullopt;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", values[i]);
    }
    return out + "]";
}

static std::string fmt(const std::optional<std::vector<int32_t>>& values) {
    return values.has_value() ? fmt(*values) : std::string("null");
}

static bool isValidSubset(const std::vector<int32_t>& nums, int32_t k,
                          const std::optional<std::vector<int32_t>>& result) {
    if (!result.has_value()) {
        return false;
    }
    int64_t sum = 0;
    for (const int32_t val : *result) {
        sum += val;
    }
    if (sum != k) {
        return false;
    }
    std::vector<int32_t> remaining(nums.begin(), nums.end());
    for (const int32_t val : *result) {
        const auto it = std::ranges::find(remaining, val);
        if (it == remaining.end()) {
            return false;
        }
        remaining.erase(it);
    }
    return true;
}

int main() {
    const std::vector<std::vector<int32_t>> inputs = {{12, 1, 61, 5, 9, 2}, {1, 2, 3}, {5, 5, 5}, {}, {}, {7}};
    const std::vector<int32_t> targets = {24, 100, 10, 0, 5, 7};
    const std::vector<bool> shouldExist = {true, false, true, true, false, true};
    for (std::size_t i = 0; i < inputs.size(); i++) {
        const std::optional<std::vector<int32_t>> result = subsetSum(inputs[i], targets[i]);
        const bool ok = shouldExist[i] ? isValidSubset(inputs[i], targets[i], result) : !result.has_value();
        check(static_cast<int>(i) + 1, ok,
              std::format("nums={}, k={} | Got: {}", fmt(inputs[i]), targets[i], fmt(result)));
    }

    return failures > 0 ? 1 : 0;
}
