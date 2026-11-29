/*
 * This problem was asked by Facebook.
 *
 * Given an array of integers in which two elements appear exactly once and
 * all other elements appear exactly twice, find the two elements that
 * appear only once.
 *
 * For example, given the array [2, 4, 6, 8, 10, 2, 6, 10], return 4 and 8.
 * The order does not matter.
 *
 * Follow-up: Can you do this in linear time and constant space?
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <unordered_set>
#include <utility>
#include <vector>

/**
 * Finds the two elements that appear only once (every other element appears exactly twice).
 *
 * Linear time, constant space (this is the follow-up solution). XOR of the whole array cancels every pair
 * and leaves a ^ b, where a and b are the two singles; a != b so that value is non-zero. Any set bit of
 * a ^ b is a bit where a and b differ, so use the lowest set bit to split the numbers into two groups: those
 * with the bit set and those without. a and b land in different groups, and every duplicate pair stays
 * together in one group, so XOR-ing each group separately cancels the pairs and leaves exactly one single per
 * group.
 *
 * Returns the two numbers as a 2-element vector sorted ascending (the order is arbitrary in the prompt;
 * sorting makes the result deterministic). Works for any int32_t values, negatives included. If the input
 * does not follow the rule the result is unspecified.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
std::vector<int32_t> findTwoSingles(const std::vector<int32_t>& nums) {
    int32_t xorAll = 0;
    for (int32_t num : nums) {
        xorAll ^= num;
    }

    // xorAll & -xorAll in unsigned arithmetic: negating INT32_MIN would be signed overflow (UB) in C++.
    const uint32_t xorBits = static_cast<uint32_t>(xorAll);
    const uint32_t lowestBit = xorBits & (0u - xorBits);

    int32_t a = 0;
    int32_t b = 0;
    for (int32_t num : nums) {
        if ((static_cast<uint32_t>(num) & lowestBit) != 0) {
            a ^= num;
        } else {
            b ^= num;
        }
    }
    return {std::min(a, b), std::max(a, b)};
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    return out + "]";
}

/** java.util.Random's exact 48-bit linear congruential generator (only the methods this file needs). */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt() { return next(32); }

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            // Java: for (int u = r; u - (r = u % bound) + m < 0; u = next(31)); the sum wraps in Java.
            for (int32_t u = r;
                 static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r = u % bound) +
                                      static_cast<uint32_t>(m)) < 0;
                 u = next(31)) {
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

/** Collections.shuffle(list, rnd): for i from size down to 2, swap(i - 1, nextInt(i)). */
static void shuffle(std::vector<int32_t>& list, JavaRandom& rnd) {
    for (size_t i = list.size(); i > 1; --i) {
        std::swap(list[i - 1], list[static_cast<size_t>(rnd.nextInt(static_cast<int32_t>(i)))]);
    }
}

int main() {
    const std::vector<std::vector<int32_t>> inputs = {
        {2, 4, 6, 8, 10, 2, 6, 10},
        {1, 2},
        {0, 1},                         // one single is 0
        {5, 5, 3, 9, 3, 7},
        {-1, 2, -1, 3},                 // negative duplicates
        {-4, 6, 6, 8},                  // negative single
        {1, 1, 2, 2, 3, 4, 3, 5},
    };
    const std::vector<std::vector<int32_t>> expected = {{4, 8}, {1, 2}, {0, 1}, {7, 9}, {2, 3}, {-4, 8}, {4, 5}};

    constexpr int32_t kMin = std::numeric_limits<int32_t>::min();
    constexpr int32_t kMax = std::numeric_limits<int32_t>::max();

    int number = 0;
    for (size_t i = 0; i < inputs.size(); ++i) {
        ++number;
        std::vector<int32_t> result = findTwoSingles(inputs[i]);
        check(number, result == expected[i],
              std::format("nums={} | Expected: {}, Got: {}", fmt(inputs[i]), fmt(expected[i]), fmt(result)));
    }

    ++number;
    check(number,
          findTwoSingles({kMin, 7, 7, kMax}) == std::vector<int32_t>{kMin, kMax} &&
              findTwoSingles({-5, kMin, -5, 3}) == std::vector<int32_t>{kMin, 3},
          "Integer.MIN_VALUE and MAX_VALUE as singles (lowest set bit may be the sign bit)");

    ++number;
    JavaRandom rng(34);
    int bad = 0;
    for (int round = 0; round < 2000; ++round) {
        std::unordered_set<int32_t> used;
        std::vector<int32_t> list;
        std::vector<int32_t> singles(2);
        for (size_t s = 0; s < 2;) {
            int32_t v = rng.nextInt(3) == 0 ? rng.nextInt(21) - 10 : rng.nextInt();
            if (used.insert(v).second) {
                singles[s++] = v;
                list.push_back(v);
            }
        }
        int32_t pairs = rng.nextInt(10);
        for (int32_t p = 0; p < pairs; ++p) {
            int32_t v = rng.nextInt(3) == 0 ? rng.nextInt(21) - 10 : rng.nextInt();
            if (used.insert(v).second) {
                list.push_back(v);
                list.push_back(v);
            }
        }
        shuffle(list, rng);
        std::sort(singles.begin(), singles.end());
        if (findTwoSingles(list) != singles) {
            ++bad;
        }
    }
    check(number, bad == 0,
          std::format("2000 seeded random shuffled arrays match the planted singles | Mismatches: {}", bad));

    return failures > 0 ? 1 : 0;
}
