/*
 * This problem was asked by Microsoft.
 *
 * Given an unsorted array of integers, find the length of the longest
 * consecutive elements sequence.
 *
 * For example, given [100, 4, 200, 1, 3, 2], the longest consecutive
 * element sequence is [1, 2, 3, 4]. Return its length: 4.
 *
 * Your algorithm should run in O(n) complexity.
 *
 * This problem was asked by Facebook.
 *
 * Given a list of integers L, find the maximum length of a sequence of consecutive numbers that can be formed using elements from L.
 *
 * For example, given L = [5, 2, 99, 3, 4, 1, 100], return 5 as we can build a sequence [1, 2, 3, 4, 5] which has length 5.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <optional>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_set>
#include <vector>

namespace {

// Java's java.util.Random (48-bit LCG), so the seeded streams match Java exactly.
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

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
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * r) >> 31);
        } else {
            int32_t u = r;
            for (;;) {
                r = u % bound;
                const uint32_t t = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
                if (static_cast<int32_t>(t) >= 0) {
                    break;
                }
                u = next(31);
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;
};

/** Java's Arrays.toString for an int array: [1, 2, 3]. */
std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    return out + "]";
}

/**
 * Put every number in a set for O(1) membership checks, then only start counting a run from numbers that
 * are the <em>start</em> of a run (i.e. num - 1 is not in the set). Without that guard, every member of a
 * run of length k would independently walk the whole run, degrading to O(n^2) in the worst case (e.g. a
 * fully consecutive input) despite looking like an O(n) algorithm. Values are kept as 64-bit integers so the
 * probes for num - 1 and num + 1 cannot overflow at the int limits.
 *
 * Time Complexity: O(n) -- each number is the start of a walked run at most once across the whole function
 * Space Complexity: O(n), for the set
 */
int32_t longestConsecutive(const std::vector<int32_t>& nums) {
    std::unordered_set<int64_t> numSet;
    for (const int32_t num : nums) {
        numSet.insert(num);
    }
    int32_t longest = 0;
    for (const int64_t num : numSet) {
        if (!numSet.contains(num - 1)) {
            int32_t length = 1;
            int64_t current = num;
            while (numSet.contains(current + 1)) {
                ++current;
                ++length;
            }
            longest = std::max(longest, length);
        }
    }
    return longest;
}

/** Independent oracle: sort the distinct values and take the longest run of +1 steps. */
int32_t longestConsecutiveBySorting(const std::vector<int32_t>& nums) {
    const std::set<int32_t> distinct(nums.begin(), nums.end());
    int32_t best = distinct.empty() ? 0 : 1;
    int32_t run = best;
    std::optional<int64_t> previous;
    for (const int32_t current : distinct) {
        if (previous.has_value()) {
            run = current == *previous + 1 ? run + 1 : 1;
            best = std::max(best, run);
        }
        previous = current;
    }
    return best;
}

}  // namespace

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
        {100, 4, 200, 1, 3, 2},
        {},
        {1},
        {1, 2, 0, 1},                          // duplicates don't inflate the count
        {9, 1, 4, 7, 3, -1, 0, 5, 8, -1, 6},   // -1..1 is a 3-run; 3..9 is a 7-run
        {5, 4, 3, 2, 1},                       // already consecutive, unordered input
    };
    const std::vector<int32_t> expecteds = {4, 0, 1, 3, 7, 5};
    for (size_t i = 0; i < inputs.size(); ++i) {
        const int32_t result = longestConsecutive(inputs[i]);
        check(static_cast<int>(i) + 1, result == expecteds[i],
              std::format("nums={} | Expected: {}, Got: {}", fmt(inputs[i]), expecteds[i], result));
    }

    // --- second prompt: the same problem (p373) ---
    const int32_t result = longestConsecutive({5, 2, 99, 3, 4, 1, 100});
    check(7, result == 5, std::format("second prompt: [5, 2, 99, 3, 4, 1, 100] builds 1..5 | Expected: 5, Got: {}", result));

    JavaRandom rng(373);
    int bad = 0;
    for (int round = 0; round < 2000; ++round) {
        std::vector<int32_t> nums(static_cast<size_t>(rng.nextInt(19)));
        for (auto& value : nums) {
            value = rng.nextInt(25) - 12;
        }
        if (longestConsecutive(nums) != longestConsecutiveBySorting(nums)) {
            ++bad;
        }
    }
    check(8, bad == 0, std::format("2000 seeded random lists (duplicates, negatives) match the sorting method | Bad: {}", bad));

    constexpr int32_t kMax = std::numeric_limits<int32_t>::max();
    constexpr int32_t kMin = std::numeric_limits<int32_t>::min();
    check(9, longestConsecutive({kMax, kMin, kMax - 1}) == 2 && longestConsecutive({kMin, kMin + 1, kMin + 2}) == 3,
          "extreme int values do not overflow when probing num - 1 and num + 1");

    return failures > 0 ? 1 : 0;
}
