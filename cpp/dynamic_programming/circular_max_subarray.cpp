/*
 * This problem was asked by Facebook.
 *
 * Given a circular array, compute its maximum subarray sum in O(n) time. A
 * subarray can be empty, and in this case the sum is 0.
 *
 * For example, given [8, -1, 3, 4], return 15 as we choose the numbers 3,
 * 4, and 8 where the 8 is obtained from wrapping around.
 *
 * Given [-4, 5, 1, 0], return 6 as we choose the numbers 5 and 1
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <vector>

/**
 * A best circular subarray is either an ordinary one, or one that wraps around the ends; the elements it
 * leaves out form an ordinary contiguous block in the middle. Maximising the wrapped sum is therefore
 * total - (minimum ordinary subarray sum). So run Kadane twice, once for the maximum and once for the
 * minimum, with empty subarrays allowed (each starts from 0), and take max(maxSum, total - minSum).
 *
 * Empty is allowed, so the answer is never negative: with all-negative input the minimum block is the
 * whole array and the wrapped candidate is 0, matching the empty subarray. A subarray never uses an element
 * twice, since it excludes the (possibly empty) middle block.
 *
 * Sums are computed in int64_t, so int32_t inputs of any realistic length cannot overflow.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
static int64_t maxCircularSubarraySum(const std::vector<int32_t>& nums) {
    int64_t total = 0;
    int64_t maxEnding = 0;
    int64_t minEnding = 0;
    int64_t maxSum = 0;
    int64_t minSum = 0;
    for (int32_t x : nums) {
        total += x;
        maxEnding = std::max<int64_t>(0, maxEnding + x);
        minEnding = std::min<int64_t>(0, minEnding + x);
        maxSum = std::max(maxSum, maxEnding);
        minSum = std::min(minSum, minEnding);
    }
    return std::max(maxSum, total - minSum);
}

/** Independent oracle: every start and every length 0..n, wrapping with modulo. */
static int64_t maxCircularSubarraySumBruteForce(const std::vector<int32_t>& nums) {
    const size_t n = nums.size();
    int64_t best = 0;
    for (size_t start = 0; start < n; start++) {
        int64_t running = 0;
        for (size_t length = 0; length < n; length++) {
            running += nums[(start + length) % n];
            best = std::max(best, running);
        }
    }
    return best;
}

/** Java's java.util.Random 48-bit linear congruential generator (exact stream). */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    int32_t nextInt(int32_t bound) {
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        for (int32_t u = r;
             static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r = u % bound) +
                                  static_cast<uint32_t>(m)) < 0;
             u = next(31)) {
        }
        return r;
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;
};

/** Formats like Java's Arrays.toString: [1, 2, 3]. */
template <typename T>
static std::string fmt(const std::vector<T>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    return out + "]";
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const std::vector<std::vector<int32_t>> inputs = {
        {8, -1, 3, 4},
        {-4, 5, 1, 0},
        {-3, -1, -2},                   // empty subarray beats any negative one
        {},
        {5},
        {-5},
        {1, 2, 3},                      // the whole circle
        {5, -3, 5},                     // wraps: 5 + 5
        {3, -2, 2, -3},
        {-2, 4, -5, 4, -5, 9, 4},       // 9 + 4 + (wrap) 4 + ... hand-checked below
    };
    const std::vector<int64_t> expecteds = {15, 6, 0, 0, 5, 0, 6, 10, 3, 15};

    int testNumber = 0;
    for (size_t i = 0; i < inputs.size(); i++) {
        testNumber++;
        int64_t result = maxCircularSubarraySum(inputs[i]);
        check(testNumber, result == expecteds[i],
              std::format("nums={} | Expected: {}, Got: {}", fmt(inputs[i]), expecteds[i], result));
    }

    testNumber++;
    JavaRandom rng(15);
    int bad = 0;
    for (int round = 0; round < 600; round++) {
        std::vector<int32_t> nums(static_cast<size_t>(rng.nextInt(11)));
        for (size_t i = 0; i < nums.size(); i++) {
            nums[i] = rng.nextInt(13) - 6;
        }
        if (maxCircularSubarraySum(nums) != maxCircularSubarraySumBruteForce(nums)) {
            bad++;
        }
    }
    check(testNumber, bad == 0, std::format("600 seeded random arrays match the circular brute force | Bad: {}", bad));

    return failures > 0 ? 1 : 0;
}
