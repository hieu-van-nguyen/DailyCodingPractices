/*
 * This problem was asked by Google.
 *
 * Given an array of integers, return a new array where each element in the
 * new array is the number of smaller elements to the right of that element
 * in the original input array.
 *
 * For example, given the array [3, 4, 9, 6, 1], return [1, 1, 2, 1, 0],
 * since:
 *
 * - There is 1 smaller element to the right of 3
 * - There is 1 smaller element to the right of 4
 * - There are 2 smaller elements to the right of 9
 * - There is 1 smaller element to the right of 6
 * - There are no smaller elements to the right of 1
 *
 * (Same merge-sort counting idea as count_inversions.cpp, but attributing
 * the count to each element instead of summing it.)
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

void sortRange(const std::vector<int32_t>& nums, std::vector<int32_t>& counts, std::vector<size_t>& order, size_t lo,
               size_t hi) {
    if (hi - lo <= 1) {
        return;
    }
    const size_t mid = (lo + hi) / 2;
    sortRange(nums, counts, order, lo, mid);
    sortRange(nums, counts, order, mid, hi);

    const std::vector<size_t> left(order.begin() + static_cast<std::ptrdiff_t>(lo),
                                   order.begin() + static_cast<std::ptrdiff_t>(mid));
    const std::vector<size_t> right(order.begin() + static_cast<std::ptrdiff_t>(mid),
                                    order.begin() + static_cast<std::ptrdiff_t>(hi));
    size_t i = 0;
    size_t j = 0;
    for (size_t k = lo; k < hi; ++k) {
        if (j == right.size() || (i < left.size() && nums[left[i]] <= nums[right[j]])) {
            counts[left[i]] += static_cast<int32_t>(j);
            order[k] = left[i];
            ++i;
        } else {
            order[k] = right[j];
            ++j;
        }
    }
}

}  // namespace

/**
 * Merge sort over indices, ordered by value. While merging a sorted left half with a sorted right half, every
 * right element taken before a given left element is strictly smaller than it (ties take the left element
 * first, so equal values are not counted) and sits to its right in the original array, so that left element's
 * count grows by the number of right elements already taken. The input array is not modified.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
std::vector<int32_t> countSmaller(const std::vector<int32_t>& nums) {
    const size_t n = nums.size();
    std::vector<int32_t> counts(n, 0);
    std::vector<size_t> order(n);
    for (size_t i = 0; i < n; ++i) {
        order[i] = i;
    }
    sortRange(nums, counts, order, 0, n);
    return counts;
}

/** Independent O(n^2) oracle used only to cross-check small inputs. */
std::vector<int32_t> countSmallerByBruteForce(const std::vector<int32_t>& nums) {
    std::vector<int32_t> result(nums.size(), 0);
    for (size_t i = 0; i < nums.size(); ++i) {
        for (size_t j = i + 1; j < nums.size(); ++j) {
            if (nums[j] < nums[i]) {
                ++result[i];
            }
        }
    }
    return result;
}

// --- Test Suite ---

namespace {

/** Exact java.util.Random 48-bit LCG so that seeds reproduce Java's streams. */
class Random {
public:
    explicit Random(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & mask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        int32_t u = r;
        while (true) {
            r = u % bound;
            // Java detects the rejection region through signed overflow of u - r + m; do it unsigned here.
            const uint32_t probe = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(probe) >= 0) {
                break;
            }
            u = next(31);
        }
        return r;
    }

private:
    static constexpr uint64_t mask = (uint64_t{1} << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & mask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

/** Java's Arrays.toString for an int array: [1, 2, 3]. */
std::string fmt(const std::vector<int32_t>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(v[i]);
    }
    return out + "]";
}

}  // namespace

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const std::vector<std::vector<int32_t>> inputs = {
        {3, 4, 9, 6, 1},
        {},
        {5},
        {5, 4, 3, 2, 1},  // strictly decreasing
        {1, 2, 3, 4},     // strictly increasing
        {2, 2, 2},        // equal values are not "smaller"
        {2, 0, 1},
        {-1, -1},
    };
    const std::vector<std::vector<int32_t>> expecteds = {
        {1, 1, 2, 1, 0}, {}, {0}, {4, 3, 2, 1, 0}, {0, 0, 0, 0}, {0, 0, 0}, {2, 0, 0}, {0, 0},
    };

    int number = 0;
    for (size_t i = 0; i < inputs.size(); ++i) {
        ++number;
        const std::vector<int32_t> snapshot = inputs[i];
        const std::vector<int32_t> result = countSmaller(inputs[i]);
        const bool ok = result == expecteds[i] && inputs[i] == snapshot;
        check(number, ok,
              std::format("nums={} | Expected: {}, Got: {}", fmt(inputs[i]), fmt(expecteds[i]), fmt(result)));
    }

    ++number;
    Random rng(2026);
    int mismatches = 0;
    for (int round = 0; round < 300; ++round) {
        std::vector<int32_t> nums(static_cast<size_t>(rng.nextInt(13)));
        for (size_t i = 0; i < nums.size(); ++i) {
            nums[i] = rng.nextInt(11) - 5;
        }
        if (countSmaller(nums) != countSmallerByBruteForce(nums)) {
            ++mismatches;
        }
    }
    check(number, mismatches == 0,
          std::format("300 seeded random arrays (with duplicates) match the O(n^2) oracle | Mismatches: {}", mismatches));

    return failures > 0 ? 1 : 0;
}
