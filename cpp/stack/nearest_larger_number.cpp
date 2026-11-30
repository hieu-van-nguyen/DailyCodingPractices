/*
 * This problem was asked by Google.
 *
 * Given an array of numbers and an index i, return the index of the
 * nearest larger number of the number at index i, where distance is
 * measured in array indices.
 *
 * For example, given [4, 1, 3, 5, 6] and index 0, you should return 3.
 *
 * If two distances to larger numbers are the equal, then return any one of
 * them. If the array at i doesn't have a nearest larger integer, then
 * return std::nullopt.
 *
 * Follow-up: If you can preprocess the array, can you do this in constant
 * time?
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <vector>

/**
 * Single-query version: expand outward from i one step at a time and return the first index holding a larger
 * value. On a tie in distance the left index is returned. Returns std::nullopt when no larger number exists; an
 * index outside the array throws std::out_of_range.
 *
 * Time Complexity: O(n) per query
 * Space Complexity: O(1)
 */
static std::optional<int32_t> nearestLargerScan(const std::vector<int32_t>& nums, int32_t i) {
    const auto n = static_cast<int32_t>(nums.size());
    if (i < 0 || i >= n) {
        throw std::out_of_range(std::format("index {} out of range for length {}", i, n));
    }
    for (int32_t distance = 1; distance < n; distance++) {
        const int32_t left = i - distance;
        const int32_t right = i + distance;
        if (left >= 0 && nums[static_cast<std::size_t>(left)] > nums[static_cast<std::size_t>(i)]) {
            return left;
        }
        if (right < n && nums[static_cast<std::size_t>(right)] > nums[static_cast<std::size_t>(i)]) {
            return right;
        }
    }
    return std::nullopt;
}

/** Index of the nearest larger value on one side (visiting indices in the given order), via a monotonic stack. */
static std::vector<std::optional<int32_t>> nearestLargerOneSide(const std::vector<int32_t>& nums, bool leftToRight) {
    const auto n = static_cast<int32_t>(nums.size());
    std::vector<std::optional<int32_t>> result(nums.size());
    std::vector<int32_t> stack;
    for (int32_t step = 0; step < n; step++) {
        const int32_t j = leftToRight ? step : n - 1 - step;
        const auto js = static_cast<std::size_t>(j);
        while (!stack.empty() && nums[static_cast<std::size_t>(stack.back())] <= nums[js]) {
            stack.pop_back();
        }
        result[js] = stack.empty() ? std::nullopt : std::optional<int32_t>(stack.back());
        stack.push_back(j);
    }
    return result;
}

/**
 * Follow-up: with O(n) preprocessing every query becomes an O(1) table lookup. Two monotonic-stack sweeps find,
 * for each index, the nearest larger value to its left and to its right; the closer of the two (left on a tie)
 * is stored as the answer (std::nullopt where there is none).
 *
 * Time Complexity: O(n) preprocessing, O(1) per query afterwards
 * Space Complexity: O(n)
 */
static std::vector<std::optional<int32_t>> preprocessNearestLarger(const std::vector<int32_t>& nums) {
    const std::size_t n = nums.size();
    const std::vector<std::optional<int32_t>> left = nearestLargerOneSide(nums, true);
    const std::vector<std::optional<int32_t>> right = nearestLargerOneSide(nums, false);

    std::vector<std::optional<int32_t>> answers(n);
    for (std::size_t k = 0; k < n; k++) {
        const auto i = static_cast<int32_t>(k);
        const std::optional<int32_t> l = left[k];
        const std::optional<int32_t> r = right[k];
        if (!l.has_value()) {
            answers[k] = r;
        } else if (!r.has_value()) {
            answers[k] = l;
        } else {
            answers[k] = i - *l <= *r - i ? l : r;
        }
    }
    return answers;
}

// --- Test Suite ---

static std::string fmt(const std::vector<int32_t>& v) {
    std::string out = "[";
    for (std::size_t i = 0; i < v.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(v[i]);
    }
    return out + "]";
}

static std::string fmt(const std::optional<int32_t>& v) {
    return v.has_value() ? std::to_string(*v) : "null";
}

static std::string fmt(const std::vector<std::string>& v) {
    std::string out = "[";
    for (std::size_t i = 0; i < v.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += v[i];
    }
    return out + "]";
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const std::vector<int32_t> nums = {4, 1, 3, 5, 6};
    const std::vector<std::vector<int32_t>> arrays = {nums, nums, nums, nums, {5}};
    const std::vector<int32_t> indices = {0, 1, 2, 4, 0};
    // 4 and 5 (the maximum, and the single element) have no larger element.
    const std::vector<std::optional<int32_t>> expecteds = {3, 0, 3, std::nullopt, std::nullopt};
    // Tie: equal distance on both sides -> either answer is acceptable.
    const std::vector<int32_t> tie = {9, 1, 9};

    int testNumber = 0;
    for (std::size_t c = 0; c < arrays.size(); c++) {
        testNumber++;
        const std::optional<int32_t> scan = nearestLargerScan(arrays[c], indices[c]);
        const std::optional<int32_t> table = preprocessNearestLarger(arrays[c])[static_cast<std::size_t>(indices[c])];
        const bool ok = scan == expecteds[c] && table == expecteds[c];
        check(testNumber, ok,
              std::format("nums={}, i={} | Expected: {}, scan: {}, preprocessed: {}", fmt(arrays[c]), indices[c],
                          fmt(expecteds[c]), fmt(scan), fmt(table)));
    }

    testNumber++;
    const std::optional<int32_t> tieScan = nearestLargerScan(tie, 1);
    const std::optional<int32_t> tieTable = preprocessNearestLarger(tie)[1];
    const bool tieOk = (tieScan == 0 || tieScan == 2) && (tieTable == 0 || tieTable == 2);
    check(testNumber, tieOk,
          std::format("tie at equal distance -> either index | scan: {}, preprocessed: {}", fmt(tieScan), fmt(tieTable)));

    // The two strategies must agree (up to ties) on every index of varied arrays.
    testNumber++;
    const std::vector<std::vector<int32_t>> samples = {
        {4, 1, 3, 5, 6}, {6, 5, 4, 3}, {1, 2, 3, 4}, {3, 1, 4, 1, 5, 9, 2, 6}, {2, 2, 2}};
    std::vector<std::string> mismatches;
    for (const std::vector<int32_t>& arr : samples) {
        const std::vector<std::optional<int32_t>> table = preprocessNearestLarger(arr);
        for (std::size_t k = 0; k < arr.size(); k++) {
            const auto i = static_cast<int32_t>(k);
            const std::optional<int32_t> scan = nearestLargerScan(arr, i);
            if (!scan.has_value() || !table[k].has_value()) {
                if (scan != table[k]) {
                    mismatches.push_back(fmt(arr) + "@" + std::to_string(i));
                }
            } else if (std::abs(*scan - i) != std::abs(*table[k] - i) ||
                       arr[static_cast<std::size_t>(*table[k])] <= arr[k]) {
                mismatches.push_back(fmt(arr) + "@" + std::to_string(i));
            }
        }
    }
    const std::vector<std::string> head(
        mismatches.begin(), mismatches.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(3, mismatches.size())));
    check(testNumber, mismatches.empty(),
          std::format("scan and preprocessed table agree on every index | Mismatches: {}", fmt(head)));

    testNumber++;
    check(testNumber, preprocessNearestLarger({}).empty(), "empty array");

    return failures > 0 ? 1 : 0;
}
