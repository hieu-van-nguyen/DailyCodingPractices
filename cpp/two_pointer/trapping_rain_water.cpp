/*
 * This problem was asked by Facebook.
 *
 * You are given an array of non-negative integers that represents a
 * two-dimensional elevation map where each element is unit-width wall and
 * the integer is the height. Suppose it will rain and all spots between two
 * walls get filled up.
 *
 * Compute how many units of water remain trapped on the map in O(N) time
 * and O(1) space.
 *
 * For example, given the input [2, 1, 2], we can hold 1 unit of water in
 * the middle.
 *
 * Given the input [3, 0, 1, 3, 0, 5], we can hold 3 units in the first
 * index, 2 in the second, and 3 in the fourth index (we cannot hold 5 since
 * it would run off to the left), so we can trap 8 units of water.
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <vector>

/**
 * Two pointers closing in from both ends, tracking the highest wall seen so far on each side. The water level
 * above any position is bounded by the shorter of (tallest wall to its left, tallest wall to its right), so
 * whichever side currently has the shorter running max is the side we can safely resolve next: that
 * position's trapped water is exactly that running max minus its own height (or zero). This avoids the O(n)
 * extra space that precomputed left-max/right-max arrays would use. The total is accumulated in an int64_t
 * (Java long).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
int64_t trap(const std::vector<int32_t>& heights) {
    if (heights.empty()) {
        return 0;
    }

    size_t left = 0;
    size_t right = heights.size() - 1;
    int32_t leftMax = heights[left];
    int32_t rightMax = heights[right];
    int64_t trapped = 0;

    while (left < right) {
        if (leftMax <= rightMax) {
            left++;
            leftMax = std::max(leftMax, heights[left]);
            trapped += static_cast<int64_t>(leftMax) - heights[left];
        } else {
            right--;
            rightMax = std::max(rightMax, heights[right]);
            trapped += static_cast<int64_t>(rightMax) - heights[right];
        }
    }

    return trapped;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Arrays.toString for an int array. */
static std::string fmt(const std::vector<int32_t>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", v[i]);
    }
    return out + "]";
}

int main() {
    const std::vector<std::vector<int32_t>> inputs = {
        {2, 1, 2},
        {3, 0, 1, 3, 0, 5},
        {},
        {5},
        {5, 4, 3, 2, 1},                 // strictly decreasing, nothing trapped
        {1, 2, 3, 4, 5},                 // strictly increasing, nothing trapped
        {0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1},  // classic LeetCode example
    };
    const std::vector<int64_t> expecteds = {1, 8, 0, 0, 0, 0, 6};

    for (size_t i = 0; i < inputs.size(); i++) {
        int64_t result = trap(inputs[i]);
        check(static_cast<int>(i) + 1, result == expecteds[i],
              std::format("Input: {} | Expected: {}, Got: {}", fmt(inputs[i]), expecteds[i], result));
    }

    return failures > 0 ? 1 : 0;
}
