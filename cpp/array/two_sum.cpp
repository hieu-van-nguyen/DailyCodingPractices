/*
 * This problem was recently asked by Google.
 *
 * Given a list of numbers and a number k, return whether any two numbers from the list add up to k.
 *
 * For example, given [10, 15, 3, 7] and k of 17, return true since 10 + 7 is 17.
 *
 * Bonus: Can you do this in one pass?
 *
 * (hasTwoSum below is the one-pass version: it checks each number against the set of numbers seen before it.)
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <unordered_set>
#include <vector>

/**
 * Checks whether any two numbers (at different positions) in the array sum to k.
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(n)
 */
bool hasTwoSum(const std::vector<int32_t>& nums, int32_t k) {
    std::unordered_set<int64_t> seen;
    for (const int32_t num : nums) {
        if (seen.contains(static_cast<int64_t>(k) - num)) {
            return true;
        }
        seen.insert(static_cast<int64_t>(num));
    }
    return false;
}

// --- Test Suite ---

// Java's java.util.Random 48-bit LCG, so the seeded tests reproduce Java's exact streams.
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
            const uint32_t sum = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(sum) >= 0) {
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

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const std::vector<std::vector<int32_t>> lists = {{10, 15, 3, 7}, {10, 15, 3, 7}, {1, 2, 3, 9}, {4, 4},
                                                     {-1, 5, 10},    {},             {5}};
    const std::vector<int32_t> targets = {17, 19, 8, 8, 4, 10, 5};
    const std::vector<bool> expected = {true, false, false, true, true, false, false};
    const std::vector<std::string> notes = {"standard case (10 + 7)",
                                            "no pair exists",
                                            "no pair exists",
                                            "duplicate numbers forming the sum",
                                            "negative numbers",
                                            "empty list",
                                            "a single element cannot pair with itself"};
    int number = 0;
    for (size_t i = 0; i < lists.size(); i++) {
        number++;
        const bool result = hasTwoSum(lists[i], targets[i]);
        check(number, result == expected[i], std::format("{} | Expected: {}, Got: {}", notes[i], expected[i], result));
    }

    constexpr int32_t kMax = std::numeric_limits<int32_t>::max();
    constexpr int32_t kMin = std::numeric_limits<int32_t>::min();
    number++;
    check(number,
          !hasTwoSum({kMax, kMax}, -2) && !hasTwoSum({kMax, 1}, kMin) && !hasTwoSum({kMax, kMax}, kMax),
          "sums that would overflow an int are compared as longs, so no false positives");

    number++;
    JavaRandom rng(560);
    int bad = 0;
    for (int round = 0; round < 3000; round++) {
        std::vector<int32_t> nums(static_cast<size_t>(rng.nextInt(10)));
        for (int32_t& value : nums) {
            value = rng.nextInt(21) - 10;
        }
        const int32_t k = rng.nextInt(31) - 15;
        bool oracle = false;
        for (size_t i = 0; i < nums.size() && !oracle; i++) {
            for (size_t j = i + 1; j < nums.size(); j++) {
                if (nums[i] + nums[j] == k) {
                    oracle = true;
                    break;
                }
            }
        }
        if (hasTwoSum(nums, k) != oracle) {
            bad++;
        }
    }
    check(number, bad == 0, std::format("3000 seeded random arrays match the O(n^2) pair check | Mismatches: {}", bad));

    return failures > 0 ? 1 : 0;
}
