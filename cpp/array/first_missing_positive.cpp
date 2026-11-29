/*
 * This problem was asked by Stripe.
 *
 * Given an array of integers, find the first missing positive integer in
 * linear time and constant space. In other words, find the lowest positive
 * integer that does not exist in the array. The array can contain duplicates
 * and negative numbers as well.
 *
 * For example, the input [3, 4, -1, 1] should give 2. The input [1, 2, 0]
 * should give 3.
 *
 * You can modify the input array in-place.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <vector>

/**
 * Returns the lowest positive integer that does not occur in the array. The array is rearranged in place.
 *
 * <p>Cyclic-sort / index-placement approach: place each value v (1 <= v <= n) at index v - 1 by
 * swapping in place, then scan for the first index whose value doesn't match index + 1. Uses no auxiliary
 * set/map, so it holds to true O(1) extra space.
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(1) (in-place, no extra set/map)
 */
static int32_t firstMissingPositive(std::vector<int32_t>& nums) {
    const auto n = static_cast<int32_t>(nums.size());

    int32_t i = 0;
    while (i < n) {
        const int32_t v = nums[static_cast<size_t>(i)];
        if (v >= 1 && v <= n && nums[static_cast<size_t>(v - 1)] != v) {
            const auto target = static_cast<size_t>(v - 1);
            nums[static_cast<size_t>(i)] = nums[target];
            nums[target] = v;
        } else {
            i++;
        }
    }

    for (i = 0; i < n; i++) {
        if (nums[static_cast<size_t>(i)] != i + 1) {
            return i + 1;
        }
    }

    return n + 1;
}

// --- Test Suite ---

// Formats like Java's Arrays.toString: [1, 2, 3].
static std::string fmt(const std::vector<int32_t>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", v[i]);
    }
    out += "]";
    return out;
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const std::vector<std::vector<int32_t>> inputs = {
        {3, 4, -1, 1},
        {1, 2, 0},
        {1, 2, 3},
        {},
        {-1, -2, -3},
        {1, 1, 2, 2},  // duplicates
        {2, 2, 2, 2},  // duplicates, missing 1
        {7, 8, 9, 11, 12},
    };
    const std::vector<int32_t> expected = {2, 3, 4, 1, 1, 3, 1, 1};

    for (size_t i = 0; i < inputs.size(); i++) {
        std::vector<int32_t> inputCopy = inputs[i];
        const int32_t result = firstMissingPositive(inputCopy);
        check(static_cast<int>(i) + 1, result == expected[i],
              std::format("Input: {} | Expected: {}, Got: {}", fmt(inputs[i]), expected[i], result));
    }

    return failures > 0 ? 1 : 0;
}
