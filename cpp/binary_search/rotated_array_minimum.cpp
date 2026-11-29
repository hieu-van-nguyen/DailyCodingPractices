/*
 * This problem was asked by Uber.
 *
 * Suppose an array sorted in ascending order is rotated at some pivot
 * unknown to you beforehand. Find the minimum element in O(log N) time. You
 * may assume the array does not contain duplicates.
 *
 * For example, given [5, 7, 10, 3, 4], return 3
 */

#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

/**
 * Same search over any random-access source: read(i) returns the i-th element of an
 * array of the given size. It lets the tests count how many elements are read.
 */
static int32_t findMinimum(int32_t size, const std::function<int32_t(int32_t)>& read) {
    if (size == 0) {
        throw std::invalid_argument("array is empty");
    }
    int32_t lo = 0;
    int32_t hi = size - 1;
    while (lo < hi) {
        int32_t mid = lo + (hi - lo) / 2;
        if (read(mid) > read(hi)) {
            lo = mid + 1;
        } else {
            hi = mid;
        }
    }
    return read(lo);
}

/**
 * Binary search for the rotation point. Compare the middle element with the right end: if nums[mid] >
 * nums[hi], the drop (and so the minimum) lies strictly to the right of mid; otherwise the minimum is at mid
 * or to its left, so hi = mid. The range shrinks until lo == hi. Without duplicates the comparison is always
 * decisive. (With duplicates it would not be, and the worst case degrades to O(n).)
 *
 * An array that was not rotated (or rotated by a full turn) returns its first element. An empty array
 * throws std::invalid_argument (Java's IllegalArgumentException).
 *
 * Time Complexity: O(log n)
 * Space Complexity: O(1)
 */
static int32_t findMinimum(const std::vector<int32_t>& nums) {
    return findMinimum(static_cast<int32_t>(nums.size()),
                       [&nums](int32_t i) { return nums[static_cast<size_t>(i)]; });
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

int main() {
    const std::vector<std::vector<int32_t>> inputs = {
        {5, 7, 10, 3, 4},
        {1, 2, 3, 4, 5},            // not rotated
        {2, 1},
        {9},
        {3, 4, 5, 1, 2},
        {4, 5, 6, 7, 0, 1, 2},
        {2, 3, 4, 5, 1},            // pivot at the very end
        {5, 1, 2, 3, 4},            // pivot right after the first element
        {-3, -2, -9, -8, -5},
    };
    const std::vector<int32_t> expecteds = {3, 1, 1, 9, 1, 0, 1, 1, -9};

    int number = 0;
    for (size_t i = 0; i < inputs.size(); i++) {
        number++;
        int32_t result = findMinimum(inputs[i]);
        check(number, result == expecteds[i],
              std::format("nums={} | Expected: {}, Got: {}", fmt(inputs[i]), expecteds[i], result));
    }

    number++;
    std::vector<std::string> bad;
    for (int32_t n = 1; n < 40; n++) {
        std::vector<int32_t> base(static_cast<size_t>(n));
        for (int32_t i = 0; i < n; i++) {
            base[static_cast<size_t>(i)] = 10 + 3 * i;
        }
        for (int32_t r = 0; r < n; r++) {
            std::vector<int32_t> rotated(static_cast<size_t>(n));
            for (int32_t i = 0; i < n; i++) {
                rotated[static_cast<size_t>(i)] = base[static_cast<size_t>((i + r) % n)];
            }
            if (findMinimum(rotated) != base[0]) {
                bad.push_back(fmt(rotated));
            }
        }
    }
    check(number, bad.empty(), "every rotation of sorted arrays of length 1..39 | Bad: "
                                   + (bad.empty() ? std::string("[]") : bad[0]));

    number++;
    // Count element reads through a wrapper to confirm logarithmic behaviour.
    std::vector<int32_t> big(1'000'000);
    for (int32_t i = 0; i < 500'000; i++) {
        big[static_cast<size_t>(i)] = 500'000 + i;
        big[static_cast<size_t>(500'000 + i)] = i;
    }
    int32_t reads = 0;
    int32_t result = findMinimum(static_cast<int32_t>(big.size()), [&](int32_t i) {
        reads++;
        return big[static_cast<size_t>(i)];
    });
    check(number, result == 0 && reads < 100, std::format("1,000,000 elements read in O(log n) | Reads: {}", reads));

    number++;
    bool threw = false;
    try {
        findMinimum(std::vector<int32_t>{});
    } catch (const std::invalid_argument&) {
        threw = true;
    }
    check(number, threw, "empty array raises IllegalArgumentException");

    return failures > 0 ? 1 : 0;
}
