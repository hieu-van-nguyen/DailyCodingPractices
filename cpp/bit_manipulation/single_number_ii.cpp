/*
 * This problem was asked by Google.
 *
 * Given an array of integers where every integer occurs three times except
 * for one integer, which only occurs once, find and return the
 * non-duplicated integer.
 *
 * For example, given [6, 1, 3, 3, 3, 6, 6], return 1. Given
 * [13, 19, 13, 13], return 19.
 *
 * Do this in O(N) time and O(1) space.
 *
 * Note: the Python implementation assumes non-negative integers, because Python integers are
 * arbitrary-precision and the bitwise trick below relies on a fixed-width two's-complement representation. The
 * C++ port uses 32-bit int32_t, which is exactly that fixed-width representation, so it also handles negative
 * numbers.
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

namespace {

/**
 * java.util.Random's exact 48-bit linear congruential generator, so the seeded tests see Java's streams.
 */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t nextInt() { return next(32); }

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * r) >> 31);
        }
        for (int32_t u = r;; u = next(31)) {
            r = u % bound;
            // Java's `u - r + m < 0` overflow test, on the unsigned type.
            const uint32_t t = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(t) >= 0) {
                return r;
            }
        }
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (uint64_t{1} << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

/** Collections.shuffle(list, rnd): for i from size down to 2, swap(i - 1, nextInt(i)). */
template <typename T>
void shuffle(std::vector<T>& list, JavaRandom& rnd) {
    for (size_t i = list.size(); i > 1; i--) {
        std::swap(list[i - 1], list[static_cast<size_t>(rnd.nextInt(static_cast<int32_t>(i)))]);
    }
}

/**
 * Finds the integer that occurs once when every other integer occurs three times.
 *
 * Tracks, per bit position, how many numbers seen so far have that bit set -- but only modulo 3, using two
 * accumulators instead of 32 separate counters. `ones` holds bits that have appeared exactly once
 * (mod 3) since being last cleared; `twos` holds bits that have appeared exactly twice (mod 3). A bit
 * cycles ones -> twos -> cleared as it's seen a 1st, 2nd, and 3rd time, so any bit still set in
 * `ones` after processing every number belongs to the singleton.
 *
 * Supported range: any int32_t, negative values included. An empty array returns 0 (as in the Python
 * version); input that does not follow the three-times rule gives an unspecified result.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
int32_t singleNumber(const std::vector<int32_t>& nums) {
    int32_t ones = 0;
    int32_t twos = 0;

    for (int32_t num : nums) {
        ones = (ones ^ num) & ~twos;
        twos = (twos ^ num) & ~ones;
    }

    return ones;
}

// --- Test Suite ---

int failures = 0;

void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

std::string fmt(const std::vector<int32_t>& v) {
    std::string s = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i != 0) {
            s += ", ";
        }
        s += std::to_string(v[i]);
    }
    return s + "]";
}

}  // namespace

int main() {
    const std::vector<std::vector<int32_t>> inputs = {
        {6, 1, 3, 3, 3, 6, 6},
        {13, 19, 13, 13},
        {0, 0, 0, 5},
        {42},
        {2, 2, 2, 7, 7, 7, 9},
    };
    const std::vector<int32_t> expected = {1, 19, 5, 42, 9};

    int number = 0;
    for (size_t i = 0; i < inputs.size(); i++) {
        number++;
        const int32_t result = singleNumber(inputs[i]);
        check(number, result == expected[i],
              std::format("Input: {} | Expected: {}, Got: {}", fmt(inputs[i]), expected[i], result));
    }

    constexpr int32_t kMin = std::numeric_limits<int32_t>::min();
    constexpr int32_t kMax = std::numeric_limits<int32_t>::max();
    number++;
    check(number, singleNumber({-7, -7, 4, -7}) == 4
                  && singleNumber({-3, 5, 5, 5, -3, -3, -2}) == -2
                  && singleNumber({kMin, 9, 9, 9}) == kMin
                  && singleNumber({kMax, kMax, -1, kMax}) == -1
                  && singleNumber({}) == 0,
          "negative numbers, Integer.MIN_VALUE and the empty array (an extension of the non-negative Python version)");

    number++;
    JavaRandom rng(33);
    int bad = 0;
    for (int round = 0; round < 2000; round++) {
        std::vector<int32_t> list;
        std::unordered_map<int32_t, int32_t> counts;
        const int32_t single = rng.nextInt();
        list.push_back(single);
        counts[single] = 1;
        const int32_t groups = rng.nextInt(8);
        for (int32_t g = 0; g < groups; g++) {
            const int32_t v = rng.nextInt(4) == 0 ? rng.nextInt(7) - 3 : rng.nextInt();
            if (counts.contains(v)) {
                continue;
            }
            counts[v] = 3;
            list.insert(list.end(), {v, v, v});
        }
        shuffle(list, rng);
        const std::vector<int32_t>& nums = list;
        int32_t oracle = 0;
        for (const auto& [key, count] : counts) {
            if (count == 1) {
                oracle = key;
            }
        }
        if (singleNumber(nums) != oracle) {
            bad++;
        }
    }
    check(number, bad == 0, std::format("2000 seeded random shuffled arrays match a frequency-map oracle | Mismatches: {}", bad));

    number++;
    std::vector<int32_t> big(3 * 50000 + 1);
    for (int32_t i = 0; i < 50000; i++) {
        const auto base = static_cast<size_t>(3 * i);
        big[base] = i;
        big[base + 1] = i;
        big[base + 2] = i;
    }
    big.back() = 123456789;
    check(number, singleNumber(big) == 123456789, "150001 elements in one linear pass finds the single number");

    return failures > 0 ? 1 : 0;
}
