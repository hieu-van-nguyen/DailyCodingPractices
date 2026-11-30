/*
 * This problem was asked by Google.
 *
 * Given an array of integers and a number k, where 1 <= k <= length of the
 * array, compute the maximum values of each subarray of length k.
 *
 * For example, given array = [10, 5, 2, 7, 8, 7] and k = 3, we should get:
 * [10, 7, 8, 8], since:
 *
 * 10 = max(10, 5, 2)
 * 7 = max(5, 2, 7)
 * 8 = max(2, 7, 8)
 * 8 = max(7, 8, 7)
 *
 * Do this in O(n) time and O(k) space. You can modify the input array
 * in-place and you do not need to store the results. You can simply print
 * them out as you compute them.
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

/**
 * Monotonic decreasing deque of indices: before adding the current index, pop from the back any indices
 * whose values are &lt;= the current value (they can never be the max again while the current value is in
 * the window). Pop from the front any index that has fallen out of the window (done before the push, so at most k indices are ever held). The front of the deque is
 * always the max for the current window. The deque is a small circular buffer of capacity k, so the working
 * space really is O(k).
 *
 * <p>Returns an empty vector for an empty input, k &lt;= 0, or k larger than the array.
 *
 * <p>Time Complexity: O(n) - each index is pushed and popped at most once
 * <p>Space Complexity: O(k) working space (the deque holds at most k indices); the returned vector is
 * O(n-k+1) and not counted toward the problem's O(k) bound
 */
static std::vector<int32_t> slidingWindowMaximum(const std::vector<int32_t>& nums, int32_t k) {
    const auto n = static_cast<int32_t>(nums.size());
    if (n == 0 || k <= 0 || k > n) {
        return {};
    }

    // circular buffer of indices, values in decreasing order
    std::vector<int32_t> window(static_cast<size_t>(k));
    int32_t head = 0;
    int32_t size = 0;
    std::vector<int32_t> result(static_cast<size_t>(n - k + 1));

    for (int32_t i = 0; i < n; ++i) {
        if (size > 0 && window[static_cast<size_t>(head)] <= i - k) {          // front index has fallen out of the window
            head = (head + 1) % k;
            --size;
        }
        while (size > 0 &&
               nums[static_cast<size_t>(window[static_cast<size_t>((head + size - 1) % k)])] <= nums[static_cast<size_t>(i)]) {
            --size;
        }
        window[static_cast<size_t>((head + size) % k)] = i;
        ++size;

        if (i >= k - 1) {
            result[static_cast<size_t>(i - k + 1)] = nums[static_cast<size_t>(window[static_cast<size_t>(head)])];
        }
    }

    return result;
}

/** Independent oracle: scan every window. */
static std::vector<int32_t> slidingWindowMaximumBruteForce(const std::vector<int32_t>& nums, int32_t k) {
    const auto n = static_cast<int32_t>(nums.size());
    if (n == 0 || k <= 0 || k > n) {
        return {};
    }
    std::vector<int32_t> result(static_cast<size_t>(n - k + 1));
    for (size_t start = 0; start < result.size(); ++start) {
        int32_t maxValue = nums[start];
        for (size_t i = start + 1; i < start + static_cast<size_t>(k); ++i) {
            maxValue = std::max(maxValue, nums[i]);
        }
        result[start] = maxValue;
    }
    return result;
}

// --- Test Suite ---

/** Java-style uniform LCG (java.util.Random), so seeds reproduce Java's exact streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            int32_t u = r;
            r = u % bound;
            while (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m)) < 0) {
                u = next(31);
                r = u % bound;
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;
};

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Arrays.toString form: [1, 2, 3]. */
static std::string fmt(const std::vector<int32_t>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(v[i]);
    }
    return out + "]";
}

int main() {
    const std::vector<std::vector<int32_t>> inputs = {
        {10, 5, 2, 7, 8, 7},
        {1, 2, 3, 4, 5},
        {5, 4, 3, 2, 1},
        {9},
        {4, 4, 4, 4},
        {1, 3, -1, -3, 5, 3, 6, 7},
    };
    const std::vector<int32_t> ks = {3, 1, 5, 1, 2, 3};
    const std::vector<std::vector<int32_t>> expecteds = {
        {10, 7, 8, 8},
        {1, 2, 3, 4, 5},
        {5},
        {9},
        {4, 4, 4},
        {3, 3, 5, 5, 6, 7},
    };

    int number = 0;
    for (size_t i = 0; i < inputs.size(); ++i) {
        ++number;
        const std::vector<int32_t> result = slidingWindowMaximum(inputs[i], ks[i]);
        check(number, result == expecteds[i],
              std::format("Input: {}, k={} | Expected: {}, Got: {}", fmt(inputs[i]), ks[i], fmt(expecteds[i]), fmt(result)));
    }

    // Extra (Java): degenerate arguments return an empty array.
    ++number;
    check(number,
          slidingWindowMaximum({}, 3).empty() && slidingWindowMaximum({1, 2}, 0).empty() &&
              slidingWindowMaximum({1, 2}, 3).empty(),
          "empty input, k <= 0 and k > n give an empty result");

    // Extra (Java): seeded random arrays match the brute-force oracle (including negatives and extremes).
    ++number;
    JavaRandom rng(71);
    int bad = 0;
    for (int round = 0; round < 1000; ++round) {
        std::vector<int32_t> nums(static_cast<size_t>(1 + rng.nextInt(20)));
        for (int32_t& value : nums) {
            value = rng.nextInt(9) - 4;
        }
        if (round % 50 == 0) {
            nums.front() = std::numeric_limits<int32_t>::min();
            nums.back() = std::numeric_limits<int32_t>::max();
        }
        const int32_t k = 1 + rng.nextInt(static_cast<int32_t>(nums.size()));
        if (slidingWindowMaximum(nums, k) != slidingWindowMaximumBruteForce(nums, k)) {
            ++bad;
        }
    }
    check(number, bad == 0, std::format("1000 seeded random arrays match the brute-force oracle | Bad: {}", bad));

    // Extra (Java): large input runs in linear time.
    ++number;
    const int32_t n = 1'000'000;
    std::vector<int32_t> big(static_cast<size_t>(n));
    for (int32_t i = 0; i < n; ++i) {
        big[static_cast<size_t>(i)] = static_cast<int32_t>(static_cast<int64_t>(i) * 7919 % 10007);
    }
    const std::vector<int32_t> maxima = slidingWindowMaximum(big, 1000);
    const std::vector<int32_t> firstWindow =
        slidingWindowMaximumBruteForce(std::vector<int32_t>(big.begin(), big.begin() + 1000), 1000);
    const std::vector<int32_t> lastWindow =
        slidingWindowMaximumBruteForce(std::vector<int32_t>(big.end() - 1000, big.end()), 1000);
    check(number,
          maxima.size() == static_cast<size_t>(n - 999) && maxima.front() == firstWindow[0] &&
              maxima.back() == lastWindow[0],
          std::format("{} elements with a window of 1000 (first and last windows checked)", n));

    return failures > 0 ? 1 : 0;
}
