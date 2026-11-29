/*
 * This problem was asked by Amazon.
 *
 * Given a sorted array, find the smallest positive integer that is not the
 * sum of a subset of the array.
 *
 * For example, for the input [1, 2, 3, 10], you should return 7.
 *
 * Do this in O(N) time
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <unordered_set>
#include <vector>

/**
 * Keep {@code reach} = the smallest positive integer not yet buildable, i.e. every sum 1..reach-1 can be
 * formed from the elements seen so far. The next element x (sorted, so no later one is smaller) either
 * extends that range or doesn't:
 * <ul>
 * <li>x <= reach: x together with the sums 1..reach-1 reaches every value up to reach - 1 + x, so
 * reach grows by x;</li>
 * <li>x > reach: nothing at all can form {@code reach} (every remaining element is larger), so the
 * answer is reach.</li>
 * </ul>
 * Starting from reach = 1, the final value is the answer. The result is an int64_t (the sum of the
 * elements can exceed the int32 range).
 *
 * <p>The array must be sorted ascending and contain no negative numbers (zeros are harmless and ignored);
 * otherwise std::invalid_argument is thrown.
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(1)
 */
int64_t smallestUnreachableSum(const std::vector<int32_t>& sortedNums) {
    int32_t previous = 0;
    for (const int32_t x : sortedNums) {
        if (x < 0 || x < previous) {
            throw std::invalid_argument("array must be sorted ascending and non-negative");
        }
        previous = x;
    }

    int64_t reach = 1;
    for (const int32_t x : sortedNums) {
        if (x > reach) {
            break;
        }
        reach += x;
    }
    return reach;
}

/** Independent oracle: build every subset sum, then find the first missing positive integer. */
int64_t smallestUnreachableSumBruteForce(const std::vector<int32_t>& nums) {
    std::unordered_set<int64_t> sums;
    sums.insert(0);
    for (const int32_t x : nums) {
        std::unordered_set<int64_t> shifted;
        for (const int64_t s : sums) {
            shifted.insert(s + x);
        }
        sums.insert(shifted.begin(), shifted.end());
    }
    int64_t candidate = 1;
    while (sums.contains(candidate)) {
        candidate++;
    }
    return candidate;
}

// --- Test Suite ---

// Java's java.util.Random: the exact 48-bit LCG, so the seeded stream matches the Java test's.
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t bits = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * bits) >> 31);
        }
        int32_t value = bits % bound;
        while (static_cast<int32_t>(static_cast<uint32_t>(bits) - static_cast<uint32_t>(value) +
                                    static_cast<uint32_t>(m)) < 0) {
            bits = next(31);
            value = bits % bound;
        }
        return value;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

// Java's Arrays.toString: [1, 2, 3].
static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", values[i]);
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
    const std::vector<std::vector<int32_t>> inputs = {
        {1, 2, 3, 10},
        {},
        {1},
        {2},                      // 1 can't be formed
        {1, 1, 1, 1},
        {1, 2, 4, 8},
        {1, 2, 5, 10, 20, 40},
        {1, 3, 6, 10, 11, 15},
        {0, 0, 1, 2},
        {1, 1, 3, 4},
    };
    const std::vector<int64_t> expecteds = {7, 1, 2, 1, 5, 16, 4, 2, 4, 10};

    int number = 0;
    for (size_t i = 0; i < inputs.size(); i++) {
        number++;
        const int64_t result = smallestUnreachableSum(inputs[i]);
        check(number, result == expecteds[i],
              std::format("nums={} | Expected: {}, Got: {}", fmt(inputs[i]), expecteds[i], result));
    }

    number++;
    JavaRandom rng(44);
    int bad = 0;
    for (int round = 0; round < 500; round++) {
        std::vector<int32_t> nums(static_cast<size_t>(rng.nextInt(10)));
        for (size_t i = 0; i < nums.size(); i++) {
            nums[i] = rng.nextInt(13);
        }
        std::sort(nums.begin(), nums.end());
        if (smallestUnreachableSum(nums) != smallestUnreachableSumBruteForce(nums)) {
            bad++;
        }
    }
    check(number, bad == 0, std::format("500 seeded random sorted arrays match the subset-sum oracle | Bad: {}", bad));

    const std::vector<std::vector<int32_t>> badInputs = {{3, 1, 2}, {-1, 2}};
    for (const std::vector<int32_t>& badInput : badInputs) {
        number++;
        try {
            smallestUnreachableSum(badInput);
            check(number, false, std::format("{} | Expected: IllegalArgumentException", fmt(badInput)));
        } catch (const std::invalid_argument&) {
            check(number, true, std::format("invalid input {} raises IllegalArgumentException", fmt(badInput)));
        }
    }

    return failures > 0 ? 1 : 0;
}
