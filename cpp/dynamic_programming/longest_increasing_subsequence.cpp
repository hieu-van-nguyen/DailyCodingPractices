/*
 * This problem was asked by Microsoft.
 *
 * Given an array of numbers, find the length of the longest increasing
 * subsequence in the array. The subsequence does not necessarily have to
 * be contiguous.
 *
 * For example, given the array [0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3,
 * 11, 7, 15], the longest increasing subsequence has length 6: it is
 * 0, 2, 6, 9, 11, 15.
 *
 * This problem was asked by Facebook.
 *
 * Describe an algorithm to compute the longest increasing subsequence of an array of numbers in O(n log n) time.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <vector>

/** First index in tails[0..size) whose value is >= num (Python's bisect_left), or size if there is none. */
static size_t bisectLeft(const std::vector<int32_t>& tails, size_t size, int32_t num) {
    size_t low = 0;
    size_t high = size;
    while (low < high) {
        const size_t mid = static_cast<size_t>((static_cast<uint32_t>(low) + static_cast<uint32_t>(high)) >> 1);
        if (tails[mid] < num) {
            low = mid + 1;
        } else {
            high = mid;
        }
    }
    return low;
}

/**
 * Patience-sorting approach: maintain tails, where tails[k] is the smallest possible tail value of any
 * increasing subsequence of length k + 1 found so far. For each new number, binary search for the first tail
 * >= num and overwrite it (extending that subsequence length's best tail downward, which keeps future
 * extensions easier); if num is larger than every tail, it extends the longest subsequence found so far by
 * one. The final length of tails is the answer.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
static int32_t longestIncreasingSubsequence(const std::vector<int32_t>& nums) {
    std::vector<int32_t> tails(nums.size(), 0);
    size_t size = 0;
    for (const int32_t num : nums) {
        const size_t index = bisectLeft(tails, size, num);
        tails[index] = num;
        if (index == size) {
            size++;
        }
    }
    return static_cast<int32_t>(size);
}

/**
 * The O(n log n) algorithm above, extended to return an actual longest strictly increasing subsequence rather
 * than only its length. Besides tails (the smallest tail value for each length) it keeps
 * - tailIndex[k]: the position in nums of the element currently ending the best subsequence of length k + 1;
 * - previous[i]: the position of the element just before nums[i] in the best subsequence ending at i
 *   (-1 when there is none).
 *
 * Each number is placed by binary search (bisect-left, which makes the subsequence strictly increasing); its
 * predecessor is the tail of the next shorter length. Following the previous links back from the last tail
 * yields the subsequence.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
static std::vector<int32_t> longestIncreasingSubsequenceItems(const std::vector<int32_t>& nums) {
    const size_t n = nums.size();
    std::vector<int32_t> tails(n, 0);
    std::vector<int32_t> tailIndex(n, 0);
    std::vector<int32_t> previous(n, 0);
    size_t size = 0;
    for (size_t i = 0; i < n; i++) {
        const size_t k = bisectLeft(tails, size, nums[i]);
        tails[k] = nums[i];
        tailIndex[k] = static_cast<int32_t>(i);
        if (k == size) {
            size++;
        }
        previous[i] = k > 0 ? tailIndex[k - 1] : -1;
    }
    std::vector<int32_t> result(size, 0);
    int32_t i = size > 0 ? tailIndex[size - 1] : -1;
    for (size_t pos = size; pos-- > 0;) {
        result[pos] = nums[static_cast<size_t>(i)];
        i = previous[static_cast<size_t>(i)];
    }
    return result;
}

/** Independent oracle: the O(n^2) dynamic programme (length of the best subsequence ending at each position). */
static int32_t longestIncreasingSubsequenceQuadratic(const std::vector<int32_t>& nums) {
    std::vector<int32_t> best(nums.size(), 1);
    int32_t answer = 0;
    for (size_t i = 0; i < nums.size(); i++) {
        for (size_t j = 0; j < i; j++) {
            if (nums[j] < nums[i]) {
                best[i] = std::max(best[i], best[j] + 1);
            }
        }
        answer = std::max(answer, best[i]);
    }
    return answer;
}

/** java.util.Random's exact 48-bit LCG, so the seeded tests reproduce Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        for (int32_t u = r;; u = next(31)) {
            r = u % bound;
            // Java's "u - r + m < 0" relies on int overflow; do it unsigned.
            const uint32_t probe = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(probe) >= 0) {
                return r;
            }
        }
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Arrays.toString: [1, 2, 3]. */
static std::string fmt(const std::vector<int32_t>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", items[i]);
    }
    return out + "]";
}

static bool strictlyIncreasing(const std::vector<int32_t>& items) {
    for (size_t i = 1; i < items.size(); i++) {
        if (items[i - 1] >= items[i]) {
            return false;
        }
    }
    return true;
}

static bool isSubsequence(const std::vector<int32_t>& items, const std::vector<int32_t>& nums) {
    size_t pos = 0;
    for (const int32_t num : nums) {
        if (pos < items.size() && items[pos] == num) {
            pos++;
        }
    }
    return pos == items.size();
}

int main() {
    const std::vector<std::vector<int32_t>> inputs = {
        {0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15},
        {},
        {5},
        {5, 4, 3, 2, 1},          // strictly decreasing
        {1, 2, 3, 4, 5},          // strictly increasing
        {10, 9, 2, 5, 3, 7, 101, 18},  // classic example -> [2,3,7,101] or [2,3,7,18]
    };
    const std::vector<int32_t> expecteds = {6, 0, 1, 1, 5, 4};
    for (size_t i = 0; i < inputs.size(); i++) {
        const int32_t result = longestIncreasingSubsequence(inputs[i]);
        check(static_cast<int>(i) + 1, result == expecteds[i],
              std::format("nums={} | Expected: {}, Got: {}", fmt(inputs[i]), expecteds[i], result));
    }

    // --- second prompt: the O(n log n) algorithm, with the subsequence itself ---
    const std::vector<int32_t> sequence = {0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15};
    std::vector<int32_t> items = longestIncreasingSubsequenceItems(sequence);
    bool ok = items.size() == 6 && strictlyIncreasing(items) && isSubsequence(items, sequence);
    check(7, ok,
          "second prompt: an actual longest increasing subsequence (length 6) is returned in O(n log n) | Got: "
              + fmt(items));

    const std::vector<int32_t> decreasing = longestIncreasingSubsequenceItems({3, 2, 1});
    ok = longestIncreasingSubsequenceItems({}).empty()
         && longestIncreasingSubsequenceItems({7}) == std::vector<int32_t>{7}
         && (decreasing == std::vector<int32_t>{3} || decreasing == std::vector<int32_t>{2}
             || decreasing == std::vector<int32_t>{1})
         && longestIncreasingSubsequenceItems({2, 2, 2}) == std::vector<int32_t>{2}
         && longestIncreasingSubsequenceItems({1, 2, 3}) == std::vector<int32_t>{1, 2, 3};
    check(8, ok,
          "empty, single, decreasing, equal and increasing inputs (strictly increasing, so equal values do not chain)");

    JavaRandom rng(364);
    int bad = 0;
    std::string firstBad = "[]";
    for (int round = 0; round < 2000; round++) {
        std::vector<int32_t> nums(static_cast<size_t>(rng.nextInt(15)));
        for (size_t i = 0; i < nums.size(); i++) {
            nums[i] = rng.nextInt(17) - 8;
        }
        const std::vector<int32_t> found = longestIncreasingSubsequenceItems(nums);
        const int32_t expected = longestIncreasingSubsequenceQuadratic(nums);
        if (static_cast<int32_t>(found.size()) != expected
            || static_cast<int32_t>(found.size()) != longestIncreasingSubsequence(nums)
            || !strictlyIncreasing(found) || !isSubsequence(found, nums)) {
            if (bad == 0) {
                firstBad = fmt(nums);
            }
            bad++;
        }
    }
    check(9, bad == 0,
          "2000 seeded random arrays: the subsequence is strictly increasing, really occurs in the "
          "array, and has the optimal length from the O(n^2) oracle | Bad: " + firstBad);

    std::vector<int32_t> big(200'000);
    for (size_t i = 0; i < big.size(); i++) {
        big[i] = static_cast<int32_t>((static_cast<int64_t>(i) * 7919LL) % 100'003);
    }
    items = longestIncreasingSubsequenceItems(big);
    check(10, static_cast<int32_t>(items.size()) == longestIncreasingSubsequence(big) && strictlyIncreasing(items)
                  && isSubsequence(items, big),
          std::format("200000 elements in O(n log n) | Length {}", items.size()));

    // Extreme values must order correctly (no subtraction-based comparison that could overflow).
    const int32_t maxInt = std::numeric_limits<int32_t>::max();
    const int32_t minInt = std::numeric_limits<int32_t>::min();
    const std::vector<int32_t> extremes = {maxInt, minInt, 0, maxInt, minInt};
    check(11, longestIncreasingSubsequence(extremes) == 3
                  && longestIncreasingSubsequenceItems(extremes) == std::vector<int32_t>{minInt, 0, maxInt},
          "extreme int values compare correctly | Got: " + fmt(longestIncreasingSubsequenceItems(extremes)));

    return failures > 0 ? 1 : 0;
}
