/*
 * This problem was asked by Amazon.
 *
 * An sorted array of integers was rotated an unknown number of times.
 *
 * Given such an array, find the index of the element in the array in
 * faster than linear time. If the element doesn't exist in the array,
 * return null.
 *
 * For example, given the array [13, 18, 25, 2, 8, 10] and the element 8,
 * return 4 (the index of 8 in the array).
 *
 * You can assume all the integers in the array are unique.
 */

#include <cstdint>
#include <iostream>
#include <optional>
#include <string>
#include <vector>

/**
 * Modified binary search: at each step, at least one half of [lo, mid] / [mid, hi] is guaranteed to be
 * normally sorted (since the array is just one sorted array rotated once). Check which half is sorted via the
 * endpoints, then check whether the target falls within that sorted half's range to decide which side to
 * continue into -- same halving as plain binary search, just with an extra branch to find the sorted half
 * first.
 *
 * Returns the index of the target as a std::optional<int32_t>, or std::nullopt if it is not present (including
 * for an empty array).
 *
 * Time Complexity: O(log n)
 * Space Complexity: O(1)
 */
static std::optional<int32_t> searchRotated(const std::vector<int32_t>& nums, int32_t target) {
    int32_t lo = 0;
    int32_t hi = static_cast<int32_t>(nums.size()) - 1;
    auto at = [&nums](int32_t i) { return nums[static_cast<size_t>(i)]; };

    while (lo <= hi) {
        int32_t mid = lo + (hi - lo) / 2;
        if (at(mid) == target) {
            return mid;
        }

        if (at(lo) <= at(mid)) {          // left half [lo, mid] is sorted
            if (at(lo) <= target && target < at(mid)) {
                hi = mid - 1;
            } else {
                lo = mid + 1;
            }
        } else {                          // right half [mid, hi] is sorted
            if (at(mid) < target && target <= at(hi)) {
                lo = mid + 1;
            } else {
                hi = mid - 1;
            }
        }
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

/** Java's Arrays.toString for int arrays. */
static std::string fmt(const std::vector<int32_t>& v) {
    std::string s = "[";
    for (size_t i = 0; i < v.size(); i++) {
        if (i > 0) {
            s += ", ";
        }
        s += std::to_string(v[i]);
    }
    return s + "]";
}

/** Java's String.valueOf(Integer): the number or "null". */
static std::string str(const std::optional<int32_t>& v) {
    return v ? std::to_string(*v) : "null";
}

int main() {
    const std::vector<std::vector<int32_t>> inputs = {
        {13, 18, 25, 2, 8, 10},
        {13, 18, 25, 2, 8, 10},
        {13, 18, 25, 2, 8, 10},
        {13, 18, 25, 2, 8, 10},     // 99: not present
        {1, 2, 3, 4, 5},            // not rotated at all
        {1},                        // single element
        {},                         // empty array
    };
    const std::vector<int32_t> targets = {8, 13, 10, 99, 4, 1, 5};
    const std::vector<std::optional<int32_t>> expecteds = {4, 0, 5, std::nullopt, 3, 0, std::nullopt};

    for (size_t i = 0; i < inputs.size(); i++) {
        std::optional<int32_t> result = searchRotated(inputs[i], targets[i]);
        bool ok = result == expecteds[i];
        check(static_cast<int>(i) + 1, ok,
              "nums=" + fmt(inputs[i]) + ", target=" + std::to_string(targets[i]) + " | Expected: "
                  + str(expecteds[i]) + ", Got: " + str(result));
    }

    return failures > 0 ? 1 : 0;
}
