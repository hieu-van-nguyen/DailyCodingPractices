/*
 * This problem was asked by Facebook.
 *
 * Given an array of integers, write a function to determine whether the
 * array could become non-decreasing by modifying at most 1 element.
 *
 * For example, given the array [10, 5, 7], you should return true, since
 * we can modify the 10 into a 1 to make the array non-decreasing.
 *
 * Given the array [10, 5, 1], you should return false, since we can't
 * modify any one element to get a non-decreasing array.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <vector>

/**
 * Scan for violations (nums[i] > nums[i + 1]). More than one violation means a single edit can't fix it. On the
 * one violation found, check whether it can be repaired by effectively lowering nums[i] (always possible, since
 * we can set it to anything, e.g. down to nums[i - 1]) or by effectively raising nums[i + 1] -- that only works if
 * nums[i - 1] <= nums[i + 1] (otherwise nums[i - 1] would still exceed the raised nums[i + 1]). If neither
 * repair direction is blocked by the array's edges, one change suffices.
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(1)
 */
bool canBeNonDecreasing(const std::vector<int32_t>& nums) {
    const auto n = static_cast<int32_t>(nums.size());
    const auto at = [&nums](int32_t index) { return nums[static_cast<size_t>(index)]; };
    int32_t violationIndex = -1;

    for (int32_t i = 0; i < n - 1; i++) {
        if (at(i) > at(i + 1)) {
            if (violationIndex != -1) {
                return false;
            }
            violationIndex = i;
        }
    }

    if (violationIndex == -1) {
        return true;
    }

    const int32_t i = violationIndex;
    const bool canLowerLeft = (i == 0) || (at(i - 1) <= at(i + 1));
    const bool canRaiseRight = (i + 2 >= n) || (at(i) <= at(i + 2));

    return canLowerLeft || canRaiseRight;
}

// --- Test Suite ---

// Java's Arrays.toString: [1, 2, 3]
static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    out += ']';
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
        {10, 5, 7},
        {10, 5, 1},
        {1, 2, 3},              // already non-decreasing
        {},
        {1},
        {4, 2, 3},              // lower the 4 down to <=2
        {3, 4, 2, 3},           // neither lowering the 4 nor raising the 2 repairs both neighbors
        {5, 7, 1, 8},           // raise the 1 up to between 7 and 8
    };
    const std::vector<bool> expected = {true, false, true, true, true, true, false, true};

    for (size_t i = 0; i < inputs.size(); i++) {
        const bool result = canBeNonDecreasing(inputs[i]);
        check(static_cast<int>(i) + 1, result == expected[i],
              std::format("nums={} | Expected: {}, Got: {}", fmt(inputs[i]), static_cast<bool>(expected[i]), result));
    }

    return failures > 0 ? 1 : 0;
}
