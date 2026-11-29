/*
 * This problem was asked by Amazon.
 *
 * Given an array of numbers, find the maximum sum of any contiguous
 * subarray of the array.
 *
 * For example, given the array [34, -50, 42, 14, -5, 86], the maximum sum
 * would be 137, since we would take elements 42, 14, -5, and 86.
 *
 * Given the array [-5, -1, -8, -9], the maximum sum would be 0, since we
 * would not take any elements.
 *
 * Do this in O(N) time.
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

namespace {

/** Java's java.util.Random 48-bit LCG, so seeded streams match Java exactly. */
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
            // Java: u - r + m < 0 means the int sum overflowed (rejection).
            const uint32_t sum = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (sum < 0x80000000U) {
                break;
            }
        }
        return r;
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

/** Formats an int list the way Java's Arrays.toString does: [1, 2, 3]. */
std::string fmt(const std::vector<int32_t>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(items[i]);
    }
    return out + "]";
}

}  // namespace

/**
 * Kadane's algorithm, with the empty subarray (sum 0) always available as a fallback per this problem's
 * variant: at each position, either extend the best running subarray ending at the previous position, or --
 * if that running sum has gone negative -- abandon it and start fresh from 0 rather than from the current
 * element, since even a single-element subarray isn't required to be taken. Sums are accumulated in an
 * int64_t (exact for fewer than about 2^32 elements).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
static int64_t maxSubarraySum(const std::vector<int32_t>& nums) {
    int64_t best = 0;
    int64_t current = 0;
    for (const int32_t num : nums) {
        current = std::max<int64_t>(0, current + num);
        best = std::max(best, current);
    }
    return best;
}

/** Independent oracle: try every contiguous subarray (including the empty one). */
static int64_t bruteForce(const std::vector<int32_t>& nums) {
    int64_t best = 0;
    for (size_t i = 0; i < nums.size(); i++) {
        int64_t sum = 0;
        for (size_t j = i; j < nums.size(); j++) {
            sum += nums[j];
            best = std::max(best, sum);
        }
    }
    return best;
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
        {34, -50, 42, 14, -5, 86},
        {-5, -1, -8, -9},
        {},
        {5},
        {-5},
        {1, 2, 3, 4},
    };
    const std::vector<int64_t> expecteds = {137, 0, 0, 5, 0, 10};

    for (size_t i = 0; i < inputs.size(); i++) {
        const int64_t result = maxSubarraySum(inputs[i]);
        check(static_cast<int>(i) + 1, result == expecteds[i],
              std::format("Input: {} | Expected: {}, Got: {}", fmt(inputs[i]), expecteds[i], result));
    }

    JavaRandom rng(7);
    int bad = 0;
    for (int round = 0; round < 2000; round++) {
        std::vector<int32_t> nums(static_cast<size_t>(rng.nextInt(12)));
        for (size_t i = 0; i < nums.size(); i++) {
            nums[i] = rng.nextInt(41) - 20;
        }
        if (maxSubarraySum(nums) != bruteForce(nums)) {
            bad++;
        }
    }
    check(7, bad == 0, std::format("2000 seeded random arrays match the O(n^2) subarray enumeration | Mismatches: {}", bad));

    const std::vector<int32_t> huge(100000, std::numeric_limits<int32_t>::max());
    check(8, maxSubarraySum(huge) == 100000LL * std::numeric_limits<int32_t>::max(),
          std::format("sums far beyond the int range are accumulated in a long | Got: {}", maxSubarraySum(huge)));

    return failures > 0 ? 1 : 0;
}
