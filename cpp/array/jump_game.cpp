/*
 * This problem was asked by Pinterest.
 *
 * Given an integer list where each number represents the number of hops
 * you can make, determine whether you can reach to the last index starting
 * at index 0.
 *
 * For example, [2, 0, 1, 0] returns True while [1, 1, 0, 1] returns False
 *
 * This problem was asked by Google.
 *
 * You are given an array of nonnegative integers. Let's say you start at
 * the beginning of the array and are trying to advance to the end. You can
 * advance at most, the number of steps that you're currently on. Determine
 * whether you can get to the end of the array.
 *
 * For example, given the array [1, 3, 1, 2, 0, 1], we can go from indices
 * 0 -> 1 -> 3 -> 5, so return true.
 *
 * Given the array [1, 2, 1, 0, 0], we can't reach the end, so return false
 * (Same problem; "at most" is covered because the greedy tracks the
 * farthest reachable index, and any shorter hop lands on a smaller index
 * already counted.)
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <vector>

/**
 * Greedy: track `farthest`, the furthest index reachable from any index visited so far. If the scan
 * ever arrives at an index beyond `farthest`, that index is unreachable (everything before it ran out
 * of hops), so the end is unreachable too. Reaching or passing the last index means success. Arrays of
 * length 0 or 1 are trivially "at the end" and return true.
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(1)
 */
static bool canReachEnd(const std::vector<int32_t>& nums) {
    if (nums.size() <= 1) {
        return true;
    }

    const auto last = static_cast<int64_t>(nums.size()) - 1;
    int64_t farthest = 0;
    for (size_t i = 0; i < nums.size(); i++) {
        const auto index = static_cast<int64_t>(i);
        if (index > farthest) {
            return false;
        }
        farthest = std::max(farthest, index + nums[i]);
        if (farthest >= last) {
            return true;
        }
    }
    return false;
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
        {2, 0, 1, 0},
        {1, 1, 0, 1},
        {0},  // already at the last index
        {},
        {3, 2, 1, 0, 4},  // every path stalls at the 0
        {2, 3, 1, 1, 4},
        {1, 0},
        {0, 1},              // stuck at index 0
        {1, 3, 1, 2, 0, 1},  // 0 -> 1 -> 3 -> 5
        {1, 2, 1, 0, 0},
    };
    const std::vector<bool> expected = {true, false, true, true, false, true, true, false, true, false};

    for (size_t i = 0; i < inputs.size(); i++) {
        const bool result = canReachEnd(inputs[i]);
        check(static_cast<int>(i) + 1, result == expected[i],
              std::format("nums={} | Expected: {}, Got: {}", fmt(inputs[i]), static_cast<bool>(expected[i]), result));
    }

    return failures > 0 ? 1 : 0;
}
